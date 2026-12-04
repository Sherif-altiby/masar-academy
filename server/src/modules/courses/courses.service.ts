import { prisma } from "../../db";
import { ApiError } from "../../utils/apiError";
import { mapLessonVideo } from "../lessons/lesson.mapper";
import { courseSummaryInclude, mapCourseSummary } from "./course.mapper";

export const coursesService = {
  async list(filters: { subjectId?: string; teacherId?: string; levelId?: string }) {
    const courses = await prisma.course.findMany({
      where: {
        subjectId: filters.subjectId,
        teacherId: filters.teacherId,
        levelId: filters.levelId,
      },
      include: courseSummaryInclude,
      orderBy: { createdAt: "desc" },
    });
    return courses.map(mapCourseSummary);
  },

  async getBySlug(slug: string, userId?: string) {
    const course = await prisma.course.findUnique({
      where: { slug },
      include: {
        ...courseSummaryInclude,
        quizzes: {
          select: { id: true, title: true, durationSeconds: true, _count: { select: { questions: true } } },
          orderBy: { createdAt: "asc" },
        },
        lessons: {
          orderBy: { order: "asc" },
          include: {
            quizzes: { select: { id: true, title: true, durationSeconds: true } },
            _count: { select: { notes: true } },
          },
        },
      },
    });

    if (!course) throw ApiError.notFound("الدورة غير موجودة");

    const enrollment = userId
      ? await prisma.enrollment.findUnique({
          where: { userId_courseId: { userId, courseId: course.id } },
          select: { completedLessonIds: true, progress: true },
        })
      : null;

    return {
      ...mapCourseSummary(course),
      isEnrolled: Boolean(enrollment),
      progress: enrollment?.progress ?? 0,
      quizzes: course.quizzes.map((q) => ({
        id: q.id,
        title: q.title,
        durationSeconds: q.durationSeconds,
        questionCount: q._count.questions,
      })),
      lessons: course.lessons.map((lesson) => ({
        id: lesson.id,
        title: lesson.title,
        order: lesson.order,
        duration: lesson.duration,
        description: lesson.description,
        imageUrl: lesson.thumbnailUrl,
        ...mapLessonVideo(lesson),
        hasPdf: lesson.hasPdf,
        pdfPages: lesson.pdfPages,
        noteCount: lesson._count.notes,
        hasQuiz: lesson.quizzes.length > 0,
        quizDurationSeconds: lesson.quizzes[0]?.durationSeconds ?? null,
        quizzes: lesson.quizzes,
        isCompleted: enrollment?.completedLessonIds.includes(lesson.id) ?? false,
      })),
    };
  },

  async enroll(userId: string, slug: string) {
    const course = await prisma.course.findUnique({
      where: { slug },
      select: { id: true, isFree: true, teacherId: true },
    });
    if (!course) throw ApiError.notFound("الدورة غير موجودة");
    if (!course.isFree) {
      throw ApiError.badRequest("هذه الدورة مدفوعة ولا يمكن الاشتراك بها مجانًا");
    }

    const existing = await prisma.enrollment.findUnique({
      where: { userId_courseId: { userId, courseId: course.id } },
      select: { id: true, progress: true, completedLessonIds: true },
    });

    const enrollment =
      existing ??
      (await prisma.$transaction(async (tx) => {
        const created = await tx.enrollment.create({
          data: { userId, courseId: course.id },
          select: { id: true, progress: true, completedLessonIds: true },
        });
        await tx.course.update({
          where: { id: course.id },
          data: { studentCountCache: { increment: 1 } },
        });
        // Teacher's distinct-student counter.
        const otherEnrollments = await tx.enrollment.count({
          where: { userId, course: { teacherId: course.teacherId }, NOT: { id: created.id } },
        });
        if (otherEnrollments === 0) {
          await tx.teacherProfile.update({
            where: { id: course.teacherId },
            data: { studentCountCache: { increment: 1 } },
          });
        }
        return created;
      }));

    return {
      courseId: course.id,
      enrollmentId: enrollment.id,
      isEnrolled: true,
      progress: enrollment.progress,
      completedLessonIds: enrollment.completedLessonIds,
    };
  },
};
