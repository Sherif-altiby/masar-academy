import crypto from "crypto";
import fs from "fs/promises";
import path from "path";

import { DeleteObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";

import { env, isR2Configured } from "../config/env";
import { UPLOADS_STATIC_ROOT } from "../config/upload";

export type StorageFolder = "images" | "pdfs" | "notes" | "avatars" | "subjects" | "courses" | "lessons" | "quizzes";

let r2Client: S3Client | null = null;

function getR2Client(): S3Client {
  if (!r2Client) {
    r2Client = new S3Client({
      region: "auto",
      endpoint: `https://${env.CLOUDFLARE_ACCOUNT_ID}.r2.cloudflarestorage.com`,
      credentials: {
        accessKeyId: env.CLOUDFLARE_R2_ACCESS_KEY_ID!,
        secretAccessKey: env.CLOUDFLARE_R2_SECRET_ACCESS_KEY!,
      },
    });
  }
  return r2Client;
}

function buildKey(folder: StorageFolder, originalName: string) {
  const ext = path.extname(originalName).toLowerCase().replace(/[^.a-z0-9]/g, "");
  const now = new Date();
  const month = `${now.getUTCFullYear()}/${String(now.getUTCMonth() + 1).padStart(2, "0")}`;
  return `${folder}/${month}/${Date.now()}-${crypto.randomBytes(6).toString("hex")}${ext}`;
}

export interface StoredFile {
  url: string;
  key: string;
  fileName: string;
  contentType: string;
  size: number;
}

/**
 * Stores a file on Cloudflare R2. When R2 isn't configured (local development)
 * the file is written to `server/uploads/` and served by Express instead.
 */
export const storageService = {
  isCloud: isR2Configured,

  async upload(
    file: { buffer: Buffer; originalname: string; mimetype: string; size: number },
    folder: StorageFolder
  ): Promise<StoredFile> {
    const key = buildKey(folder, file.originalname);

    if (isR2Configured) {
      await getR2Client().send(
        new PutObjectCommand({
          Bucket: env.CLOUDFLARE_R2_BUCKET!,
          Key: key,
          Body: file.buffer,
          ContentType: file.mimetype,
          CacheControl: "public, max-age=31536000, immutable",
        })
      );
      return {
        url: `${env.CLOUDFLARE_R2_PUBLIC_URL!.replace(/\/+$/, "")}/${key}`,
        key,
        fileName: file.originalname,
        contentType: file.mimetype,
        size: file.size,
      };
    }

    const target = path.join(UPLOADS_STATIC_ROOT, key);
    await fs.mkdir(path.dirname(target), { recursive: true });
    await fs.writeFile(target, file.buffer);
    return {
      url: `${env.PUBLIC_API_URL.replace(/\/+$/, "")}/uploads/${key}`,
      key,
      fileName: file.originalname,
      contentType: file.mimetype,
      size: file.size,
    };
  },

  /** Best-effort delete of a previously stored file, identified by its public URL. */
  async removeByUrl(url: string | null | undefined): Promise<void> {
    if (!url) return;
    try {
      if (isR2Configured && env.CLOUDFLARE_R2_PUBLIC_URL && url.startsWith(env.CLOUDFLARE_R2_PUBLIC_URL)) {
        const key = url.slice(env.CLOUDFLARE_R2_PUBLIC_URL.replace(/\/+$/, "").length + 1);
        await getR2Client().send(
          new DeleteObjectCommand({ Bucket: env.CLOUDFLARE_R2_BUCKET!, Key: key })
        );
        return;
      }
      const marker = "/uploads/";
      const idx = url.indexOf(marker);
      if (idx >= 0) {
        const rel = url.slice(idx + marker.length);
        const target = path.join(UPLOADS_STATIC_ROOT, rel);
        if (target.startsWith(UPLOADS_STATIC_ROOT)) await fs.unlink(target);
      }
    } catch (error) {
      console.warn("⚠️  Could not delete stored file:", url, (error as Error).message);
    }
  },
};
