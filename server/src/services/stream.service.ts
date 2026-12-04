import { env, isStreamConfigured } from "../config/env";
import { ApiError } from "../utils/apiError";

const API_BASE = "https://api.cloudflare.com/client/v4/accounts";

interface CfResponse<T> {
  success: boolean;
  errors: { code: number; message: string }[];
  result: T;
}

interface StreamVideo {
  uid: string;
  readyToStream: boolean;
  duration: number;
  thumbnail?: string;
  status?: { state?: string; errorReasonText?: string };
}

function ensureConfigured() {
  if (!isStreamConfigured) {
    throw new ApiError(
      503,
      "رفع الفيديو غير مفعّل: يجب ضبط CLOUDFLARE_ACCOUNT_ID و CLOUDFLARE_STREAM_API_TOKEN في ملف .env"
    );
  }
}

async function cfFetch<T>(pathname: string, init?: RequestInit): Promise<T> {
  ensureConfigured();
  const res = await fetch(`${API_BASE}/${env.CLOUDFLARE_ACCOUNT_ID}/stream${pathname}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${env.CLOUDFLARE_STREAM_API_TOKEN}`,
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
  });
  if (res.status === 404) throw ApiError.notFound("الفيديو غير موجود على Cloudflare Stream");
  const body = (await res.json().catch(() => null)) as CfResponse<T> | null;
  if (!res.ok || !body?.success) {
    const message = body?.errors?.map((e) => e.message).join(", ") || res.statusText;
    throw new ApiError(502, `Cloudflare Stream: ${message}`);
  }
  return body.result;
}

function formatDuration(seconds: number) {
  if (!seconds || seconds < 0) return "—";
  const total = Math.round(seconds);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const mm = String(m).padStart(2, "0");
  const ss = String(s).padStart(2, "0");
  return h > 0 ? `${h}:${mm}:${ss}` : `${m}:${ss}`;
}

export const streamService = {
  isConfigured: isStreamConfigured,

  /**
   * Creates a one-time direct-creator upload URL. The browser uploads the video
   * file straight to Cloudflare (it never passes through this server).
   */
  async createDirectUpload(meta: Record<string, string>) {
    const result = await cfFetch<{ uid: string; uploadURL: string }>("/direct_upload", {
      method: "POST",
      body: JSON.stringify({
        maxDurationSeconds: env.CLOUDFLARE_STREAM_MAX_DURATION_SECONDS,
        meta,
      }),
    });
    return { uid: result.uid, uploadURL: result.uploadURL };
  },

  async getVideo(uid: string) {
    const video = await cfFetch<StreamVideo>(`/${encodeURIComponent(uid)}`);
    const state = video.status?.state;
    return {
      uid: video.uid,
      ready: video.readyToStream,
      failed: state === "error",
      state: state ?? "unknown",
      duration: formatDuration(video.duration),
      thumbnail: video.thumbnail ?? null,
    };
  },

  async deleteVideo(uid: string) {
    if (!isStreamConfigured) return;
    try {
      await cfFetch(`/${encodeURIComponent(uid)}`, { method: "DELETE" });
    } catch (error) {
      console.warn("⚠️  Could not delete Stream video:", uid, (error as Error).message);
    }
  },

  /** Public iframe URL used by the frontend player. */
  iframeUrl(uid: string) {
    return env.CLOUDFLARE_STREAM_CUSTOMER_SUBDOMAIN
      ? `https://${env.CLOUDFLARE_STREAM_CUSTOMER_SUBDOMAIN}/${uid}/iframe`
      : `https://iframe.videodelivery.net/${uid}`;
  },

  thumbnailUrl(uid: string) {
    return env.CLOUDFLARE_STREAM_CUSTOMER_SUBDOMAIN
      ? `https://${env.CLOUDFLARE_STREAM_CUSTOMER_SUBDOMAIN}/${uid}/thumbnails/thumbnail.jpg`
      : `https://videodelivery.net/${uid}/thumbnails/thumbnail.jpg`;
  },
};
