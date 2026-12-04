import { NextFunction, Request, Response } from "express";
import { Prisma } from "@prisma/client";
import { MulterError } from "multer";

import { ApiError } from "../utils/apiError";
import { env } from "../config/env";

export function notFoundHandler(req: Request, res: Response) {
  res.status(404).json({
    success: false,
    message: `المسار ${req.method} ${req.originalUrl} غير موجود`,
  });
}

// eslint-disable-next-line @typescript-eslint/no-unused-vars
export function errorHandler(
  err: unknown,
  req: Request,
  res: Response,
  _next: NextFunction
) {
  if (err instanceof ApiError) {
    return res.status(err.statusCode).json({
      success: false,
      message: err.message,
      details: err.details,
    });
  }

  if (err instanceof MulterError) {
    const message =
      err.code === "LIMIT_FILE_SIZE" ? "حجم الملف أكبر من المسموح" : "تعذّر رفع الملف";
    return res.status(400).json({ success: false, message });
  }

  const UPLOAD_ERRORS: Record<string, string> = {
    PDF_ONLY: "يُسمح فقط بملفات PDF",
    IMAGE_ONLY: "يُسمح فقط بملفات الصور",
    NOTE_FILE_TYPE: "نوع الملف غير مدعوم",
  };
  if (err instanceof Error && UPLOAD_ERRORS[err.message]) {
    return res.status(400).json({ success: false, message: UPLOAD_ERRORS[err.message] });
  }

  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === "P2002") {
      return res.status(409).json({
        success: false,
        message: "هذا العنصر موجود بالفعل",
      });
    }
    if (err.code === "P2025") {
      return res.status(404).json({
        success: false,
        message: "العنصر المطلوب غير موجود",
      });
    }
  }

  console.error("Unhandled error:", err);

  res.status(500).json({
    success: false,
    message: "حدث خطأ غير متوقع في الخادم",
    stack: env.NODE_ENV === "development" && err instanceof Error ? err.stack : undefined,
  });
}
