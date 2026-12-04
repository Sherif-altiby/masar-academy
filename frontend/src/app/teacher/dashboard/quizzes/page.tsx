"use client";

import Link from "next/link";
import { BookOpen, Clock, HelpCircle, Loader2, Pencil, PlayCircle, PlusCircle, Trash2, Users } from "lucide-react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useDeleteQuiz, useMyQuizzes } from "@/hooks/use-teacher-console";
import { ApiTeacherQuizSummary } from "@/lib/api-types";
import { getApiErrorMessage } from "@/lib/get-api-error-message";

export default function TeacherQuizzesPage() {
  const { data: quizzes, isLoading } = useMyQuizzes();
  const deleteQuiz = useDeleteQuiz();

  async function handleDelete(quiz: ApiTeacherQuizSummary) {
    const warning = quiz.attemptCount
      ? `\nسيتم حذف ${quiz.attemptCount} محاولة طلاب ودرجاتهم.`
      : "";
    if (!window.confirm(`حذف اختبار "${quiz.title}"؟${warning}`)) return;
    try {
      await deleteQuiz.mutateAsync(quiz.id);
      toast.success("تم حذف الاختبار");
    } catch (error) {
      toast.error(getApiErrorMessage(error, "تعذّر حذف الاختبار"));
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-primary">الاختبارات</p>
          <h1 className="mt-1 flex items-center gap-2 font-display text-2xl font-semibold tracking-tight sm:text-3xl">
            <HelpCircle className="size-6 text-primary" /> اختباراتي
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            اربط الاختبار بدرس واحد أو عدة دروس، أو بدورة كاملة أو عدة دورات.
          </p>
        </div>
        <Button asChild>
          <Link href="/teacher/dashboard/quizzes/new">
            <PlusCircle /> اختبار جديد
          </Link>
        </Button>
      </div>

      {isLoading && (
        <div className="flex min-h-[30vh] items-center justify-center">
          <Loader2 className="size-6 animate-spin text-muted-foreground" />
        </div>
      )}

      {quizzes?.length === 0 && (
        <div className="rounded-xl border border-dashed py-16 text-center">
          <p className="font-medium">لا توجد اختبارات بعد</p>
          <Button className="mt-4" asChild>
            <Link href="/teacher/dashboard/quizzes/new">
              <PlusCircle /> أنشئ أول اختبار
            </Link>
          </Button>
        </div>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        {quizzes?.map((quiz) => (
          <Card key={quiz.id} className="gap-3 p-5">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="font-semibold">{quiz.title}</p>
                {quiz.description && (
                  <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{quiz.description}</p>
                )}
              </div>
              <div className="flex gap-1">
                <Button size="icon" variant="ghost" asChild aria-label="تعديل">
                  <Link href={`/teacher/dashboard/quizzes/${quiz.id}`}>
                    <Pencil />
                  </Link>
                </Button>
                <Button
                  size="icon"
                  variant="ghost"
                  className="text-destructive"
                  aria-label="حذف"
                  disabled={deleteQuiz.isPending}
                  onClick={() => handleDelete(quiz)}
                >
                  <Trash2 />
                </Button>
              </div>
            </div>
            <div className="flex flex-wrap gap-3 text-xs text-muted-foreground">
              <span className="flex items-center gap-1">
                <HelpCircle className="size-3.5" /> {quiz.questionCount} سؤال
              </span>
              <span className="flex items-center gap-1">
                <Clock className="size-3.5" /> {Math.round(quiz.durationSeconds / 60)} دقيقة
              </span>
              <span className="flex items-center gap-1">
                <Users className="size-3.5" /> {quiz.attemptCount} محاولة
              </span>
            </div>
            <div className="flex flex-wrap gap-1.5 border-t pt-3">
              {quiz.courses.length === 0 && quiz.lessons.length === 0 && (
                <span className="text-xs text-muted-foreground">غير مرتبط بأي دورة أو درس — لن يراه الطلاب</span>
              )}
              {quiz.courses.map((c) => (
                <Badge key={c.id} variant="secondary" className="gap-1">
                  <BookOpen className="size-3" /> {c.title}
                </Badge>
              ))}
              {quiz.lessons.map((l) => (
                <Badge key={l.id} variant="outline" className="gap-1">
                  <PlayCircle className="size-3" /> {l.title}
                </Badge>
              ))}
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
