-- =====================================================================
-- Levels table, teacher-owned subjects, course discount, Cloudflare video,
-- lesson notes, standalone quizzes (attachable to many lessons/courses),
-- teacher social links/education, optional email (phone login).
-- Existing data is preserved and migrated.
-- =====================================================================

-- ---------- Admin role & blocking (were added to the schema without a migration) ----------
ALTER TYPE "Role" ADD VALUE IF NOT EXISTS 'ADMIN';
ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "is_blocked" BOOLEAN NOT NULL DEFAULT false;

-- ---------- Enums ----------
CREATE TYPE "VideoProvider" AS ENUM ('YOUTUBE', 'CLOUDFLARE');
CREATE TYPE "VideoStatus" AS ENUM ('NONE', 'PENDING', 'READY', 'ERROR');

ALTER TYPE "CodeLanguage" ADD VALUE IF NOT EXISTS 'TYPESCRIPT';
ALTER TYPE "CodeLanguage" ADD VALUE IF NOT EXISTS 'JAVA';
ALTER TYPE "CodeLanguage" ADD VALUE IF NOT EXISTS 'C';
ALTER TYPE "CodeLanguage" ADD VALUE IF NOT EXISTS 'CPP';
ALTER TYPE "CodeLanguage" ADD VALUE IF NOT EXISTS 'CSHARP';
ALTER TYPE "CodeLanguage" ADD VALUE IF NOT EXISTS 'PHP';
ALTER TYPE "CodeLanguage" ADD VALUE IF NOT EXISTS 'HTML';
ALTER TYPE "CodeLanguage" ADD VALUE IF NOT EXISTS 'CSS';
ALTER TYPE "CodeLanguage" ADD VALUE IF NOT EXISTS 'SQL';
ALTER TYPE "CodeLanguage" ADD VALUE IF NOT EXISTS 'OTHER';

-- ---------- Levels ----------
CREATE TABLE "levels" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "order" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "levels_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "levels_name_key" ON "levels"("name");

-- Seed levels from the old enum values so existing courses keep their level.
INSERT INTO "levels" ("id", "name", "order") VALUES
  ('PRIMARY_5', 'الصف الخامس الابتدائي', 1),
  ('PRIMARY_6', 'الصف السادس الابتدائي', 2),
  ('PREP_1',    'الصف الأول الإعدادي',   3),
  ('PREP_2',    'الصف الثاني الإعدادي',  4),
  ('PREP_3',    'الصف الثالث الإعدادي',  5),
  ('SEC_1',     'الصف الأول الثانوي',    6),
  ('SEC_2',     'الصف الثاني الثانوي',   7),
  ('SEC_3',     'الصف الثالث الثانوي',   8);

ALTER TABLE "courses"
  ADD COLUMN "level_id" TEXT,
  ADD COLUMN "discount_percent" INTEGER NOT NULL DEFAULT 0,
  ALTER COLUMN "description" SET DEFAULT '';
UPDATE "courses" SET "level_id" = "level"::text;
ALTER TABLE "courses" ALTER COLUMN "level_id" SET NOT NULL;
ALTER TABLE "courses" DROP COLUMN "level";
DROP TYPE "Level";
CREATE INDEX "courses_level_id_idx" ON "courses"("level_id");
ALTER TABLE "courses" ADD CONSTRAINT "courses_level_id_fkey" FOREIGN KEY ("level_id") REFERENCES "levels"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- ---------- Users: email optional (teachers can log in by phone) ----------
ALTER TABLE "users" ALTER COLUMN "email" DROP NOT NULL;

-- ---------- Teacher profiles ----------
ALTER TABLE "teacher_profiles" DROP CONSTRAINT "teacher_profiles_subject_id_fkey";
ALTER TABLE "teacher_profiles"
  ADD COLUMN "education" TEXT NOT NULL DEFAULT '',
  ADD COLUMN "social_links" JSONB NOT NULL DEFAULT '{}',
  ALTER COLUMN "title" SET DEFAULT '',
  ALTER COLUMN "avatar_url" DROP NOT NULL,
  ALTER COLUMN "subject_id" DROP NOT NULL,
  ALTER COLUMN "about" SET DEFAULT '',
  ALTER COLUMN "credentials" SET DEFAULT ARRAY[]::TEXT[];
