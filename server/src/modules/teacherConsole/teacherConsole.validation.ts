import { z } from "zod";

const codeLanguages = [
  "PYTHON",
  "JAVASCRIPT",
  "TYPESCRIPT",
  "JAVA",
  "C",
  "CPP",
  "CSHARP",
  "PHP",
  "HTML",
  "CSS",
  "SQL",
  "OTHER",
] as const;
const contentTypes = ["AR", "EN", "CODE"] as const;

const urlOrEmpty = z
  .string()
  .trim()
  .max(500)
  .refine((v) => v === "" || /^https?:\/\/\S+$/i.test(v), "رابط غير صحيح")
  .optional();

/* ------------------------------ Profile ------------------------------ */

export const socialLinksSchema = z
  .object({
    facebook: urlOrEmpty,
    youtube: urlOrEmpty,
    instagram: urlOrEmpty,
    x: urlOrEmpty,
    tiktok: urlOrEmpty,
    linkedin: urlOrEmpty,
    telegram: urlOrEmpty,
    whatsapp: z.string().trim().max(500).optional(),
    website: urlOrEmpty,
  })
  .strict();
export type SocialLinks = z.infer<typeof socialLinksSchema>;

export const updateTeacherProfileSchema = z
  .object({
    fullName: z.string().trim().min(2, "الاسم مطلوب").optional(),
    phone: z
      .string()
      .trim()
      .transform((v) => v.replace(/\s+/g, ""))
      .pipe(z.string().regex(/^\+?[0-9]{8,15}$/, "رقم الهاتف غير صحيح"))
      .optional(),
    email: z
      .string()
      .trim()
      .toLowerCase()
      .email("البريد الإلكتروني غير صحيح")
      .optional()
      .or(z.literal("").transform(() => null)),
    title: z.string().trim().max(150).optional(),
    about: z.string().trim().max(5000).optional(),
    education: z.string().trim().max(5000).optional(),
    credentials: z.array(z.string().trim().min(1).max(200)).max(30).optional(),
    yearsExperience: z.coerce.number().int().min(0).max(80).optional(),
    avatarUrl: z.string().trim().max(1000).nullable().optional(),
    socialLinks: socialLinksSchema.optional(),
  })
  .refine((v) => Object.keys(v).length > 0, { message: "لا توجد بيانات للتحديث" });
export type UpdateTeacherProfileInput = z.infer<typeof updateTeacherProfileSchema>;

/* ------------------------------ Subjects ----------------------------- */

export const createTeacherSubjectSchema = z.object({
  name: z.string().trim().min(2, "عنوان المادة مطلوب").max(120),
  imageUrl: z.string().trim().min(1, "صورة المادة مطلوبة"),
  description: z.string().trim().max(2000).optional(),
  icon: z.string().trim().max(10).optional(),
  color: z.string().trim().max(20).optional(),
});
export type CreateTeacherSubjectInput = z.infer<typeof createTeacherSubjectSchema>;

export const updateTeacherSubjectSchema = createTeacherSubjectSchema
  .partial()
  .refine((v) => Object.keys(v).length > 0, { message: "لا توجد بيانات للتحديث" });
export type UpdateTeacherSubjectInput = z.infer<typeof updateTeacherSubjectSchema>;

/* ------------------------------ Lessons ------------------------------ */

export const createLessonSchema = z.object({
  title: z.string().trim().min(2, "عنوان الدرس قصير جدًا"),
  description: z.string().trim().max(5000).default(""),
  imageUrl: z.string().trim().max(1000).optional(),
  /** Optional YouTube URL. Cloudflare videos are uploaded after the lesson is created. */
  videoUrl: z.string().trim().optional(),
  duration: z.string().trim().max(20).optional(),
  order: z.coerce.number().int().min(1).optional(),
});
export type CreateLessonInput = z.infer<typeof createLessonSchema>;

export const updateLessonSchema = z
  .object({
    title: z.string().trim().min(2).optional(),
    description: z.string().trim().max(5000).optional(),
    imageUrl: z.string().trim().max(1000).nullable().optional(),
    duration: z.string().trim().max(20).optional(),
    order: z.coerce.number().int().min(1).optional(),
  })
  .refine((v) => Object.keys(v).length > 0, { message: "لا توجد بيانات للتحديث" });
export type UpdateLessonInput = z.infer<typeof updateLessonSchema>;

export const youtubeVideoSchema = z.object({
  videoUrl: z.string().trim().min(1, "رابط الفيديو مطلوب"),
});

/* ------------------------------- Notes ------------------------------- */

export const updateNoteSchema = z
  .object({
    title: z.string().trim().min(1).max(200).optional(),
    content: z.string().trim().max(20000).optional(),
  })
  .refine((v) => Object.keys(v).length > 0, { message: "لا توجد بيانات للتحديث" });

/* ------------------------------ Quizzes ------------------------------ */

const optionSchema = z
  .object({
    text: z.string().optional(),
    imageUrl: z.string().trim().optional().nullable(),
    contentType: z.enum(contentTypes).default("AR"),
    codeLanguage: z.enum(codeLanguages).optional().nullable(),
  })
  .refine((o) => (o.text && o.text.trim().length > 0) || (o.imageUrl && o.imageUrl.length > 0), {
    message: "كل اختيار يجب أن يحتوي على نص أو صورة على الأقل",
  });

const questionSchema = z
  .object({
    question: z.string().min(1, "نص السؤال مطلوب"),
    imageUrl: z.string().trim().optional().nullable(),
    contentType: z.enum(contentTypes).default("AR"),
    codeLanguage: z.enum(codeLanguages).optional().nullable(),
    options: z.array(optionSchema).min(2, "أضف اختيارين على الأقل").max(10),
    correctIndex: z.number().int().min(0),
  })
  .refine((q) => q.correctIndex < q.options.length, {
    message: "الإجابة الصحيحة غير صالحة",
    path: ["correctIndex"],
  });

const quizBody = {
  title: z.string().trim().min(2, "عنوان الاختبار مطلوب").max(200),
  description: z.string().trim().max(2000).optional(),
  durationMinutes: z.coerce.number().int().min(1).max(300),
  questions: z.array(questionSchema).min(1, "أضف سؤالًا واحدًا على الأقل").max(200),
  lessonIds: z.array(z.string().uuid()).max(500).optional(),
  courseIds: z.array(z.string().uuid()).max(500).optional(),
};

export const saveQuizSchema = z.object(quizBody);
export type SaveQuizInput = z.infer<typeof saveQuizSchema>;

export const quizAttachmentsSchema = z.object({
  lessonIds: z.array(z.string().uuid()).max(500).default([]),
  courseIds: z.array(z.string().uuid()).max(500).default([]),
});
export type QuizAttachmentsInput = z.infer<typeof quizAttachmentsSchema>;

/** Legacy: save the quiz of a single lesson (title optional). */
export const upsertLessonQuizSchema = z.object({
  title: quizBody.title.optional(),
  description: quizBody.description,
  durationMinutes: quizBody.durationMinutes,
  questions: quizBody.questions,
});
export type UpsertLessonQuizInput = z.infer<typeof upsertLessonQuizSchema>;

/* ------------------------------ Students ----------------------------- */

export const listStudentsQuerySchema = z.object({
  courseId: z.string().uuid().optional(),
  search: z.string().trim().min(1).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});
export type ListStudentsQuery = z.infer<typeof listStudentsQuerySchema>;
