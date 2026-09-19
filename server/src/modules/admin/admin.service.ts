import crypto from "crypto";
import bcrypt from "bcryptjs";
import { Prisma } from "@prisma/client";

import { prisma } from "../../db";
import { ApiError } from "../../utils/apiError";
import {
  CreateSubjectInput,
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
          _count: { select: { courses: true } },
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
    // The subject must exist before a teacher can be created.
    const subject = await prisma.subject.findUnique({
      where: { id: input.subjectId },
      select: { id: true },
    });
    if (!subject) {
      throw ApiError.notFound("المادة غير موجودة، يجب إضافة المادة أولاً");
    }

    const email = input.email.toLowerCase();
    const existingUser = await prisma.user.findUnique({ where: { email }, select: { id: true } });
    if (existingUser) {
      throw ApiError.conflict("البريد الإلكتروني مستخدم بالفعل");
    }

    let slug: string;
    if (input.slug) {
      const slugTaken = await prisma.teacherProfile.findUnique({
        where: { slug: input.slug },
        select: { id: true },
      });
      if (slugTaken) throw ApiError.conflict("الرابط المختصر (slug) مستخدم بالفعل");
      slug = input.slug;
    } else {
      slug = await generateUniqueSlug(input.fullName);
    }

    const passwordHash = await bcrypt.hash(input.password, 12);

    const user = await prisma.user.create({
      data: {
        fullName: input.fullName,
        email,
        passwordHash,
        phone: input.phone,
        role: "TEACHER",
        avatarInitials: makeInitials(input.fullName),
        avatarUrl: input.avatarUrl,
        teacherProfile: {
          create: {
            slug,
            title: input.title,
            avatarUrl: input.avatarUrl,
            subjectId: input.subjectId,
            yearsExperience: input.yearsExperience,
            about: input.about,
            credentials: input.credentials,
          },
        },
      },
      select: {
        ...userPublicSelect,
        teacherProfile: { include: { subject: { select: { id: true, name: true } } } },
      },
    });

    return { teacher: user };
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
      include: { _count: { select: { courses: true, teachers: true } } },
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
};