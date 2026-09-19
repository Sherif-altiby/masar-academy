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

export const createTeacherSchema = z.object({
  // account
  fullName: z.string().trim().min(2),
  email: z.string().trim().email(),
  password: z.string().min(8),
  phone: z.string().trim().min(6),
  // profile
  subjectId: z.string().uuid(),
  title: z.string().trim().min(2),
  avatarUrl: z.string().trim().min(1),
  yearsExperience: z.number().int().min(0).default(0),
  about: z.string().trim().min(1),
  credentials: z.array(z.string().trim().min(1)).default([]),
  slug: z
    .string()
    .trim()
    .min(2)
    .regex(/^[\p{L}\p{N}]+(?:-[\p{L}\p{N}]+)*$/u, "slug غير صالح")
    .optional(),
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