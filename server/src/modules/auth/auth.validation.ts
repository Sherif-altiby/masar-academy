import { z } from "zod";

const educationLevels = ["PREPARATORY", "SECONDARY", "BACCALAUREATE"] as const;

const grades = [
  // Preparatory
  "PREP_1",
  "PREP_2",
  "PREP_3",

  // Secondary
  "SEC_1",
  "SEC_2",
  "SEC_3_MATH",
  "SEC_3_SCIENCE",
  "SEC_3_LITERATURE",

  // Baccalaureate
  "BAC_1",
  "BAC_2_ENGINEERING_CS",
  "BAC_2_MEDICINE_LIFE",
  "BAC_2_BUSINESS",
  "BAC_2_ARTS",
] as const;

const validGradesByLevel: Record<(typeof educationLevels)[number], readonly string[]> = {
  PREPARATORY: ["PREP_1", "PREP_2", "PREP_3"],
  SECONDARY: [
    "SEC_1",
    "SEC_2",
    "SEC_3_MATH",
    "SEC_3_SCIENCE",
    "SEC_3_LITERATURE",
  ],
  BACCALAUREATE: [
    "BAC_1",
    "BAC_2_ENGINEERING_CS",
    "BAC_2_MEDICINE_LIFE",
    "BAC_2_BUSINESS",
    "BAC_2_ARTS",
  ],
};

const profileFieldsSchema = z.object({
  fullName: z.string().trim().min(3, "الاسم يجب أن يكون 3 أحرف على الأقل"),
  email: z.string().trim().toLowerCase().email("البريد الإلكتروني غير صحيح"),
  phone: z.string().trim().min(8, "رقم الهاتف غير صحيح"),
  parentPhone: z.string().trim().min(8, "رقم هاتف ولي الأمر غير صحيح"),
  educationLevel: z.enum(educationLevels, {
    message: "المرحلة الدراسية غير صحيحة",
  }),
  grade: z.enum(grades, {
    message: "الصف الدراسي غير صحيح",
  }),
});

function refineEducationGrade(
  data: { educationLevel: (typeof educationLevels)[number]; grade: string },
  ctx: z.RefinementCtx,
) {
  if (!validGradesByLevel[data.educationLevel].includes(data.grade)) {
    ctx.addIssue({
      code: "custom",
      path: ["grade"],
      message: "الصف الدراسي لا يتوافق مع المرحلة الدراسية",
    });
  }
}

export const registerSchema = profileFieldsSchema
  .extend({
    password: z.string().min(8, "كلمة المرور يجب أن تكون 8 أحرف على الأقل"),
  })
  .superRefine(refineEducationGrade);

export type RegisterInput = z.infer<typeof registerSchema>;

export const updateProfileSchema = profileFieldsSchema.superRefine(
  refineEducationGrade,
);

export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;

/**
 * Users log in with their email OR phone number (teachers created by the admin
 * may only have a phone). `email` is kept as the field name for backward compatibility.
 */
export const loginSchema = z
  .object({
    identifier: z.string().trim().min(3).optional(),
    email: z.string().trim().min(3).optional(),
    password: z.string().min(1, "كلمة المرور مطلوبة"),
  })
  .refine((v) => Boolean(v.identifier || v.email), {
    message: "البريد الإلكتروني أو رقم الهاتف مطلوب",
    path: ["identifier"],
  })
  .transform((v) => ({
    identifier: (v.identifier ?? v.email ?? "").trim(),
    password: v.password,
  }));

export type LoginInput = z.infer<typeof loginSchema>;

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, "كلمة المرور الحالية مطلوبة"),
    newPassword: z
      .string()
      .min(8, "كلمة المرور الجديدة يجب أن تكون 8 أحرف على الأقل"),
    confirmPassword: z.string().min(1, "تأكيد كلمة المرور مطلوب"),
  })
  .superRefine((data, ctx) => {
    if (data.newPassword !== data.confirmPassword) {
      ctx.addIssue({
        code: "custom",
        path: ["confirmPassword"],
        message: "كلمتا المرور غير متطابقتين",
      });
    }

    if (data.currentPassword === data.newPassword) {
      ctx.addIssue({
        code: "custom",
        path: ["newPassword"],
        message: "كلمة المرور الجديدة يجب أن تختلف عن الحالية",
      });
    }
  });

export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;
