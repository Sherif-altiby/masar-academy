import path from "path";

import multer from "multer";

/** Local fallback storage root, used only when Cloudflare R2 isn't configured. */
export const UPLOADS_STATIC_ROOT = path.join(process.cwd(), "uploads");

const MB = 1024 * 1024;

/** Files are kept in memory and then pushed to Cloudflare R2 (or local disk in dev). */
function memoryUpload(maxMb: number, accept: (mime: string) => boolean, errorCode: string) {
  return multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: maxMb * MB },
    fileFilter: (_req, file, cb) => {
      if (!accept(file.mimetype)) {
        cb(new Error(errorCode));
        return;
      }
      cb(null, true);
    },
  });
}

export const uploadPdf = memoryUpload(30, (m) => m === "application/pdf", "PDF_ONLY");

export const uploadImage = memoryUpload(8, (m) => m.startsWith("image/"), "IMAGE_ONLY");

/** Lesson notes: PDFs, images, Office docs, text and archives. */
export const uploadNoteFile = memoryUpload(
  50,
  (m) =>
    m === "application/pdf" ||
    m.startsWith("image/") ||
    m.startsWith("text/") ||
    m.includes("officedocument") ||
    m === "application/msword" ||
    m === "application/vnd.ms-excel" ||
    m === "application/vnd.ms-powerpoint" ||
    m === "application/zip" ||
    m === "application/x-zip-compressed",
  "NOTE_FILE_TYPE"
);
