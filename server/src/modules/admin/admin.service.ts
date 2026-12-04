import crypto from "crypto";
import bcrypt from "bcryptjs";
import { Prisma } from "@prisma/client";

import { prisma } from "../../db";
import { ApiError } from "../../utils/apiError";
import { generatePassword } from "../../utils/password";
import {
  CreateSubjectInput,
  ListCoursesStatusQuery,
  CreateTeacherInput,
  ListPlatformReviewsQuery,
  ListTeachersQuery,
  ListUsersQuery,
  UpdateSubjectInput,
} from "./admin.validations";

/** Never expose passwordHash. */
const userPublicSelect: Prisma.UserSelect = {
  id: true,
  fullName: true,
  email: true,
  phone: true,
  parentPhone: true,
  educationLevel: true,
  grade: true,
  role: true,
  avatarInitials: true,
  avatarUrl: true,
  isBlocked: true,
  createdAt: true,
};

const pagination = (page: number, limit: number, total: number) => ({
  page,
  limit,
  total,
  totalPages: Math.ceil(total / limit),
});

const makeInitials = (fullName: string) =>
  fullName
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => Array.from(word)[0])
    .join("");

const slugify = (text: string) =>
  text
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, "-")
    .replace(/^-+|-+$/g, "") || "teacher";

async function generateUniqueSlug(fullName: string) {
  const base = slugify(fullName);
  let slug = base;
  while (await prisma.teacherProfile.findUnique({ where: { slug }, select: { id: true } })) {
    slug = `${base}-${crypto.randomBytes(3).toString("hex")}`;
  }
  return slug;
}

