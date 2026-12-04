import { randomUUID } from "crypto";

import { CodeLanguage, ContentType, Prisma } from "@prisma/client";

import { prisma } from "../../db";
import { storageService, StoredFile } from "../../services/storage.service";
import { streamService } from "../../services/stream.service";
import { ApiError } from "../../utils/apiError";
import { getInitials } from "../../utils/initials";
import slugify from "../../utils/slugify";
import { extractYoutubeId } from "../../utils/youtube";
import { courseSummaryInclude, mapCourseSummary } from "../courses/course.mapper";
import { CreateCourseInput, UpdateCourseInput } from "../courses/courses.validation";
import { mapLessonVideo, mapNote } from "../lessons/lesson.mapper";
import {
  CreateLessonInput,
  CreateTeacherSubjectInput,
  ListStudentsQuery,
  QuizAttachmentsInput,
  SaveQuizInput,
  UpdateLessonInput,
  UpdateTeacherProfileInput,
  UpdateTeacherSubjectInput,
  UpsertLessonQuizInput,
} from "./teacherConsole.validation";

/* ============================== helpers ============================== */

async function getProfileOrThrow(userId: string) {
  const profile = await prisma.teacherProfile.findUnique({ where: { userId } });
  if (!profile) throw ApiError.forbidden("هذا الحساب ليس لديه ملف مدرّس نشط");
  return profile;
}

async function getOwnedCourseOrThrow(teacherId: string, slug: string) {
  const course = await prisma.course.findUnique({ where: { slug } });
  if (!course) throw ApiError.notFound("الدورة غير موجودة");
  if (course.teacherId !== teacherId) throw ApiError.forbidden("لا يمكنك إدارة دورة لا تخصك");
  return course;
}

async function getOwnedLessonOrThrow(teacherId: string, lessonId: string) {
  const lesson = await prisma.lesson.findUnique({
    where: { id: lessonId },
    include: { course: { select: { id: true, slug: true, teacherId: true } } },
  });
  if (!lesson) throw ApiError.notFound("الدرس غير موجود");
  if (lesson.course.teacherId !== teacherId) throw ApiError.forbidden("لا يمكنك إدارة درس لا يخصك");
  return lesson;
}

async function getOwnedQuizOrThrow(teacherId: string, quizId: string) {
  const quiz = await prisma.quiz.findUnique({ where: { id: quizId } });
  if (!quiz) throw ApiError.notFound("الاختبار غير موجود");
  if (quiz.teacherId !== teacherId) throw ApiError.forbidden("لا يمكنك إدارة اختبار لا يخصك");
  return quiz;
}

/** Teachers may use their own subjects or platform subjects created by the admin. */
async function assertUsableSubject(teacherId: string, subjectId: string) {
  const subject = await prisma.subject.findUnique({
    where: { id: subjectId },
    select: { teacherId: true },
  });
  if (!subject) throw ApiError.badRequest("المادة الدراسية غير موجودة");
  if (subject.teacherId && subject.teacherId !== teacherId) {
    throw ApiError.forbidden("لا يمكنك استخدام مادة مدرّس آخر");
  }
}

async function assertLevelExists(levelId: string) {
  const level = await prisma.level.findUnique({ where: { id: levelId }, select: { id: true } });
  if (!level) throw ApiError.badRequest("المرحلة الدراسية غير موجودة");
}

/** Lessons/courses a quiz is attached to must belong to the same teacher. */
async function assertOwnedTargets(teacherId: string, lessonIds: string[], courseIds: string[]) {
  if (lessonIds.length) {
    const owned = await prisma.lesson.count({
      where: { id: { in: lessonIds }, course: { teacherId } },
    });
    if (owned !== new Set(lessonIds).size) throw ApiError.forbidden("بعض الدروس المحددة لا تخصك");
  }
  if (courseIds.length) {
    const owned = await prisma.course.count({ where: { id: { in: courseIds }, teacherId } });
    if (owned !== new Set(courseIds).size) throw ApiError.forbidden("بعض الدورات المحددة لا تخصك");
  }
}

async function uniqueCourseSlug(title: string) {
  const base = slugify(title);
  let slug = base;
  let suffix = 1;
  while (await prisma.course.findUnique({ where: { slug }, select: { id: true } })) {
    suffix += 1;
    slug = `${base}-${suffix}`;
  }
  return slug;
}

function mapOwnLesson(
  lesson: Prisma.LessonGetPayload<{
    include: {
      notes: true;
      quizzes: { select: { id: true; title: true; durationSeconds: true } };
    };
  }>
) {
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
    quizzes: lesson.quizzes,
    createdAt: lesson.createdAt,
    updatedAt: lesson.updatedAt,
  };
}

const ownLessonInclude = {
  notes: { orderBy: { createdAt: "asc" } },
  quizzes: { select: { id: true, title: true, durationSeconds: true }, orderBy: { createdAt: "asc" } },
} satisfies Prisma.LessonInclude;

const quizDetailInclude = {
  questions: {
    orderBy: { order: "asc" },
    include: { options: { orderBy: { order: "asc" } } },
  },
  lessons: {
    select: { id: true, title: true, order: true, course: { select: { id: true, slug: true, title: true } } },
  },
  courses: { select: { id: true, slug: true, title: true } },
  _count: { select: { attempts: true } },
} satisfies Prisma.QuizInclude;