ALTER TABLE "teacher_profiles" ADD CONSTRAINT "teacher_profiles_subject_id_fkey" FOREIGN KEY ("subject_id") REFERENCES "subjects"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- ---------- Subjects: owned by teachers ----------
ALTER TABLE "subjects"
  ADD COLUMN "teacher_id" TEXT,
  ADD COLUMN "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  ADD COLUMN "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  ALTER COLUMN "icon" SET DEFAULT '📘',
  ALTER COLUMN "description" SET DEFAULT '',
  ALTER COLUMN "color" SET DEFAULT '#2563eb';
CREATE INDEX "subjects_teacher_id_idx" ON "subjects"("teacher_id");
ALTER TABLE "subjects" ADD CONSTRAINT "subjects_teacher_id_fkey" FOREIGN KEY ("teacher_id") REFERENCES "teacher_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- ---------- Lessons: Cloudflare video + optional fields ----------
ALTER TABLE "lessons"
  ADD COLUMN "video_provider" "VideoProvider" NOT NULL DEFAULT 'YOUTUBE',
  ADD COLUMN "video_status" "VideoStatus" NOT NULL DEFAULT 'NONE',
  ALTER COLUMN "duration" SET DEFAULT '—',
  ALTER COLUMN "description" SET DEFAULT '',
  ALTER COLUMN "video_id" DROP NOT NULL,
  ALTER COLUMN "thumbnail_url" DROP NOT NULL;
UPDATE "lessons" SET "video_status" = 'READY' WHERE "video_id" IS NOT NULL AND "video_id" <> '';