export const adminService = {
  /* ------------------------------ Users ------------------------------ */

  async getAllUsers({ page, limit, role, search }: ListUsersQuery) {
    const where: Prisma.UserWhereInput = {
      ...(role && { role }),
      ...(search && {
        OR: [
          { fullName: { contains: search, mode: "insensitive" } },
          { email: { contains: search, mode: "insensitive" } },
          { phone: { contains: search } },
        ],
      }),
    };

    const [users, total] = await prisma.$transaction([
      prisma.user.findMany({
        where,
        select: userPublicSelect,
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.user.count({ where }),
    ]);

    return { users, pagination: pagination(page, limit, total) };
  },

  /* ----------------------------- Teachers ---------------------------- */

  async getAllTeachers({ page, limit, subjectId, search }: ListTeachersQuery) {
    const where: Prisma.TeacherProfileWhereInput = {
      ...(subjectId && { subjectId }),
      ...(search && {
        OR: [
          { title: { contains: search, mode: "insensitive" } },
          { user: { fullName: { contains: search, mode: "insensitive" } } },
          { user: { email: { contains: search, mode: "insensitive" } } },
          { user: { phone: { contains: search } } },
        ],
      }),
    };

    const [teachers, total] = await prisma.$transaction([
      prisma.teacherProfile.findMany({
        where,
        include: {
          user: {
            select: { id: true, fullName: true, email: true, phone: true, isBlocked: true },
          },
          subject: { select: { id: true, name: true } },
          ownedSubjects: { select: { id: true, name: true } },
          _count: { select: { courses: true, ownedSubjects: true, quizzes: true } },
        },
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.teacherProfile.count({ where }),
    ]);

    return { teachers, pagination: pagination(page, limit, total) };
  },

  async createTeacher(input: CreateTeacherInput) {
    const phoneTaken = await prisma.user.findFirst({
      where: { phone: input.phone },
      select: { id: true },
    });
    if (phoneTaken) throw ApiError.conflict("رقم الهاتف مستخدم بالفعل");

    if (input.email) {
      const emailTaken = await prisma.user.findUnique({
        where: { email: input.email },
        select: { id: true },
      });
      if (emailTaken) throw ApiError.conflict("البريد الإلكتروني مستخدم بالفعل");
    }

    const plainPassword = input.password ?? generatePassword();
    const passwordHash = await bcrypt.hash(plainPassword, 12);
    const slug = await generateUniqueSlug(input.fullName);

    const user = await prisma.user.create({
      data: {
        fullName: input.fullName,
        email: input.email ?? null,
        passwordHash,
        phone: input.phone,
        role: "TEACHER",
        avatarInitials: makeInitials(input.fullName),
        teacherProfile: { create: { slug } },
      },
      select: { ...userPublicSelect, teacherProfile: true },
    });

    // The plain password is returned once so the admin can hand it to the teacher.
    return {
      teacher: user,
      credentials: { login: input.phone, password: plainPassword },
    };
  },

  async resetTeacherPassword(teacherId: string, password?: string) {
    const teacher = await prisma.teacherProfile.findUnique({
      where: { id: teacherId },
      select: { userId: true, user: { select: { phone: true } } },
    });
    if (!teacher) throw ApiError.notFound("المدرس غير موجود");
    const plainPassword = password ?? generatePassword();
    await prisma.$transaction([
      prisma.user.update({
        where: { id: teacher.userId },
        data: { passwordHash: await bcrypt.hash(plainPassword, 12) },
      }),
      prisma.refreshToken.updateMany({
        where: { userId: teacher.userId, revokedAt: null },
        data: { revokedAt: new Date() },
      }),
    ]);
    return { credentials: { login: teacher.user.phone, password: plainPassword } };
  },

  async setTeacherBlocked(teacherId: string, blocked: boolean) {
    const teacher = await prisma.teacherProfile.findUnique({
      where: { id: teacherId },
      select: { userId: true },
    });
    if (!teacher) throw ApiError.notFound("المدرس غير موجود");

    await prisma.$transaction(async (tx) => {
      await tx.user.update({ where: { id: teacher.userId }, data: { isBlocked: blocked } });
      if (blocked) {
        // Kill every active session so the teacher can't keep refreshing tokens.
        await tx.refreshToken.updateMany({
          where: { userId: teacher.userId, revokedAt: null },
          data: { revokedAt: new Date() },
        });
      }
    });

    return { teacherId, isBlocked: blocked };
  },

  async deleteTeacher(teacherId: string) {
    const teacher = await prisma.teacherProfile.findUnique({
      where: { id: teacherId },
      select: { userId: true, _count: { select: { courses: true } } },
    });
    if (!teacher) throw ApiError.notFound("المدرس غير موجود");

    if (teacher._count.courses > 0) {
      throw ApiError.conflict("لا يمكن حذف مدرس لديه دورات، احذف دوراته أولاً أو قم بحظره");
    }

    // Deleting the user cascades to the profile, reviews and refresh tokens.
    await prisma.user.delete({ where: { id: teacher.userId } });
    return { deleted: true, teacherId };
  },

  /* ----------------------------- Subjects ---------------------------- */

  async getAllSubjects() {
    const subjects = await prisma.subject.findMany({
      orderBy: { name: "asc" },
      include: {
        _count: { select: { courses: true, teachers: true } },
        owner: { select: { id: true, slug: true, user: { select: { fullName: true } } } },
      },
    });
    return { subjects };
  },

  async createSubject(input: CreateSubjectInput) {
    const subject = await prisma.subject.create({ data: input });
    return { subject };
  },

  async updateSubject(subjectId: string, input: UpdateSubjectInput) {
    const existing = await prisma.subject.findUnique({
      where: { id: subjectId },
      select: { id: true },
    });
    if (!existing) throw ApiError.notFound("المادة غير موجودة");

    const subject = await prisma.subject.update({ where: { id: subjectId }, data: input });
    return { subject };
  },

  async deleteSubject(subjectId: string) {
    const subject = await prisma.subject.findUnique({
      where: { id: subjectId },
      select: { id: true, _count: { select: { courses: true, teachers: true } } },
    });
    if (!subject) throw ApiError.notFound("المادة غير موجودة");

    // Course.subject and TeacherProfile.subject have no cascade, so block instead of hitting an FK error.
    if (subject._count.courses > 0 || subject._count.teachers > 0) {
      throw ApiError.conflict("لا يمكن حذف مادة مرتبطة بدورات أو مدرسين");
    }

    await prisma.subject.delete({ where: { id: subjectId } });
    return { deleted: true, subjectId };
  },

  /* ------------------------- Platform ratings ------------------------ */

  async getPlatformReviews({ page, limit }: ListPlatformReviewsQuery) {
    const [reviews, total, aggregate] = await Promise.all([
      prisma.platformReview.findMany({
        include: {
          student: { select: { id: true, fullName: true, avatarUrl: true, avatarInitials: true } },
        },
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.platformReview.count(),
      prisma.platformReview.aggregate({ _avg: { rating: true } }),
    ]);

    return {
      reviews,
      stats: {
        count: total,
        averageRating: aggregate._avg.rating ? Number(aggregate._avg.rating.toFixed(2)) : 0,
      },
      pagination: pagination(page, limit, total),
    };
  },

  /* ----------------------------- Overview ---------------------------- */

  async getOverview() {
    const [
      students,
      teachers,
      admins,
      blockedUsers,
      subjects,
      levels,
      courses,
      freeCourses,
      lessons,
      lessonsWithVideo,
      videosPending,
      videosFailed,
      quizzes,
      notes,
      enrollments,
      attemptsAgg,
      platformRating,
      newStudents30d,
      newEnrollments30d,
      topTeachers,
    ] = await Promise.all([
      prisma.user.count({ where: { role: "STUDENT" } }),
      prisma.user.count({ where: { role: "TEACHER" } }),
      prisma.user.count({ where: { role: "ADMIN" } }),
      prisma.user.count({ where: { isBlocked: true } }),
      prisma.subject.count(),
      prisma.level.count(),
      prisma.course.count(),
      prisma.course.count({ where: { isFree: true } }),
      prisma.lesson.count(),
      prisma.lesson.count({ where: { videoStatus: "READY" } }),
      prisma.lesson.count({ where: { videoStatus: "PENDING" } }),
      prisma.lesson.count({ where: { videoStatus: "ERROR" } }),
      prisma.quiz.count(),
      prisma.lessonNote.count(),
      prisma.enrollment.count(),
      prisma.quizAttempt.aggregate({ _count: true, _avg: { score: true } }),
      prisma.platformReview.aggregate({ _avg: { rating: true }, _count: true }),
      prisma.user.count({
        where: { role: "STUDENT", createdAt: { gte: new Date(Date.now() - 30 * 864e5) } },
      }),
      prisma.enrollment.count({
        where: { enrolledAt: { gte: new Date(Date.now() - 30 * 864e5) } },
      }),
      prisma.teacherProfile.findMany({
        take: 5,
        orderBy: { studentCountCache: "desc" },
        select: {
          id: true,
          slug: true,
          studentCountCache: true,
          ratingCache: true,
          user: { select: { fullName: true, isBlocked: true } },
          _count: { select: { courses: true, quizzes: true } },
        },
      }),
    ]);

    return {
      users: { students, teachers, admins, blocked: blockedUsers, newStudents30d },
      content: {
        subjects,
        levels,
        courses,
        freeCourses,
        paidCourses: courses - freeCourses,
        lessons,
        lessonsWithVideo,
        lessonsWithoutVideo: lessons - lessonsWithVideo - videosPending - videosFailed,
        videosPending,
        videosFailed,
        quizzes,
        notes,
      },
      learning: {
        enrollments,
        newEnrollments30d,
        quizAttempts: attemptsAgg._count,
        averageQuizScore: attemptsAgg._avg.score ? Math.round(attemptsAgg._avg.score) : 0,
      },
      platformRating: {
        count: platformRating._count,
        average: platformRating._avg.rating ? Number(platformRating._avg.rating.toFixed(2)) : 0,
      },
      topTeachers: topTeachers.map((t) => ({
        id: t.id,
        slug: t.slug,
        name: t.user.fullName,
        isBlocked: t.user.isBlocked,
        students: t.studentCountCache,
        rating: t.ratingCache,
        courses: t._count.courses,
        quizzes: t._count.quizzes,
      })),
    };
  },

  /**
   * Status of every course on the platform:
   *  - EMPTY: no lessons yet
   *  - IN_PROGRESS: some lessons have no ready video yet
   *  - READY: every lesson has a playable video
   */
  async getCoursesStatus({ page, limit, search, teacherId, status }: ListCoursesStatusQuery) {
    const where: Prisma.CourseWhereInput = {
      ...(teacherId && { teacherId }),
      ...(search && {
        OR: [
          { title: { contains: search, mode: "insensitive" } },
          { teacher: { user: { fullName: { contains: search, mode: "insensitive" } } } },
        ],
      }),
      ...(status === "EMPTY" && { lessons: { none: {} } }),
      ...(status === "IN_PROGRESS" && {
        lessons: { some: { videoStatus: { not: "READY" } } },
      }),
      ...(status === "READY" && {
        lessons: { some: {}, every: { videoStatus: "READY" } },
      }),
    };

    const [courses, total] = await prisma.$transaction([
      prisma.course.findMany({
        where,
        include: {
          teacher: { select: { id: true, slug: true, user: { select: { fullName: true } } } },
          subject: { select: { id: true, name: true } },
          level: { select: { id: true, name: true } },
          lessons: { select: { videoStatus: true, _count: { select: { notes: true, quizzes: true } } } },
          enrollments: { select: { progress: true } },
          _count: { select: { quizzes: true } },
        },
        orderBy: { updatedAt: "desc" },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.course.count({ where }),
    ]);

    return {
      courses: courses.map((c) => {
        const lessonCount = c.lessons.length;
        const readyVideos = c.lessons.filter((l) => l.videoStatus === "READY").length;
        const pendingVideos = c.lessons.filter((l) => l.videoStatus === "PENDING").length;
        const failedVideos = c.lessons.filter((l) => l.videoStatus === "ERROR").length;
        const students = c.enrollments.length;
        const avgProgress = students
          ? Math.round(c.enrollments.reduce((sum, e) => sum + e.progress, 0) / students)
          : 0;
        const completedStudents = c.enrollments.filter((e) => e.progress >= 100).length;
        const courseStatus =
          lessonCount === 0 ? "EMPTY" : readyVideos === lessonCount ? "READY" : "IN_PROGRESS";
        return {
          id: c.id,
          slug: c.slug,
          title: c.title,
          imageUrl: c.imageUrl,
          teacher: { id: c.teacher.id, slug: c.teacher.slug, name: c.teacher.user.fullName },
          subject: c.subject,
          level: c.level,
          isFree: c.isFree,
          price: c.price,
          discountPercent: c.discountPercent,
          status: courseStatus,
          lessons: lessonCount,
          readyVideos,
          pendingVideos,
          failedVideos,
          notes: c.lessons.reduce((sum, l) => sum + l._count.notes, 0),
          quizzes: c._count.quizzes + c.lessons.reduce((sum, l) => sum + l._count.quizzes, 0),
          students,
          completedStudents,
          averageProgress: avgProgress,
          createdAt: c.createdAt,
          updatedAt: c.updatedAt,
        };
      }),
      pagination: pagination(page, limit, total),
    };
  },
};
