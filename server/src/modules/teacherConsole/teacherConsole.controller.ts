import { Request, Response } from "express";

import { storageService, StorageFolder } from "../../services/storage.service";
import { streamService } from "../../services/stream.service";
import { ApiError } from "../../utils/apiError";
import { teacherConsoleService as svc } from "./teacherConsole.service";
import { ListStudentsQuery } from "./teacherConsole.validation";

async function teacherId(req: Request) {
  const profile = await svc.getProfileOrThrow(req.user!.id);
  return profile.id;
}

const p = (req: Request, name: string) => String(req.params[name]);

const UPLOAD_FOLDERS: StorageFolder[] = ["images", "avatars", "subjects", "courses", "lessons", "quizzes"];

export const teacherConsoleController = {
  /* Profile */
  async getProfile(req: Request, res: Response) {
    const profile = await svc.getOwnProfile(req.user!.id);
    res.json({ success: true, data: { profile } });
  },
  async updateProfile(req: Request, res: Response) {
    const profile = await svc.updateOwnProfile(req.user!.id, req.body);
    res.json({ success: true, data: { profile } });
  },
  async getStats(req: Request, res: Response) {
    const stats = await svc.getStats(await teacherId(req));
    res.json({ success: true, data: { stats } });
  },

  /* Subjects */
  async listSubjects(req: Request, res: Response) {
    const id = await teacherId(req);
    const [subjects, usable] = await Promise.all([svc.listSubjects(id), svc.listUsableSubjects(id)]);
    res.json({ success: true, data: { subjects, usableSubjects: usable } });
  },
  async createSubject(req: Request, res: Response) {
    const subject = await svc.createSubject(await teacherId(req), req.body);
    res.status(201).json({ success: true, data: { subject } });
  },
  async updateSubject(req: Request, res: Response) {
    const subject = await svc.updateSubject(await teacherId(req), p(req, "id"), req.body);
    res.json({ success: true, data: { subject } });
  },
  async deleteSubject(req: Request, res: Response) {
    const data = await svc.deleteSubject(await teacherId(req), p(req, "id"));
    res.json({ success: true, data });
  },

  /* Courses */
  async listCourses(req: Request, res: Response) {
    const subjectId = typeof req.query.subjectId === "string" ? req.query.subjectId : undefined;
    const courses = await svc.listCourses(await teacherId(req), subjectId);
    res.json({ success: true, data: { courses } });
  },
  async getCourse(req: Request, res: Response) {
    const course = await svc.getCourse(await teacherId(req), p(req, "slug"));
    res.json({ success: true, data: { course } });
  },
  async createCourse(req: Request, res: Response) {
    const course = await svc.createCourse(await teacherId(req), req.body);
    res.status(201).json({ success: true, data: { course } });
  },
  async updateCourse(req: Request, res: Response) {
    const course = await svc.updateCourse(await teacherId(req), p(req, "slug"), req.body);
    res.json({ success: true, data: { course } });
  },
  async deleteCourse(req: Request, res: Response) {
    const data = await svc.deleteCourse(await teacherId(req), p(req, "slug"));
    res.json({ success: true, data });
  },

  /* Lessons */
  async createLesson(req: Request, res: Response) {
    const lesson = await svc.createLesson(await teacherId(req), p(req, "slug"), req.body);
    res.status(201).json({ success: true, data: { lesson } });
  },
  async getLesson(req: Request, res: Response) {
    const lesson = await svc.getLesson(await teacherId(req), p(req, "lessonId"));
    res.json({ success: true, data: { lesson } });
  },
  async updateLesson(req: Request, res: Response) {
    const lesson = await svc.updateLesson(await teacherId(req), p(req, "lessonId"), req.body);
    res.json({ success: true, data: { lesson } });
  },
  async deleteLesson(req: Request, res: Response) {
    const data = await svc.deleteLesson(await teacherId(req), p(req, "lessonId"));
    res.json({ success: true, data });
  },

  /* Video */
  async createVideoUpload(req: Request, res: Response) {
    const data = await svc.createVideoUpload(await teacherId(req), p(req, "lessonId"));
    res.json({ success: true, data });
  },
  async videoStatus(req: Request, res: Response) {
    const video = await svc.syncVideoStatus(await teacherId(req), p(req, "lessonId"));
    res.json({ success: true, data: { video } });
  },
  async setYoutubeVideo(req: Request, res: Response) {
    const lesson = await svc.setYoutubeVideo(await teacherId(req), p(req, "lessonId"), req.body.videoUrl);
    res.json({ success: true, data: { lesson } });
  },
  async removeVideo(req: Request, res: Response) {
    const lesson = await svc.removeVideo(await teacherId(req), p(req, "lessonId"));
    res.json({ success: true, data: { lesson } });
  },

  /* PDF */
  async attachPdf(req: Request, res: Response) {
    const id = await teacherId(req);
    if (!req.file) throw ApiError.badRequest("لم يتم إرفاق ملف PDF");
    const pages = req.body.pages ? Number(req.body.pages) : undefined;
    const stored = await storageService.upload(req.file, "pdfs");
    const lesson = await svc.attachPdf(id, p(req, "lessonId"), stored, Number.isFinite(pages) ? pages : undefined);
    res.json({ success: true, data: { lesson } });
  },
  async removePdf(req: Request, res: Response) {
    const lesson = await svc.removePdf(await teacherId(req), p(req, "lessonId"));
    res.json({ success: true, data: { lesson } });
  },

  /* Notes */
  async listNotes(req: Request, res: Response) {
    const notes = await svc.listNotes(await teacherId(req), p(req, "lessonId"));
    res.json({ success: true, data: { notes } });
  },
  async createNote(req: Request, res: Response) {
    const id = await teacherId(req);
    const title = String(req.body.title ?? "").trim();
    if (!title) throw ApiError.badRequest("عنوان الملاحظة مطلوب");
    const stored = req.file ? await storageService.upload(req.file, "notes") : undefined;
    const note = await svc.createNote(id, p(req, "lessonId"), { title, content: req.body.content }, stored);
    res.status(201).json({ success: true, data: { note } });
  },
  async updateNote(req: Request, res: Response) {
    const id = await teacherId(req);
    const input: { title?: string; content?: string } = {};
    if (typeof req.body.title === "string" && req.body.title.trim()) input.title = req.body.title.trim();
    if (typeof req.body.content === "string") input.content = req.body.content;
    const stored = req.file ? await storageService.upload(req.file, "notes") : undefined;
    if (!stored && Object.keys(input).length === 0) throw ApiError.badRequest("لا توجد بيانات للتحديث");
    const note = await svc.updateNote(id, p(req, "noteId"), input, stored);
    res.json({ success: true, data: { note } });
  },
  async deleteNote(req: Request, res: Response) {
    const data = await svc.deleteNote(await teacherId(req), p(req, "noteId"));
    res.json({ success: true, data });
  },

  /* Quizzes */
  async listQuizzes(req: Request, res: Response) {
    const quizzes = await svc.listQuizzes(await teacherId(req));
    res.json({ success: true, data: { quizzes } });
  },
  async quizTargets(req: Request, res: Response) {
    const courses = await svc.listQuizTargets(await teacherId(req));
    res.json({ success: true, data: { courses } });
  },
  async getQuiz(req: Request, res: Response) {
    const quiz = await svc.getQuiz(await teacherId(req), p(req, "quizId"));
    res.json({ success: true, data: { quiz } });
  },
  async createQuiz(req: Request, res: Response) {
    const quiz = await svc.createQuiz(await teacherId(req), req.body);
    res.status(201).json({ success: true, data: { quiz } });
  },
  async updateQuiz(req: Request, res: Response) {
    const quiz = await svc.updateQuiz(await teacherId(req), p(req, "quizId"), req.body);
    res.json({ success: true, data: { quiz } });
  },
  async setQuizAttachments(req: Request, res: Response) {
    const quiz = await svc.setQuizAttachments(await teacherId(req), p(req, "quizId"), req.body);
    res.json({ success: true, data: { quiz } });
  },
  async deleteQuiz(req: Request, res: Response) {
    const data = await svc.deleteQuiz(await teacherId(req), p(req, "quizId"));
    res.json({ success: true, data });
  },
  async getLessonQuiz(req: Request, res: Response) {
    const quiz = await svc.getLessonQuiz(await teacherId(req), p(req, "lessonId"));
    res.json({ success: true, data: { quiz } });
  },
  async upsertLessonQuiz(req: Request, res: Response) {
    const quiz = await svc.upsertLessonQuiz(await teacherId(req), p(req, "lessonId"), req.body);
    res.json({ success: true, data: { quiz } });
  },

  /* Students */
  async listStudents(req: Request, res: Response) {
    const data = await svc.listStudents(await teacherId(req), req.query as unknown as ListStudentsQuery);
    res.json({ success: true, data });
  },
  async getStudent(req: Request, res: Response) {
    const data = await svc.getStudent(await teacherId(req), p(req, "studentId"));
    res.json({ success: true, data });
  },

  /* Uploads */
  async uploadImage(req: Request, res: Response) {
    if (!req.file) throw ApiError.badRequest("لم يتم إرفاق صورة");
    const requested = String(req.body.folder ?? "images") as StorageFolder;
    const folder = UPLOAD_FOLDERS.includes(requested) ? requested : "images";
    const stored = await storageService.upload(req.file, folder);
    res.json({ success: true, data: { url: stored.url } });
  },

  async mediaConfig(_req: Request, res: Response) {
    res.json({
      success: true,
      data: { r2: storageService.isCloud, stream: streamService.isConfigured },
    });
  },
};