-- ---------- Lesson notes ----------
CREATE TABLE "lesson_notes" (
    "id" TEXT NOT NULL,
    "lesson_id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "content" TEXT NOT NULL DEFAULT '',
    "file_url" TEXT,
    "file_name" TEXT,
    "file_type" TEXT,
    "file_size" INTEGER,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "lesson_notes_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "lesson_notes_lesson_id_idx" ON "lesson_notes"("lesson_id");
ALTER TABLE "lesson_notes" ADD CONSTRAINT "lesson_notes_lesson_id_fkey" FOREIGN KEY ("lesson_id") REFERENCES "lessons"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- ---------- Standalone quizzes ----------
CREATE TABLE "quizzes" (
    "id" TEXT NOT NULL,
    "teacher_id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL DEFAULT '',
    "duration_seconds" INTEGER NOT NULL DEFAULT 600,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "quizzes_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "quizzes_teacher_id_idx" ON "quizzes"("teacher_id");
ALTER TABLE "quizzes" ADD CONSTRAINT "quizzes_teacher_id_fkey" FOREIGN KEY ("teacher_id") REFERENCES "teacher_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "_QuizLessons" (
    "A" TEXT NOT NULL,
    "B" TEXT NOT NULL,
    CONSTRAINT "_QuizLessons_AB_pkey" PRIMARY KEY ("A","B")
);
CREATE INDEX "_QuizLessons_B_index" ON "_QuizLessons"("B");
ALTER TABLE "_QuizLessons" ADD CONSTRAINT "_QuizLessons_A_fkey" FOREIGN KEY ("A") REFERENCES "lessons"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "_QuizLessons" ADD CONSTRAINT "_QuizLessons_B_fkey" FOREIGN KEY ("B") REFERENCES "quizzes"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "_QuizCourses" (
    "A" TEXT NOT NULL,
    "B" TEXT NOT NULL,
    CONSTRAINT "_QuizCourses_AB_pkey" PRIMARY KEY ("A","B")
);
CREATE INDEX "_QuizCourses_B_index" ON "_QuizCourses"("B");
ALTER TABLE "_QuizCourses" ADD CONSTRAINT "_QuizCourses_A_fkey" FOREIGN KEY ("A") REFERENCES "courses"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "_QuizCourses" ADD CONSTRAINT "_QuizCourses_B_fkey" FOREIGN KEY ("B") REFERENCES "quizzes"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Migrate every existing lesson quiz into a standalone quiz.
-- The new quiz reuses the lesson id as its id, which keeps the data mapping trivial.
INSERT INTO "quizzes" ("id", "teacher_id", "title", "duration_seconds")
SELECT l."id", c."teacher_id", 'اختبار: ' || l."title",
       COALESCE(l."quiz_duration_seconds", 600)
FROM "lessons" l
JOIN "courses" c ON c."id" = l."course_id"
WHERE EXISTS (SELECT 1 FROM "quiz_questions" q WHERE q."lesson_id" = l."id");

INSERT INTO "_QuizLessons" ("A", "B")
SELECT "id", "id" FROM "quizzes";

-- Questions now belong to a quiz.
ALTER TABLE "quiz_questions" DROP CONSTRAINT "quiz_questions_lesson_id_fkey";
DROP INDEX "quiz_questions_lesson_id_idx";
ALTER TABLE "quiz_questions" ADD COLUMN "quiz_id" TEXT;
UPDATE "quiz_questions" SET "quiz_id" = "lesson_id";
ALTER TABLE "quiz_questions" ALTER COLUMN "quiz_id" SET NOT NULL;
ALTER TABLE "quiz_questions" DROP COLUMN "lesson_id";
CREATE INDEX "quiz_questions_quiz_id_idx" ON "quiz_questions"("quiz_id");
ALTER TABLE "quiz_questions" ADD CONSTRAINT "quiz_questions_quiz_id_fkey" FOREIGN KEY ("quiz_id") REFERENCES "quizzes"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Options can also contain code.
ALTER TABLE "quiz_options"
  ADD COLUMN "content_type" "ContentType" NOT NULL DEFAULT 'AR',
  ADD COLUMN "code_language" "CodeLanguage";

-- Attempts reference the quiz (and optionally the lesson they were taken from).
ALTER TABLE "quiz_attempts" DROP CONSTRAINT "quiz_attempts_lesson_id_fkey";
DELETE FROM "quiz_attempts" a WHERE NOT EXISTS (SELECT 1 FROM "quizzes" z WHERE z."id" = a."lesson_id");
ALTER TABLE "quiz_attempts" ADD COLUMN "quiz_id" TEXT;
UPDATE "quiz_attempts" SET "quiz_id" = "lesson_id";
ALTER TABLE "quiz_attempts" ALTER COLUMN "quiz_id" SET NOT NULL;
ALTER TABLE "quiz_attempts" ALTER COLUMN "lesson_id" DROP NOT NULL;
CREATE INDEX "quiz_attempts_quiz_id_idx" ON "quiz_attempts"("quiz_id");
CREATE INDEX "quiz_attempts_user_id_idx" ON "quiz_attempts"("user_id");
ALTER TABLE "quiz_attempts" ADD CONSTRAINT "quiz_attempts_quiz_id_fkey" FOREIGN KEY ("quiz_id") REFERENCES "quizzes"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "quiz_attempts" ADD CONSTRAINT "quiz_attempts_lesson_id_fkey" FOREIGN KEY ("lesson_id") REFERENCES "lessons"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- Old per-lesson quiz columns.
ALTER TABLE "lessons" DROP COLUMN "has_quiz", DROP COLUMN "quiz_duration_seconds";

-- Prisma manages @updatedAt itself; defaults were only needed for the data backfill above.
ALTER TABLE "levels" ALTER COLUMN "updated_at" DROP DEFAULT;
ALTER TABLE "lesson_notes" ALTER COLUMN "updated_at" DROP DEFAULT;
ALTER TABLE "quizzes" ALTER COLUMN "updated_at" DROP DEFAULT;
