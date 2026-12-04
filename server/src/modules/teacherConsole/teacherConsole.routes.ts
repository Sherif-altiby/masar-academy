import { Router } from "express";

import { uploadImage, uploadNoteFile, uploadPdf } from "../../config/upload";
import { requireAuth } from "../../middlewares/auth.middleware";
import { requireRole } from "../../middlewares/role.middleware";
import { validate } from "../../middlewares/validate.middleware";
import { asyncHandler as h } from "../../utils/asyncHandler";
import { createCourseSchema, updateCourseSchema } from "../courses/courses.validation";
import { teacherConsoleController as c } from "./teacherConsole.controller";
import {
  createLessonSchema,
  createTeacherSubjectSchema,
  listStudentsQuerySchema,
  quizAttachmentsSchema,
  saveQuizSchema,
  updateLessonSchema,
  updateTeacherProfileSchema,
  updateTeacherSubjectSchema,
  upsertLessonQuizSchema,
  youtubeVideoSchema,
} from "./teacherConsole.validation";

const router = Router();

router.use(requireAuth, requireRole("TEACHER"));

/* Profile & stats */
router.get("/profile", h(c.getProfile));
router.patch("/profile", validate({ body: updateTeacherProfileSchema }), h(c.updateProfile));
router.get("/stats", h(c.getStats));
router.get("/media-config", h(c.mediaConfig));

/* Subjects */
router.get("/subjects", h(c.listSubjects));
router.post("/subjects", validate({ body: createTeacherSubjectSchema }), h(c.createSubject));
router.patch("/subjects/:id", validate({ body: updateTeacherSubjectSchema }), h(c.updateSubject));
router.delete("/subjects/:id", h(c.deleteSubject));

/* Courses */
router.get("/courses", h(c.listCourses));
router.post("/courses", validate({ body: createCourseSchema }), h(c.createCourse));
router.get("/courses/:slug", h(c.getCourse));
router.patch("/courses/:slug", validate({ body: updateCourseSchema }), h(c.updateCourse));
router.delete("/courses/:slug", h(c.deleteCourse));
router.post("/courses/:slug/lessons", validate({ body: createLessonSchema }), h(c.createLesson));

/* Lessons */
router.get("/lessons/:lessonId", h(c.getLesson));
router.patch("/lessons/:lessonId", validate({ body: updateLessonSchema }), h(c.updateLesson));
router.delete("/lessons/:lessonId", h(c.deleteLesson));

/* Lesson video (Cloudflare Stream direct upload, or YouTube link) */
router.post("/lessons/:lessonId/video/upload-url", h(c.createVideoUpload));
router.get("/lessons/:lessonId/video/status", h(c.videoStatus));
router.put("/lessons/:lessonId/video/youtube", validate({ body: youtubeVideoSchema }), h(c.setYoutubeVideo));
router.delete("/lessons/:lessonId/video", h(c.removeVideo));

/* Lesson PDF */
router.post("/lessons/:lessonId/pdf", uploadPdf.single("pdf"), h(c.attachPdf));
router.delete("/lessons/:lessonId/pdf", h(c.removePdf));

/* Lesson notes */
router.get("/lessons/:lessonId/notes", h(c.listNotes));
router.post("/lessons/:lessonId/notes", uploadNoteFile.single("file"), h(c.createNote));
router.patch("/notes/:noteId", uploadNoteFile.single("file"), h(c.updateNote));
router.delete("/notes/:noteId", h(c.deleteNote));

/* Lesson quiz (single-lesson shortcut) */
router.get("/lessons/:lessonId/quiz", h(c.getLessonQuiz));
router.put("/lessons/:lessonId/quiz", validate({ body: upsertLessonQuizSchema }), h(c.upsertLessonQuiz));

/* Quizzes (attach to any lessons / courses) */
router.get("/quizzes", h(c.listQuizzes));
router.get("/quiz-targets", h(c.quizTargets));
router.post("/quizzes", validate({ body: saveQuizSchema }), h(c.createQuiz));
router.get("/quizzes/:quizId", h(c.getQuiz));
router.put("/quizzes/:quizId", validate({ body: saveQuizSchema }), h(c.updateQuiz));
router.put("/quizzes/:quizId/attachments", validate({ body: quizAttachmentsSchema }), h(c.setQuizAttachments));
router.delete("/quizzes/:quizId", h(c.deleteQuiz));

/* Students */
router.get("/students", validate({ query: listStudentsQuerySchema }), h(c.listStudents));
router.get("/students/:studentId", h(c.getStudent));

/* Uploads (images for subjects, courses, lessons, quiz questions/answers, avatar) */
router.post("/uploads/image", uploadImage.single("image"), h(c.uploadImage));

export const teacherConsoleRoutes = router;