type QuizDetail = Prisma.QuizGetPayload<{ include: typeof quizDetailInclude }>;

function mapQuizDetail(quiz: QuizDetail) {
  return {
    id: quiz.id,
    title: quiz.title,
    description: quiz.description,
    durationSeconds: quiz.durationSeconds,
    durationMinutes: Math.max(1, Math.round(quiz.durationSeconds / 60)),
    questions: quiz.questions,
    lessons: quiz.lessons,
    courses: quiz.courses,
    attemptCount: quiz._count.attempts,
    createdAt: quiz.createdAt,
    updatedAt: quiz.updatedAt,
  };
}

/** Replaces all questions of a quiz inside a transaction. */
async function writeQuestions(
  tx: Prisma.TransactionClient,
  quizId: string,
  questions: SaveQuizInput["questions"]
) {
  await tx.quizQuestion.deleteMany({ where: { quizId } });
  for (const [qIndex, q] of questions.entries()) {
    await tx.quizQuestion.create({
      data: {
        quizId,
        question: q.question,
        imageUrl: q.imageUrl || null,
        contentType: q.contentType as ContentType,
        codeLanguage:
          q.contentType === "CODE" ? ((q.codeLanguage ?? "OTHER") as CodeLanguage) : null,
        correctIndex: q.correctIndex,
        order: qIndex + 1,
        options: {
          create: q.options.map((o, oIndex) => ({
            text: o.text ?? "",
            imageUrl: o.imageUrl || null,
            contentType: o.contentType as ContentType,
            codeLanguage:
              o.contentType === "CODE" ? ((o.codeLanguage ?? "OTHER") as CodeLanguage) : null,
            order: oIndex,
          })),
        },
      },
    });
  }
}

/* ============================== service ============================== */

