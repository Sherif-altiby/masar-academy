"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Download,
  FileText,
  HelpCircle,
  Loader2,
  Paperclip,
  StickyNote,
} from "lucide-react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { LessonVideoPlayer } from "@/components/shared/lesson-video-player";
import { formatFileSize } from "@/components/teacher/notes-manager";
import { useCourse } from "@/hooks/use-courses";
import { useCompleteLesson, useLesson } from "@/hooks/use-lessons";
import { API_BASE_URL } from "@/lib/env";
import { getApiErrorMessage } from "@/lib/get-api-error-message";
import { useAuth } from "@/providers/auth-provider";

export default function LessonPage() {
  const params = useParams<{ slug: string; lessonId: string }>();
  const router = useRouter();
  const { isStudent } = useAuth();
  const { data: course } = useCourse(params.slug);
  const { data: lesson, isLoading, isError } = useLesson(params.lessonId);
  const completeLesson = useCompleteLesson(params.lessonId);

  function handleComplete() {
    completeLesson.mutate(undefined, {
      onSuccess: (result) => {
        if (result.nextLesson) {
          router.push(`/courses/${params.slug}/lessons/${result.nextLesson.id}`);
        } else {
          router.push(`/courses/${params.slug}`);
        }
      },
      onError: (error) => {
        toast.error(getApiErrorMessage(error, "تعذّر إكمال الدرس"));
      },
    });
  }

  if (isLoading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Loader2 className="size-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (isError || !lesson || !course) {
    return (
      <div className="mx-auto max-w-md px-4 py-24 text-center">
        <p className="font-medium">تعذّر العثور على هذا الدرس</p>
        <Button variant="outline" className="mt-4" asChild>
          <Link href={`/courses/${params.slug}`}>العودة إلى الدورة</Link>
        </Button>
      </div>
    );
  }

  const lessonIndex = course.lessons.findIndex((l) => l.id === lesson.id);
  const prevLesson = course.lessons[lessonIndex - 1];
  const nextLesson = course.lessons[lessonIndex + 1];
  const pdfHref = lesson.pdfUrl?.startsWith("http")
    ? lesson.pdfUrl
    : `${API_BASE_URL.replace(/\/api$/, "")}${lesson.pdfUrl ?? ""}`;

  return (
    <section className="mx-auto max-w-3xl px-4 py-12 sm:px-6 sm:py-16">
      <Link
        href={`/courses/${course.slug}`}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"
      >
        <ArrowRight className="size-4" /> {course.title}
      </Link>

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <Badge variant="secondary">
          الدرس {lesson.order} من {course.lessonCount}
        </Badge>
        <span className="text-sm text-muted-foreground">{lesson.duration}</span>
      </div>

      <h1 className="mt-3 font-display text-2xl font-semibold tracking-tight sm:text-3xl">
        {lesson.title}
      </h1>
      <p className="mt-2 text-muted-foreground">{lesson.description}</p>

      {/* Video — always the primary content of a lesson */}
      <div className="mt-8">
        <LessonVideoPlayer video={lesson} title={lesson.title} />
      </div>

      {/* Optional attachments: PDF and/or quiz */}
      {(lesson.hasPdf || lesson.hasQuiz) && (
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          {lesson.hasPdf && (
            <Card className="items-center gap-3 p-6 text-center">
              <span className="flex size-12 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <FileText className="size-6" />
              </span>
              <div>
                <p className="font-medium">{lesson.title}.pdf</p>
                <p className="text-sm text-muted-foreground">
                  {lesson.pdfPages} صفحة · ملخص الدرس
                </p>
              </div>
              <div className="flex flex-wrap justify-center gap-2">
                <Button size="sm" asChild>
                  <a href={pdfHref} target="_blank" rel="noreferrer">
                    <FileText /> فتح الملف
                  </a>
                </Button>
                <Button size="sm" variant="outline" asChild>
                  <a href={pdfHref} download>
                    <Download /> تحميل
                  </a>
                </Button>
              </div>
            </Card>
          )}

          {lesson.quizzes.map((quiz) => {
            const minutes = Math.round(quiz.durationSeconds / 60);
            return (
              <Card key={quiz.id} className="items-center gap-3 p-6 text-center">
                <span className="flex size-12 items-center justify-center rounded-xl bg-accent/15 text-accent">
                  <HelpCircle className="size-6" />
                </span>
                <div>
                  <p className="font-medium">{quiz.title}</p>
                  <p className="text-sm text-muted-foreground">
                    {quiz.questionCount ?? 0} سؤال · {minutes} {minutes === 1 ? "دقيقة" : "دقائق"}
                  </p>
                </div>
                <Button size="sm" asChild>
                  <Link href={`/courses/${course.slug}/lessons/${lesson.id}/quiz?quizId=${quiz.id}`}>
                    ابدأ الاختبار <ArrowLeft />
                  </Link>
                </Button>
              </Card>
            );
          })}
        </div>
      )}

      {lesson.notes.length > 0 && (
        <div className="mt-8 space-y-3">
          <h2 className="flex items-center gap-2 font-display text-lg font-semibold">
            <StickyNote className="size-5 text-primary" /> ملاحظات الدرس
          </h2>
          {lesson.notes.map((note) => (
            <Card key={note.id} className="gap-2 p-4">
              <p className="font-medium">{note.title}</p>
              {note.content && (
                <p className="whitespace-pre-line text-sm leading-7 text-muted-foreground">{note.content}</p>
              )}
              {note.fileUrl && (
                <div className="flex flex-wrap gap-2 pt-1">
                  <Button size="sm" variant="outline" asChild>
                    <a href={note.fileUrl} target="_blank" rel="noreferrer">
                      <Paperclip /> {note.fileName ?? "فتح الملف"}
                      <span className="text-xs text-muted-foreground">{formatFileSize(note.fileSize)}</span>
                    </a>
                  </Button>
                  <Button size="sm" variant="ghost" asChild>
                    <a href={note.fileUrl} download>
                      <Download /> تحميل
                    </a>
                  </Button>
                </div>
              )}
            </Card>
          ))}
        </div>
      )}

      {isStudent && (
        <div className="mt-8 flex justify-center">
          <Button
            onClick={handleComplete}
            disabled={lesson.isCompleted || completeLesson.isPending}
            className="min-w-52"
          >
            {completeLesson.isPending ? (
              <Loader2 className="animate-spin" />
            ) : (
              <CheckCircle2 />
            )}
            {lesson.isCompleted ? "تم إكمال الدرس" : "تحديد الدرس كمكتمل"}
          </Button>
        </div>
      )}

      <div className="mt-8 flex items-center justify-between border-t pt-6">
        {prevLesson ? (
          <Button variant="ghost" asChild>
            <Link href={`/courses/${course.slug}/lessons/${prevLesson.id}`}>
              <ArrowRight /> {prevLesson.title}
            </Link>
          </Button>
        ) : (
          <span />
        )}
        {nextLesson ? (
          <Button variant="ghost" asChild>
            <Link href={`/courses/${course.slug}/lessons/${nextLesson.id}`}>
              {nextLesson.title} <ArrowLeft />
            </Link>
          </Button>
        ) : (
          <span className="flex items-center gap-1.5 text-sm font-medium text-primary">
            <CheckCircle2 className="size-4" /> آخر درس في هذه الدورة
          </span>
        )}
      </div>
    </section>
  );
}
