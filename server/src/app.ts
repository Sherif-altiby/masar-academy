import compression from "compression";
import cookieParser from "cookie-parser";
import cors from "cors";
import express, { Request, Response } from "express";
import helmet from "helmet";
import morgan from "morgan";

import { env } from "./config/env";
import { UPLOADS_STATIC_ROOT } from "./config/upload";
import { errorHandler, notFoundHandler } from "./middlewares/error.middleware";
import { requireApiAuth } from "./middlewares/auth.middleware";
import { adminRoutes } from "./modules/admin/admin.routes";
import { authRoutes } from "./modules/auth/auth.routes";
import { coursesRoutes } from "./modules/courses/courses.routes";
import { lessonsRoutes } from "./modules/lessons/lessons.routes";
import { levelsRoutes } from "./modules/levels/levels.routes";
import { quizzesRoutes } from "./modules/quizzes/quizzes.routes";
import { reviewsRoutes } from "./modules/reviews/reviews.routes";
import { subjectsRoutes } from "./modules/subjects/subjects.routes";
import { teacherConsoleRoutes } from "./modules/teacherConsole/teacherConsole.routes";
import { teachersRoutes } from "./modules/teachers/teachers.routes";

export const app = express();

app.use(helmet({ crossOriginResourcePolicy: false }));
 

app.use(
  cors({
    origin: env.CORS_ORIGIN.split(",").map((o) => o.trim()),
    credentials: true,
  })
);


app.use(compression());
app.use(express.json());
app.use(cookieParser());
if (env.NODE_ENV === "development") {
  app.use(morgan("dev"));
}

// Local fallback for uploaded files when Cloudflare R2 isn't configured.
app.use("/uploads", express.static(UPLOADS_STATIC_ROOT));

app.get("/api/health", (_req: Request, res: Response) => {
  res.json({ success: true, data: { status: "ok", timestamp: new Date().toISOString() } });
});

app.use(requireApiAuth);

app.use("/api/auth", authRoutes);
app.use("/api/subjects", subjectsRoutes);
app.use("/api/teachers", teachersRoutes);
app.use("/api/courses", coursesRoutes);
app.use("/api/lessons", lessonsRoutes);
app.use("/api/reviews", reviewsRoutes);
app.use("/api/levels", levelsRoutes);
app.use("/api/quizzes", quizzesRoutes);
app.use("/api/teacher", teacherConsoleRoutes);
app.use("/api/admin", adminRoutes);

app.use(notFoundHandler);
app.use(errorHandler);