export const teacherConsoleService = {
  getProfileOrThrow,

  /* ------------------------------ Profile ------------------------------ */

  async getOwnProfile(userId: string) {
    const profile = await prisma.teacherProfile.findUnique({
      where: { userId },
      include: {
        user: true,
        subject: { select: { id: true, name: true } },
        ownedSubjects: { select: { id: true, name: true }, orderBy: { createdAt: "asc" } },
      },
    });
    if (!profile) throw ApiError.forbidden("هذا الحساب ليس لديه ملف مدرّس نشط");

    const subjects = profile.ownedSubjects.length
      ? profile.ownedSubjects
      : profile.subject
        ? [profile.subject]
        : [];

    return {
      id: profile.id,
      userId: profile.userId,
      slug: profile.slug,
      fullName: profile.user.fullName,
      phone: profile.user.phone,
      email: profile.user.email,
      avatarUrl: profile.avatarUrl ?? profile.user.avatarUrl,
      avatarInitials: profile.user.avatarInitials,
      title: profile.title,
      about: profile.about,
      education: profile.education,
      credentials: profile.credentials,
      yearsExperience: profile.yearsExperience,
      socialLinks: (profile.socialLinks ?? {}) as Record<string, string>,
      subjectId: subjects[0]?.id ?? null,
      subjectName: subjects.map((s) => s.name).join("، "),
      subjects,
      rating: profile.ratingCache,
      reviewCount: profile.reviewCountCache,
      studentCount: profile.studentCountCache,
    };
  },

  async updateOwnProfile(userId: string, input: UpdateTeacherProfileInput) {
    const profile = await getProfileOrThrow(userId);

    if (input.phone) {
      const taken = await prisma.user.findFirst({
        where: { phone: input.phone, NOT: { id: userId } },
        select: { id: true },
      });
      if (taken) throw ApiError.conflict("رقم الهاتف مستخدم بالفعل");
    }
    if (input.email) {
      const taken = await prisma.user.findFirst({
        where: { email: input.email, NOT: { id: userId } },
        select: { id: true },
      });
      if (taken) throw ApiError.conflict("البريد الإلكتروني مستخدم بالفعل");
    }

    // Drop empty social links so the stored JSON only holds real links.
    const socialLinks = input.socialLinks
      ? Object.fromEntries(Object.entries(input.socialLinks).filter(([, v]) => v && v.trim()))
      : undefined;

    await prisma.$transaction([
      prisma.user.update({
        where: { id: userId },
        data: {
          ...(input.fullName && {
            fullName: input.fullName,
            avatarInitials: getInitials(input.fullName),
          }),
          ...(input.phone && { phone: input.phone }),
          ...(input.email !== undefined && { email: input.email }),
          ...(input.avatarUrl !== undefined && { avatarUrl: input.avatarUrl }),
        },
      }),
      prisma.teacherProfile.update({
        where: { id: profile.id },
        data: {
          ...(input.title !== undefined && { title: input.title }),
          ...(input.about !== undefined && { about: input.about }),
          ...(input.education !== undefined && { education: input.education }),
          ...(input.credentials !== undefined && { credentials: input.credentials }),
          ...(input.yearsExperience !== undefined && { yearsExperience: input.yearsExperience }),
          ...(input.avatarUrl !== undefined && { avatarUrl: input.avatarUrl }),
          ...(socialLinks !== undefined && { socialLinks }),
        },
      }),
    ]);

    return this.getOwnProfile(userId);
  },

  /* ------------------------------ Subjects ----------------------------- */

  async listSubjects(teacherId: string) {
    const subjects = await prisma.subject.findMany({
      where: { teacherId },
      include: { _count: { select: { courses: true } } },
      orderBy: { createdAt: "asc" },
    });
    return subjects.map((s) => ({
      id: s.id,
      name: s.name,
      imageUrl: s.imageUrl,
      description: s.description,
      icon: s.icon,
      color: s.color,
      courseCount: s._count.courses,
      isOwn: true,
      createdAt: s.createdAt,
    }));
  },

  /** Subjects the teacher can put a course in: their own + platform subjects. */
  async listUsableSubjects(teacherId: string) {
    const subjects = await prisma.subject.findMany({
      where: { OR: [{ teacherId }, { teacherId: null }] },
      orderBy: [{ teacherId: { sort: "asc", nulls: "last" } }, { name: "asc" }],
      select: { id: true, name: true, imageUrl: true, teacherId: true },
    });
    return subjects.map((s) => ({ id: s.id, name: s.name, imageUrl: s.imageUrl, isOwn: s.teacherId === teacherId }));
  },

  async createSubject(teacherId: string, input: CreateTeacherSubjectInput) {
    const subject = await prisma.subject.create({
      data: {
        name: input.name,
        imageUrl: input.imageUrl,
        description: input.description ?? "",
        ...(input.icon && { icon: input.icon }),
        ...(input.color && { color: input.color }),
        teacherId,
      },
    });
    // First subject becomes the teacher's primary subject (used in public listings).
    await prisma.teacherProfile.updateMany({
      where: { id: teacherId, subjectId: null },
      data: { subjectId: subject.id },
    });
    return subject;
  },

  async updateSubject(teacherId: string, subjectId: string, input: UpdateTeacherSubjectInput) {
    const subject = await prisma.subject.findUnique({ where: { id: subjectId } });
    if (!subject) throw ApiError.notFound("المادة غير موجودة");
    if (subject.teacherId !== teacherId) throw ApiError.forbidden("لا يمكنك تعديل مادة لا تخصك");
    const updated = await prisma.subject.update({ where: { id: subjectId }, data: input });
    if (input.imageUrl && input.imageUrl !== subject.imageUrl) {
      await storageService.removeByUrl(subject.imageUrl);
    }
    return updated;
  },

  async deleteSubject(teacherId: string, subjectId: string) {
    const subject = await prisma.subject.findUnique({
      where: { id: subjectId },
      include: { _count: { select: { courses: true } } },
    });
    if (!subject) throw ApiError.notFound("المادة غير موجودة");
    if (subject.teacherId !== teacherId) throw ApiError.forbidden("لا يمكنك حذف مادة لا تخصك");
    if (subject._count.courses > 0) {
      throw ApiError.conflict("لا يمكن حذف مادة بها دورات، احذف الدورات أو انقلها أولاً");
    }
    await prisma.$transaction([
      prisma.teacherProfile.updateMany({ where: { subjectId }, data: { subjectId: null } }),
      prisma.subject.delete({ where: { id: subjectId } }),
    ]);
    await storageService.removeByUrl(subject.imageUrl);
    return { deleted: true, subjectId };
  },

  /* ------------------------------ Courses ------------------------------ */

  async listCourses(teacherId: string, subjectId?: string) {
    const courses = await prisma.course.findMany({
      where: { teacherId, ...(subjectId && { subjectId }) },
      include: courseSummaryInclude,
      orderBy: { createdAt: "desc" },
    });
    return courses.map(mapCourseSummary);
  },

  async getCourse(teacherId: string, slug: string) {
    const course = await prisma.course.findUnique({
      where: { slug },
      include: {
        ...courseSummaryInclude,
        lessons: { orderBy: { order: "asc" }, include: ownLessonInclude },
        quizzes: { select: { id: true, title: true, durationSeconds: true } },
      },
    });
    if (!course) throw ApiError.notFound("الدورة غير موجودة");
    if (course.teacherId !== teacherId) throw ApiError.forbidden("لا يمكنك إدارة دورة لا تخصك");

    return {
      ...mapCourseSummary(course),
      quizzes: course.quizzes,
      lessons: course.lessons.map(mapOwnLesson),
    };
  },

  async createCourse(teacherId: string, input: CreateCourseInput) {
    await assertUsableSubject(teacherId, input.subjectId);
    await assertLevelExists(input.levelId);

    const course = await prisma.course.create({
      data: {
        id: randomUUID(),
        slug: await uniqueCourseSlug(input.title),
        title: input.title,
        description: input.description,
        imageUrl: input.imageUrl,
        subjectId: input.subjectId,
        levelId: input.levelId,
        teacherId,
        isFree: input.isFree,
        price: input.isFree ? 0 : input.price,
        discountPercent: input.isFree ? 0 : input.discountPercent,
      },
      include: courseSummaryInclude,
    });
    return mapCourseSummary(course);
  },

  async updateCourse(teacherId: string, slug: string, input: UpdateCourseInput) {
    const course = await getOwnedCourseOrThrow(teacherId, slug);
    if (input.subjectId) await assertUsableSubject(teacherId, input.subjectId);
    if (input.levelId) await assertLevelExists(input.levelId);

    const isFree = input.isFree ?? course.isFree;
    const price = input.price ?? course.price;
    if (!isFree && price <= 0) throw ApiError.badRequest("أدخل سعر الدورة المدفوعة");

    const updated = await prisma.course.update({
      where: { id: course.id },
      data: {
        ...input,
        isFree,
        price: isFree ? 0 : price,
        discountPercent: isFree ? 0 : input.discountPercent ?? course.discountPercent,
      },
      include: courseSummaryInclude,
    });
    if (input.imageUrl && input.imageUrl !== course.imageUrl) {
      await storageService.removeByUrl(course.imageUrl);
    }
    return mapCourseSummary(updated);
  },

  async deleteCourse(teacherId: string, slug: string) {
    const course = await getOwnedCourseOrThrow(teacherId, slug);
    const enrolled = await prisma.enrollment.count({ where: { courseId: course.id } });
    if (enrolled > 0) {
      throw ApiError.conflict(`لا يمكن حذف دورة مشترك بها ${enrolled} طالب`);
    }
    const lessons = await prisma.lesson.findMany({
      where: { courseId: course.id },
      include: { notes: { select: { fileUrl: true } } },
    });
    await prisma.course.delete({ where: { id: course.id } });

    // Clean up media after the database delete succeeded.
    await storageService.removeByUrl(course.imageUrl);
    for (const lesson of lessons) {
      await storageService.removeByUrl(lesson.thumbnailUrl);
      await storageService.removeByUrl(lesson.pdfUrl);
      for (const note of lesson.notes) await storageService.removeByUrl(note.fileUrl);
      if (lesson.videoProvider === "CLOUDFLARE" && lesson.videoId) {
        await streamService.deleteVideo(lesson.videoId);
      }
    }
    return { deleted: true, slug };
  },

  /* ------------------------------ Lessons ------------------------------ */

  async getLesson(teacherId: string, lessonId: string) {
    await getOwnedLessonOrThrow(teacherId, lessonId);
    const lesson = await prisma.lesson.findUniqueOrThrow({
      where: { id: lessonId },
      include: { ...ownLessonInclude, course: { select: { id: true, slug: true, title: true } } },
    });
    return { ...mapOwnLesson(lesson), course: lesson.course };
  },

  async createLesson(teacherId: string, courseSlug: string, input: CreateLessonInput) {
    const course = await getOwnedCourseOrThrow(teacherId, courseSlug);

    let videoId: string | null = null;
    if (input.videoUrl) {
      videoId = extractYoutubeId(input.videoUrl);
      if (!videoId) throw ApiError.badRequest("رابط يوتيوب غير صحيح");
    }

    const maxOrder = await prisma.lesson.aggregate({
      where: { courseId: course.id },
      _max: { order: true },
    });
    const nextOrder = (maxOrder._max.order ?? 0) + 1;

    const lesson = await prisma.$transaction(async (tx) => {
      let order = nextOrder;
      if (input.order && input.order < nextOrder) {
        // Insert in the middle: shift later lessons down (two-step to respect the unique index).
        order = input.order;
        const toShift = await tx.lesson.findMany({
          where: { courseId: course.id, order: { gte: order } },
          select: { id: true, order: true },
        });
        for (const l of toShift) {
          await tx.lesson.update({ where: { id: l.id }, data: { order: -l.order - 1 } });
        }
        for (const l of toShift) {
          await tx.lesson.update({ where: { id: l.id }, data: { order: l.order + 1 } });
        }
      }

      return tx.lesson.create({
        data: {
          courseId: course.id,
          title: input.title,
          description: input.description,
          duration: input.duration || "—",
          order,
          thumbnailUrl:
            input.imageUrl || (videoId ? `https://img.youtube.com/vi/${videoId}/hqdefault.jpg` : null),
          videoId,
          videoProvider: "YOUTUBE",
          videoStatus: videoId ? "READY" : "NONE",
        },
        include: ownLessonInclude,
      });
    });

    return mapOwnLesson(lesson);
  },

  async updateLesson(teacherId: string, lessonId: string, input: UpdateLessonInput) {
    const lesson = await getOwnedLessonOrThrow(teacherId, lessonId);

    await prisma.$transaction(async (tx) => {
      if (input.order && input.order !== lesson.order) {
        const other = await tx.lesson.findUnique({
          where: { courseId_order: { courseId: lesson.courseId, order: input.order } },
          select: { id: true },
        });
        // Swap positions with the lesson currently at the target order.
        await tx.lesson.update({ where: { id: lesson.id }, data: { order: -1 } });
        if (other) {
          await tx.lesson.update({ where: { id: other.id }, data: { order: lesson.order } });
        }
        await tx.lesson.update({ where: { id: lesson.id }, data: { order: input.order } });
      }

      await tx.lesson.update({
        where: { id: lesson.id },
        data: {
          ...(input.title !== undefined && { title: input.title }),
          ...(input.description !== undefined && { description: input.description }),
          ...(input.duration !== undefined && { duration: input.duration || "—" }),
          ...(input.imageUrl !== undefined && { thumbnailUrl: input.imageUrl }),
        },
      });
    });

    if (input.imageUrl !== undefined && input.imageUrl !== lesson.thumbnailUrl) {
      await storageService.removeByUrl(lesson.thumbnailUrl);
    }
    return this.getLesson(teacherId, lessonId);
  },

  async deleteLesson(teacherId: string, lessonId: string) {
    const lesson = await getOwnedLessonOrThrow(teacherId, lessonId);
    const notes = await prisma.lessonNote.findMany({
      where: { lessonId },
      select: { fileUrl: true },
    });

    await prisma.$transaction(async (tx) => {
      await tx.lesson.delete({ where: { id: lesson.id } });
      // Close the gap in ordering.
      const later = await tx.lesson.findMany({
        where: { courseId: lesson.courseId, order: { gt: lesson.order } },
        orderBy: { order: "asc" },
        select: { id: true, order: true },
      });
      for (const l of later) {
        await tx.lesson.update({ where: { id: l.id }, data: { order: l.order - 1 } });
      }
      // Remove the lesson from students' completed lists and recompute progress.
      const enrollments = await tx.enrollment.findMany({
        where: { courseId: lesson.courseId },
        select: { id: true, completedLessonIds: true },
      });
      const remaining = await tx.lesson.count({ where: { courseId: lesson.courseId } });
      for (const e of enrollments) {
        const completed = e.completedLessonIds.filter((id) => id !== lesson.id);
        await tx.enrollment.update({
          where: { id: e.id },
          data: {
            completedLessonIds: completed,
            progress: remaining ? Math.min(100, Math.round((completed.length / remaining) * 100)) : 0,
          },
        });
      }
    });

    await storageService.removeByUrl(lesson.thumbnailUrl);
    await storageService.removeByUrl(lesson.pdfUrl);
    for (const note of notes) await storageService.removeByUrl(note.fileUrl);
    if (lesson.videoProvider === "CLOUDFLARE" && lesson.videoId) {
      await streamService.deleteVideo(lesson.videoId);
    }
    return { deleted: true, lessonId };
  },

  /* ------------------------------- Video ------------------------------- */

  /** Step 1 of a Cloudflare Stream upload: get a one-time URL the browser uploads to. */
  async createVideoUpload(teacherId: string, lessonId: string) {
    const lesson = await getOwnedLessonOrThrow(teacherId, lessonId);
    const { uid, uploadURL } = await streamService.createDirectUpload({
      name: lesson.title,
      lessonId: lesson.id,
      courseId: lesson.courseId,
    });

    const previous =
      lesson.videoProvider === "CLOUDFLARE" && lesson.videoId ? lesson.videoId : null;

    await prisma.lesson.update({
      where: { id: lesson.id },
      data: { videoProvider: "CLOUDFLARE", videoId: uid, videoStatus: "PENDING" },
    });
    if (previous && previous !== uid) await streamService.deleteVideo(previous);

    return { uid, uploadURL };
  },

  /** Step 2: poll Cloudflare until the video is encoded and ready to stream. */
  async syncVideoStatus(teacherId: string, lessonId: string) {
    const lesson = await getOwnedLessonOrThrow(teacherId, lessonId);
    if (lesson.videoProvider !== "CLOUDFLARE" || !lesson.videoId) {
      return { ...mapLessonVideo(lesson), duration: lesson.duration };
    }

    let video: Awaited<ReturnType<typeof streamService.getVideo>> | null = null;
    try {
      video = await streamService.getVideo(lesson.videoId);
    } catch (error) {
      if (error instanceof ApiError && error.statusCode === 404) {
        // Upload URL was created but the file never arrived.
        video = null;
      } else {
        throw error;
      }
    }

    const videoStatus = video?.ready ? "READY" : video?.failed ? "ERROR" : "PENDING";
    const updated = await prisma.lesson.update({
      where: { id: lesson.id },
      data: {
        videoStatus,
        ...(video?.ready && video.duration !== "—" && { duration: video.duration }),
        ...(video?.ready && !lesson.thumbnailUrl && { thumbnailUrl: streamService.thumbnailUrl(lesson.videoId) }),
      },
    });
    return {
      ...mapLessonVideo(updated),
      duration: updated.duration,
      state: video?.state ?? "waiting_upload",
    };
  },

  async setYoutubeVideo(teacherId: string, lessonId: string, videoUrl: string) {
    const lesson = await getOwnedLessonOrThrow(teacherId, lessonId);
    const videoId = extractYoutubeId(videoUrl);
    if (!videoId) throw ApiError.badRequest("رابط يوتيوب غير صحيح");
    const previous = lesson.videoProvider === "CLOUDFLARE" ? lesson.videoId : null;

    await prisma.lesson.update({
      where: { id: lesson.id },
      data: {
        videoProvider: "YOUTUBE",
        videoId,
        videoStatus: "READY",
        ...(!lesson.thumbnailUrl && { thumbnailUrl: `https://img.youtube.com/vi/${videoId}/hqdefault.jpg` }),
      },
    });
    if (previous) await streamService.deleteVideo(previous);
    return this.getLesson(teacherId, lessonId);
  },

  async removeVideo(teacherId: string, lessonId: string) {
    const lesson = await getOwnedLessonOrThrow(teacherId, lessonId);
    await prisma.lesson.update({
      where: { id: lesson.id },
      data: { videoId: null, videoStatus: "NONE", videoProvider: "YOUTUBE" },
    });
    if (lesson.videoProvider === "CLOUDFLARE" && lesson.videoId) {
      await streamService.deleteVideo(lesson.videoId);
    }
    return this.getLesson(teacherId, lessonId);
  },

  /* -------------------------------- PDF -------------------------------- */

  async attachPdf(teacherId: string, lessonId: string, file: StoredFile, pages?: number) {
    const lesson = await getOwnedLessonOrThrow(teacherId, lessonId);
    const updated = await prisma.lesson.update({
      where: { id: lesson.id },
      data: { hasPdf: true, pdfUrl: file.url, pdfPages: pages ?? null },
      include: ownLessonInclude,
    });
    if (lesson.pdfUrl && lesson.pdfUrl !== file.url) await storageService.removeByUrl(lesson.pdfUrl);
    return mapOwnLesson(updated);
  },

  async removePdf(teacherId: string, lessonId: string) {
    const lesson = await getOwnedLessonOrThrow(teacherId, lessonId);
    const updated = await prisma.lesson.update({
      where: { id: lesson.id },
      data: { hasPdf: false, pdfUrl: null, pdfPages: null },
      include: ownLessonInclude,
    });
    await storageService.removeByUrl(lesson.pdfUrl);
    return mapOwnLesson(updated);
  },

  /* ------------------------------- Notes ------------------------------- */

  async listNotes(teacherId: string, lessonId: string) {
    await getOwnedLessonOrThrow(teacherId, lessonId);
    const notes = await prisma.lessonNote.findMany({
      where: { lessonId },
      orderBy: { createdAt: "asc" },
    });
    return notes.map(mapNote);
  },

  async createNote(
    teacherId: string,
    lessonId: string,
    input: { title: string; content?: string },
    file?: StoredFile
  ) {
    await getOwnedLessonOrThrow(teacherId, lessonId);
    if (!input.content?.trim() && !file) {
      throw ApiError.badRequest("أضف نص الملاحظة أو ملفًا مرفقًا");
    }
    const note = await prisma.lessonNote.create({
      data: {
        lessonId,
        title: input.title,
        content: input.content?.trim() ?? "",
        fileUrl: file?.url ?? null,
        fileName: file?.fileName ?? null,
        fileType: file?.contentType ?? null,
        fileSize: file?.size ?? null,
      },
    });
    return mapNote(note);
  },

  async updateNote(
    teacherId: string,
    noteId: string,
    input: { title?: string; content?: string },
    file?: StoredFile
  ) {
    const note = await prisma.lessonNote.findUnique({
      where: { id: noteId },
      include: { lesson: { select: { course: { select: { teacherId: true } } } } },
    });
    if (!note) throw ApiError.notFound("الملاحظة غير موجودة");
    if (note.lesson.course.teacherId !== teacherId) {
      throw ApiError.forbidden("لا يمكنك تعديل ملاحظة لا تخصك");
    }
    const updated = await prisma.lessonNote.update({
      where: { id: noteId },
      data: {
        ...(input.title !== undefined && { title: input.title }),
        ...(input.content !== undefined && { content: input.content }),
        ...(file && {
          fileUrl: file.url,
          fileName: file.fileName,
          fileType: file.contentType,
          fileSize: file.size,
        }),
      },
    });
    if (file && note.fileUrl) await storageService.removeByUrl(note.fileUrl);
    return mapNote(updated);
  },

  async deleteNote(teacherId: string, noteId: string) {
    const note = await prisma.lessonNote.findUnique({
      where: { id: noteId },
      include: { lesson: { select: { course: { select: { teacherId: true } } } } },
    });
    if (!note) throw ApiError.notFound("الملاحظة غير موجودة");
    if (note.lesson.course.teacherId !== teacherId) {
      throw ApiError.forbidden("لا يمكنك حذف ملاحظة لا تخصك");
    }
    await prisma.lessonNote.delete({ where: { id: noteId } });
    await storageService.removeByUrl(note.fileUrl);
    return { deleted: true, noteId };
  },

  /* ------------------------------ Quizzes ------------------------------ */

  async listQuizzes(teacherId: string) {
    const quizzes = await prisma.quiz.findMany({
      where: { teacherId },
      include: {
        _count: { select: { questions: true, attempts: true } },
        lessons: { select: { id: true, title: true, course: { select: { slug: true, title: true } } } },
        courses: { select: { id: true, slug: true, title: true } },
      },
      orderBy: { updatedAt: "desc" },
    });
    return quizzes.map((q) => ({
      id: q.id,
      title: q.title,
      description: q.description,
      durationSeconds: q.durationSeconds,
      questionCount: q._count.questions,
      attemptCount: q._count.attempts,
      lessons: q.lessons,
      courses: q.courses,
      updatedAt: q.updatedAt,
    }));
  },

  /** Courses with their lessons, for picking what a quiz is attached to. */
  async listQuizTargets(teacherId: string) {
    return prisma.course.findMany({
      where: { teacherId },
      select: {
        id: true,
        slug: true,
        title: true,
        lessons: { select: { id: true, title: true, order: true }, orderBy: { order: "asc" } },
      },
      orderBy: { createdAt: "desc" },
    });
  },

  async getQuiz(teacherId: string, quizId: string) {
    await getOwnedQuizOrThrow(teacherId, quizId);
    const quiz = await prisma.quiz.findUniqueOrThrow({
      where: { id: quizId },
      include: quizDetailInclude,
    });
    return mapQuizDetail(quiz);
  },

  async createQuiz(teacherId: string, input: SaveQuizInput) {
    const lessonIds = input.lessonIds ?? [];
    const courseIds = input.courseIds ?? [];
    await assertOwnedTargets(teacherId, lessonIds, courseIds);

    const quizId = await prisma.$transaction(async (tx) => {
      const quiz = await tx.quiz.create({
        data: {
          teacherId,
          title: input.title,
          description: input.description ?? "",
          durationSeconds: input.durationMinutes * 60,
          lessons: { connect: lessonIds.map((id) => ({ id })) },
          courses: { connect: courseIds.map((id) => ({ id })) },
        },
      });
      await writeQuestions(tx, quiz.id, input.questions);
      return quiz.id;
    });
    return this.getQuiz(teacherId, quizId);
  },

  async updateQuiz(teacherId: string, quizId: string, input: SaveQuizInput) {
    await getOwnedQuizOrThrow(teacherId, quizId);
    if (input.lessonIds || input.courseIds) {
      await assertOwnedTargets(teacherId, input.lessonIds ?? [], input.courseIds ?? []);
    }

    await prisma.$transaction(async (tx) => {
      await tx.quiz.update({
        where: { id: quizId },
        data: {
          title: input.title,
          description: input.description ?? "",
          durationSeconds: input.durationMinutes * 60,
          ...(input.lessonIds && { lessons: { set: input.lessonIds.map((id) => ({ id })) } }),
          ...(input.courseIds && { courses: { set: input.courseIds.map((id) => ({ id })) } }),
        },
      });
      await writeQuestions(tx, quizId, input.questions);
    });
    return this.getQuiz(teacherId, quizId);
  },

  async setQuizAttachments(teacherId: string, quizId: string, input: QuizAttachmentsInput) {
    await getOwnedQuizOrThrow(teacherId, quizId);
    await assertOwnedTargets(teacherId, input.lessonIds, input.courseIds);
    await prisma.quiz.update({
      where: { id: quizId },
      data: {
        lessons: { set: input.lessonIds.map((id) => ({ id })) },
        courses: { set: input.courseIds.map((id) => ({ id })) },
      },
    });
    return this.getQuiz(teacherId, quizId);
  },

  async deleteQuiz(teacherId: string, quizId: string) {
    await getOwnedQuizOrThrow(teacherId, quizId);
    await prisma.quiz.delete({ where: { id: quizId } });
    return { deleted: true, quizId };
  },

  /** Legacy single-lesson quiz editor: reads the lesson's first quiz. */
  async getLessonQuiz(teacherId: string, lessonId: string) {
    const lesson = await getOwnedLessonOrThrow(teacherId, lessonId);
    const quiz = await prisma.quiz.findFirst({
      where: { lessons: { some: { id: lessonId } } },
      include: quizDetailInclude,
      orderBy: { createdAt: "asc" },
    });
    return {
      lessonId: lesson.id,
      lessonTitle: lesson.title,
      quizId: quiz?.id ?? null,
      title: quiz?.title ?? `اختبار: ${lesson.title}`,
      durationMinutes: quiz ? Math.max(1, Math.round(quiz.durationSeconds / 60)) : 10,
      questions: quiz?.questions ?? [],
    };
  },

  /** Legacy single-lesson quiz editor: saves into the lesson's first quiz (or creates one). */
  async upsertLessonQuiz(teacherId: string, lessonId: string, input: UpsertLessonQuizInput) {
    const lesson = await getOwnedLessonOrThrow(teacherId, lessonId);
    const existing = await prisma.quiz.findFirst({
      where: { lessons: { some: { id: lessonId } }, teacherId },
      orderBy: { createdAt: "asc" },
      select: { id: true, title: true },
    });
    const payload: SaveQuizInput = {
      title: input.title ?? existing?.title ?? `اختبار: ${lesson.title}`,
      description: input.description,
      durationMinutes: input.durationMinutes,
      questions: input.questions,
    };
    if (existing) {
      await this.updateQuiz(teacherId, existing.id, payload);
    } else {
      await this.createQuiz(teacherId, { ...payload, lessonIds: [lessonId] });
    }
    return this.getLessonQuiz(teacherId, lessonId);
  },

  /* ------------------------------ Students ----------------------------- */

  async listStudents(teacherId: string, query: ListStudentsQuery) {
    const enrollments = await prisma.enrollment.findMany({
      where: {
        course: { teacherId, ...(query.courseId && { id: query.courseId }) },
        ...(query.search && {
          user: {
            OR: [
              { fullName: { contains: query.search, mode: "insensitive" } },
              { phone: { contains: query.search } },
              { email: { contains: query.search, mode: "insensitive" } },
            ],
          },
        }),
      },
      include: {
        user: {
          select: {
            id: true,
            fullName: true,
            phone: true,
            parentPhone: true,
            email: true,
            grade: true,
            avatarInitials: true,
            avatarUrl: true,
          },
        },
        course: { select: { id: true, slug: true, title: true, _count: { select: { lessons: true } } } },
      },
      orderBy: { enrolledAt: "desc" },
    });

    const userIds = [...new Set(enrollments.map((e) => e.userId))];
    const attempts = userIds.length
      ? await prisma.quizAttempt.groupBy({
          by: ["userId"],
          where: { userId: { in: userIds }, quiz: { teacherId } },
          _avg: { score: true },
          _count: true,
          _max: { completedAt: true },
        })
      : [];
    const attemptsByUser = new Map(attempts.map((a) => [a.userId, a]));

    const byUser = new Map<
      string,
      {
        student: (typeof enrollments)[number]["user"];
        courses: { id: string; slug: string; title: string; progress: number; completedLessons: number; totalLessons: number; enrolledAt: Date }[];
      }
    >();
    for (const e of enrollments) {
      const entry = byUser.get(e.userId) ?? { student: e.user, courses: [] };
      entry.courses.push({
        id: e.course.id,
        slug: e.course.slug,
        title: e.course.title,
        progress: e.progress,
        completedLessons: e.completedLessonIds.length,
        totalLessons: e.course._count.lessons,
        enrolledAt: e.enrolledAt,
      });
      byUser.set(e.userId, entry);
    }

    const all = [...byUser.values()].map(({ student, courses }) => {
      const a = attemptsByUser.get(student.id);
      return {
        ...student,
        courses,
        averageProgress: Math.round(courses.reduce((s, c) => s + c.progress, 0) / courses.length),
        quizAttempts: a?._count ?? 0,
        averageScore: a?._avg.score != null ? Math.round(a._avg.score) : null,
        lastQuizAt: a?._max.completedAt ?? null,
      };
    });

    const total = all.length;
    const start = (query.page - 1) * query.limit;
    return {
      students: all.slice(start, start + query.limit),
      pagination: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: Math.ceil(total / query.limit),
      },
    };
  },

  async getStudent(teacherId: string, studentId: string) {
    const enrollments = await prisma.enrollment.findMany({
      where: { userId: studentId, course: { teacherId } },
      include: {
        course: {
          select: {
            id: true,
            slug: true,
            title: true,
            lessons: { select: { id: true, title: true, order: true }, orderBy: { order: "asc" } },
          },
        },
      },
      orderBy: { enrolledAt: "asc" },
    });
    if (enrollments.length === 0) {
      throw ApiError.notFound("هذا الطالب غير مشترك في أي من دوراتك");
    }

    const [student, attempts] = await Promise.all([
      prisma.user.findUniqueOrThrow({
        where: { id: studentId },
        select: {
          id: true,
          fullName: true,
          phone: true,
          parentPhone: true,
          email: true,
          grade: true,
          educationLevel: true,
          avatarInitials: true,
          avatarUrl: true,
          createdAt: true,
        },
      }),
      prisma.quizAttempt.findMany({
        where: { userId: studentId, quiz: { teacherId } },
        include: {
          quiz: { select: { id: true, title: true } },
          lesson: { select: { id: true, title: true } },
        },
        orderBy: { completedAt: "desc" },
      }),
    ]);

    // Per-quiz summary: best/last score and number of attempts.
    const quizMap = new Map<
      string,
      { quizId: string; title: string; attempts: number; bestScore: number; lastScore: number; lastAt: Date }
    >();
    for (const a of attempts) {
      const entry = quizMap.get(a.quizId);
      if (!entry) {
        quizMap.set(a.quizId, {
          quizId: a.quizId,
          title: a.quiz.title,
          attempts: 1,
          bestScore: a.score,
          lastScore: a.score,
          lastAt: a.completedAt,
        });
      } else {
        entry.attempts += 1;
        entry.bestScore = Math.max(entry.bestScore, a.score);
      }
    }

    return {
      student,
      courses: enrollments.map((e) => ({
        id: e.course.id,
        slug: e.course.slug,
        title: e.course.title,
        progress: e.progress,
        enrolledAt: e.enrolledAt,
        lessons: e.course.lessons.map((l) => ({
          ...l,
          isCompleted: e.completedLessonIds.includes(l.id),
        })),
      })),
      quizzes: [...quizMap.values()],
      attempts: attempts.map((a) => ({
        id: a.id,
        quizId: a.quizId,
        quizTitle: a.quiz.title,
        lessonId: a.lesson?.id ?? null,
        lessonTitle: a.lesson?.title ?? null,
        score: a.score,
        correctCount: a.correctCount,
        totalQuestions: a.totalQuestions,
        timedOut: a.timedOut,
        completedAt: a.completedAt,
      })),
    };
  },

  /* ------------------------------- Stats ------------------------------- */

  async getStats(teacherId: string) {
    const [courses, lessons, quizzes, enrollments, attempts, profile] = await Promise.all([
      prisma.course.count({ where: { teacherId } }),
      prisma.lesson.count({ where: { course: { teacherId } } }),
      prisma.quiz.count({ where: { teacherId } }),
      prisma.enrollment.findMany({
        where: { course: { teacherId } },
        select: { userId: true, progress: true },
      }),
      prisma.quizAttempt.aggregate({
        where: { quiz: { teacherId } },
        _avg: { score: true },
        _count: true,
      }),
      prisma.teacherProfile.findUniqueOrThrow({
        where: { id: teacherId },
        select: { ratingCache: true, reviewCountCache: true },
      }),
    ]);
    return {
      courses,
      lessons,
      quizzes,
      students: new Set(enrollments.map((e) => e.userId)).size,
      enrollments: enrollments.length,
      averageProgress: enrollments.length
        ? Math.round(enrollments.reduce((s, e) => s + e.progress, 0) / enrollments.length)
        : 0,
      completedEnrollments: enrollments.filter((e) => e.progress >= 100).length,
      quizAttempts: attempts._count,
      averageQuizScore: attempts._avg.score ? Math.round(attempts._avg.score) : 0,
      rating: profile.ratingCache,
      reviewCount: profile.reviewCountCache,
    };
  },
};
