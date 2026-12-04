import { Prisma } from "@prisma/client";

import { prisma } from "../../db";
import { ApiError } from "../../utils/apiError";

const teacherListInclude = {
  user: true,
  subject: true,
  ownedSubjects: { select: { id: true, name: true }, orderBy: { createdAt: "asc" } },
} satisfies Prisma.TeacherProfileInclude;

type TeacherWithUserAndSubject = Prisma.TeacherProfileGetPayload<{
  include: typeof teacherListInclude;
}>;

function mapTeacherSummary(teacher: TeacherWithUserAndSubject) {
  const subjects = teacher.ownedSubjects.length
    ? teacher.ownedSubjects
    : teacher.subject
      ? [{ id: teacher.subject.id, name: teacher.subject.name }]
      : [];
  return {
    id: teacher.id,
    name: teacher.user.fullName,
    slug: teacher.slug,
    avatarInitials: teacher.user.avatarInitials,
    avatarUrl: teacher.avatarUrl ?? teacher.user.avatarUrl ?? null,
    title: teacher.title,
    subjectId: subjects[0]?.id ?? null,
    subjectName: subjects.map((s) => s.name).join("، "),
    subjects,
    yearsExperience: teacher.yearsExperience,
    rating: teacher.ratingCache,
    reviewCount: teacher.reviewCountCache,
    studentCount: teacher.studentCountCache,
  };
}

export const teachersService = {
  async list(subjectId?: string) {
    const teachers = await prisma.teacherProfile.findMany({
      where: subjectId
        ? { OR: [{ subjectId }, { ownedSubjects: { some: { id: subjectId } } }] }
        : undefined,
      include: teacherListInclude,
      orderBy: { ratingCache: "desc" },
    });
    return teachers.map(mapTeacherSummary);
  },

  async getBySlug(slug: string) {
    const teacher = await prisma.teacherProfile.findUnique({
      where: { slug },
      include: {
        ...teacherListInclude,
        courses: {
          include: { _count: { select: { lessons: true } }, level: { select: { name: true } } },
          orderBy: { createdAt: "asc" },
        },
        reviews: {
          include: { student: true },
          orderBy: { createdAt: "desc" },
          take: 20,
        },
      },
    });

    if (!teacher) throw ApiError.notFound("المدرّس غير موجود");

    return {
      ...mapTeacherSummary(teacher),
      about: teacher.about,
      credentials: teacher.credentials,
      education: teacher.education,
      socialLinks: (teacher.socialLinks ?? {}) as Record<string, string>,
      courses: teacher.courses.map((course) => ({
        id: course.id,
        slug: course.slug,
        title: course.title,
        description: course.description,
        imageUrl: course.imageUrl,
        level: course.level.name,
        isFree: course.isFree,
        price: course.price,
        discountPercent: course.discountPercent,
        lessonCount: course._count.lessons,
        studentCount: course.studentCountCache,
        rating: course.ratingCache,
      })),
      reviews: teacher.reviews.map((review) => ({
        id: review.id,
        studentName: review.student.fullName,
        rating: review.rating,
        comment: review.comment,
        date: review.createdAt,
      })),
    };
  },
};
