import { Prisma } from "@prisma/client";

/** Price after discount, rounded to the nearest whole unit. */
export function finalPrice(price: number, isFree: boolean, discountPercent: number) {
  if (isFree) return 0;
  const pct = Math.min(Math.max(discountPercent, 0), 100);
  return Math.round(price * (1 - pct / 100));
}

export const courseSummaryInclude = {
  _count: { select: { lessons: true, quizzes: true, enrollments: true } },
  level: { select: { id: true, name: true, order: true } },
  subject: { select: { id: true, name: true } },
  teacher: { select: { id: true, slug: true, user: { select: { fullName: true } } } },
} satisfies Prisma.CourseInclude;

export type CourseWithSummary = Prisma.CourseGetPayload<{ include: typeof courseSummaryInclude }>;

export function mapCourseSummary(course: CourseWithSummary) {
  return {
    id: course.id,
    slug: course.slug,
    title: course.title,
    description: course.description,
    imageUrl: course.imageUrl,
    subjectId: course.subjectId,
    subjectName: course.subject.name,
    teacherId: course.teacherId,
    teacherName: course.teacher.user.fullName,
    teacherSlug: course.teacher.slug,
    levelId: course.levelId,
    level: course.level.name,
    price: course.price,
    isFree: course.isFree,
    discountPercent: course.discountPercent,
    finalPrice: finalPrice(course.price, course.isFree, course.discountPercent),
    rating: course.ratingCache,
    studentCount: course.studentCountCache,
    lessonCount: course._count.lessons,
    quizCount: course._count.quizzes,
    createdAt: course.createdAt,
    updatedAt: course.updatedAt,
  };
}
