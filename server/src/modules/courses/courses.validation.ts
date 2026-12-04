import { z } from "zod";

const courseFields = {
  title: z.string().trim().min(3, "عنوان الدورة قصير جدًا"),
  description: z.string().trim().max(5000).default(""),
  imageUrl: z.string().trim().min(1, "صورة الدورة مطلوبة"),
  subjectId: z.string().uuid("المادة الدراسية غير صحيحة"),
  levelId: z.string().trim().min(1, "المرحلة الدراسية مطلوبة"),
  isFree: z.coerce.boolean().default(false),
  price: z.coerce.number().int().min(0).default(0),
  discountPercent: z.coerce.number().int().min(0).max(100).default(0),
};

export const createCourseSchema = z
  .object(courseFields)
  .refine((v) => v.isFree || v.price > 0, {
    message: "أدخل سعر الدورة المدفوعة",
    path: ["price"],
  });
export type CreateCourseInput = z.infer<typeof createCourseSchema>;

export const updateCourseSchema = z
  .object({
    title: courseFields.title.optional(),
    description: z.string().trim().max(5000).optional(),
    imageUrl: courseFields.imageUrl.optional(),
    subjectId: courseFields.subjectId.optional(),
    levelId: courseFields.levelId.optional(),
    isFree: z.coerce.boolean().optional(),
    price: z.coerce.number().int().min(0).optional(),
    discountPercent: z.coerce.number().int().min(0).max(100).optional(),
  })
  .refine((v) => Object.keys(v).length > 0, { message: "لا توجد بيانات للتحديث" });
export type UpdateCourseInput = z.infer<typeof updateCourseSchema>;
