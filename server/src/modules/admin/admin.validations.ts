import { z } from "zod";

const paginationShape = {
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
};

const searchField = z.string().trim().min(1).optional();

/* ---------- Queries ---------- */

export const listUsersQuerySchema = z.object({
  ...paginationShape,
  role: z.enum(["STUDENT", "TEACHER", "ADMIN"]).optional(),
  search: searchField,
});
export type ListUsersQuery = z.infer<typeof listUsersQuerySchema>;

export const listTeachersQuerySchema = z.object({
  ...paginationShape,
  subjectId: z.string().uuid().optional(),
  search: searchField,
});
export type ListTeachersQuery = z.infer<typeof listTeachersQuerySchema>;

export const listPlatformReviewsQuerySchema = z.object({
  ...paginationShape,
});
export type ListPlatformReviewsQuery = z.infer<typeof listPlatformReviewsQuerySchema>;

/* ---------- Teachers ---------- */

/**
 * Admin creates a teacher with just a name and phone. The teacher logs in with
 * the phone number and the password set here (auto-generated if omitted).
 * Everything else (about, education, social links…) is filled in by the teacher.
 */
export const createTeacherSchema = z.object({
  fullName: z.string().trim().min(2, "الاسم مطلوب"),
  phone: z
    .string()
    .trim()
    .transform((v) => v.replace(/\s+/g, ""))
    .pipe(z.string().regex(/^\+?[0-9]{8,15}$/, "رقم الهاتف غير صحيح")),
  password: z.string().min(8, "كلمة المرور 8 أحرف على الأقل").optional(),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email("البريد الإلكتروني غير صحيح")
    .optional()
    .or(z.literal("").transform(() => undefined)),
});
export type CreateTeacherInput = z.infer<typeof createTeacherSchema>;

/* ---------- Subjects ---------- */

export const createSubjectSchema = z.object({
  name: z.string().trim().min(1),
  icon: z.string().trim().min(1),
  description: z.string().trim().min(1),
  imageUrl: z.string().trim().min(1),
  color: z.string().trim().min(1),
});
export type CreateSubjectInput = z.infer<typeof createSubjectSchema>;

export const updateSubjectSchema = createSubjectSchema
  .partial()
  .refine((v) => Object.keys(v).length > 0, { message: "لا توجد بيانات للتحديث" });
export type UpdateSubjectInput = z.infer<typeof updateSubjectSchema>;
/* ---------- Levels ---------- */

export const createLevelSchema = z.object({
  name: z.string().trim().min(2, "اسم المرحلة مطلوب"),
  order: z.coerce.number().int().min(0).optional(),
});
export type CreateLevelInput = z.infer<typeof createLevelSchema>;

export const updateLevelSchema = createLevelSchema
  .partial()
  .refine((v) => Object.keys(v).length > 0, { message: "لا توجد بيانات للتحديث" });
export type UpdateLevelInput = z.infer<typeof updateLevelSchema>;

/* ---------- Overview / courses status ---------- */

export const listCoursesStatusQuerySchema = z.object({
  ...paginationShape,
  search: searchField,
  teacherId: z.string().uuid().optional(),
  status: z.enum(["EMPTY", "IN_PROGRESS", "READY"]).optional(),
});
export type ListCoursesStatusQuery = z.infer<typeof listCoursesStatusQuerySchema>;

export const resetPasswordSchema = z.object({
  password: z.string().min(8, "كلمة المرور 8 أحرف على الأقل").optional(),
});
