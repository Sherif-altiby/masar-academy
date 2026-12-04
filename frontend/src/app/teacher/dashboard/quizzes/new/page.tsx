"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { toast } from "sonner";

import { QuizBuilderForm } from "@/components/teacher/quiz-builder-form";
import { QuizAttachments, QuizAttachmentsPicker } from "@/components/teacher/quiz-attachments-picker";
import { useSaveQuiz, useUploadImage } from "@/hooks/use-teacher-console";

function NewQuizContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const uploadImage = useUploadImage("quizzes");
  const saveQuiz = useSaveQuiz();
  const [attachments, setAttachments] = React.useState<QuizAttachments>(() => ({
    lessonIds: searchParams.get("lessonId") ? [searchParams.get("lessonId")!] : [],
    courseIds: searchParams.get("courseId") ? [searchParams.get("courseId")!] : [],
  }));

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <Link
        href="/teacher/dashboard/quizzes"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"
      >
        <ArrowRight className="size-4" /> الاختبارات
      </Link>
      <div>
        <p className="text-sm font-semibold text-primary">اختبار جديد</p>
        <h1 className="mt-1 font-display text-2xl font-semibold tracking-tight sm:text-3xl">إنشاء اختبار</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          الأسئلة والإجابات يمكن أن تحتوي على نص عربي أو إنجليزي أو كود برمجي أو صور.
        </p>
      </div>

      <QuizBuilderForm
        withDetails
        submitLabel="إنشاء الاختبار"
        uploadImage={(file) => uploadImage.mutateAsync(file)}
        onSubmit={async (payload) => {
          if (attachments.courseIds.length === 0 && attachments.lessonIds.length === 0) {
            toast.message("تنبيه: الاختبار غير مرتبط بأي دورة أو درس ولن يظهر للطلاب.");
          }
          const quiz = await saveQuiz.mutateAsync({
            ...payload,
            title: payload.title ?? "",
            ...attachments,
          });
          router.push(`/teacher/dashboard/quizzes/${quiz.id}`);
        }}
      >
        <QuizAttachmentsPicker value={attachments} onChange={setAttachments} />
      </QuizBuilderForm>
    </div>
  );
}

export default function NewQuizPage() {
  return (
    <React.Suspense fallback={null}>
      <NewQuizContent />
    </React.Suspense>
  );
}
