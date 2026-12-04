import { prisma } from "../../db";
import { ApiError } from "../../utils/apiError";
import { quizzesService } from "../quizzes/quizzes.service";
import { mapLessonVideo, mapNote } from "./lesson.mapper";
import { SubmitQuizAttemptInput } from "./lessons.validation";

/** Teachers/admins can preview any lesson; students must be enrolled. */
async function assertCanViewLesson(
  user: { id: string; role: string } | undefined,
  lesson: { courseId: string; course: { teacher: { userId: string } } }
) {
  if (!user) throw ApiError.unauthorized("يجب تسجيل الدخول لفتح الدروس");
  if (user.role === "ADMIN") return null;
  if (user.role === "TEACHER") {
    if (lesson.course.teacher.userId !== user.id) {
      throw ApiError.forbidden("لا يمكنك معاينة درس لا يخصك");
    }
    return null;
  }
  const enrollment = await prisma.enrollment.findUnique({
    where: { userId_courseId: { userId: user.id, courseId: lesson.courseId } },
    select: { completedLessonIds: true },
  });
  if (!enrollment) throw ApiError.forbidden("يجب الاشتراك في الدورة لفتح الدروس");
  return enrollment;
}

async function resolveLessonQuiz(lessonId: string, quizId?: string) {
  const lesson = await prisma.lesson.findUnique({
    where: { id: lessonId },
    select: {
      id: true,
      title: true,
      quizzes: { select: { id: true }, orderBy: { createdAt: "asc" } },
    },
  });
  if (!lesson) throw ApiError.notFound("الدرس غير موجود");
  const target = quizId
    ? lesson.quizzes.find((q) => q.id === quizId)
    : lesson.quizzes[0];
  if (!target) throw ApiError.notFound("لا يوجد اختبار لهذا الدرس");
  return { lesson, quizId: target.id };
}

export const lessonsService = {
  async getById(lessonId: string, user?: { id: string; role: string }) {
    const lesson = await prisma.lesson.findUnique({
      where: { id: lessonId },
      include: {
        notes: { orderBy: { createdAt: "asc" } },
        quizzes: {
          select: { id: true, title: true, durationSeconds: true, _count: { select: { questions: true } } },
          orderBy: { createdAt: "asc" },
        },
        course: {
          select: {
            id: true,
            slug: true,
            title: true,
            teacher: { select: { userId: true } },
            lessons: { select: { id: true, order: true, title: true }, orderBy: { order: "asc" } },
          },
        },
      },
    });
    if (!lesson) throw ApiError.notFound("الدرس غير موجود");

    const enrollment = await assertCanViewLesson(user, lesson);

    return {
      id: lesson.id,
      courseId: lesson.courseId,
      title: lesson.title,
      order: lesson.order,
      duration: lesson.duration,
      description: lesson.description,
      imageUrl: lesson.thumbnailUrl,
      ...mapLessonVideo(lesson),
      hasPdf: lesson.hasPdf,
      pdfUrl: lesson.pdfUrl,
      pdfPages: lesson.pdfPages,
      notes: lesson.notes.map(mapNote),
      hasQuiz: lesson.quizzes.length > 0,
      quizDurationSeconds: lesson.quizzes[0]?.durationSeconds ?? null,
      quizzes: lesson.quizzes.map((q) => ({
        id: q.id,
        title: q.title,
        durationSeconds: q.durationSeconds,
        questionCount: q._count.questions,
      })),
      course: {
        id: lesson.course.id,
        slug: lesson.course.slug,
        title: lesson.course.title,
        lessons: lesson.course.lessons,
      },
      isCompleted: enrollment?.completedLessonIds.includes(lesson.id) ?? false,
    };
  },

  async complete(userId: string, lessonId: string) {
    const lesson = await prisma.lesson.findUnique({
      where: { id: lessonId },
      select: { id: true, courseId: true, order: true },
    });
    if (!lesson) throw ApiError.notFound("الدرس غير موجود");

    const enrollment = await prisma.enrollment.findUnique({
      where: { userId_courseId: { userId, courseId: lesson.courseId } },
    });
    if (!enrollment) {
      throw ApiError.forbidden("يجب التسجيل في الدورة قبل إكمال دروسها");
    }

    const completedLessonIds = enrollment.completedLessonIds.includes(lesson.id)
      ? enrollment.completedLessonIds
      : [...enrollment.completedLessonIds, lesson.id];
    const lessonCount = await prisma.lesson.count({ where: { courseId: lesson.courseId } });
    const progress = lessonCount
      ? Math.min(100, Math.round((completedLessonIds.length / lessonCount) * 100))
      : 0;

    const updatedEnrollment = await prisma.enrollment.update({
      where: { id: enrollment.id },
      data: { completedLessonIds, progress },
    });

    const nextLesson = await prisma.lesson.findFirst({
      where: { courseId: lesson.courseId, order: { gt: lesson.order } },
      select: { id: true, order: true },
      orderBy: { order: "asc" },
    });

    return {
      lessonId: lesson.id,
      isCompleted: true,
      progress: updatedEnrollment.progress,
      nextLesson,
    };
  },

  /** A lesson's quiz for taking (the first one, or a specific `quizId`). */
  async getQuizForTaking(lessonId: string, userId: string, quizId?: string) {
    const resolved = await resolveLessonQuiz(lessonId, quizId);
    return quizzesService.getForTaking(resolved.quizId, userId, {
      id: resolved.lesson.id,
      title: resolved.lesson.title,
    });
  },

  async submitQuizAttempt(
    userId: string,
    lessonId: string,
    input: SubmitQuizAttemptInput,
    quizId?: string
  ) {
    const resolved = await resolveLessonQuiz(lessonId, quizId);
    return quizzesService.submitAttempt(userId, resolved.quizId, input, resolved.lesson.id);
  },
};
