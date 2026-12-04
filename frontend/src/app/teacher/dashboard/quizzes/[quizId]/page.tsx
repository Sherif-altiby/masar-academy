"use client";

import * as React from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowRight, Loader2, Users } from "lucide-react";

import { QuizBuilderForm } from "@/components/teacher/quiz-builder-form";
import { QuizAttachments, QuizAttachmentsPicker } from "@/components/teacher/quiz-attachments-picker";
import { useMyQuiz, useSaveQuiz, useUploadImage } from "@/hooks/use-teacher-console";
import { ApiTeacherQuizDetail } from "@/lib/api-types";

function EditQuizForm({ quiz }: { quiz: ApiTeacherQuizDetail }) {
  const uploadImage = useUploadImage("quizzes");
  const saveQuiz = useSaveQuiz(quiz.id);
  const [attachments, setAttachments] = React.useState<QuizAttachments>({
    lessonIds: quiz.lessons.map((l) => l.id),
    courseIds: quiz.courses.map((c) => c.id),
  });

  return (
    <QuizBuilderForm
      withDetails
      initialTitle={quiz.title}
      initialDescription={quiz.description}
      initialDurationMinutes={quiz.durationMinutes}
      initialQuestions={quiz.questions}
      submitLabel="حفظ التعديلات"
      uploadImage={(file) => uploadImage.mutateAsync(file)}
      onSubmit={async (payload) => {
        await saveQuiz.mutateAsync({ ...payload, title: payload.title ?? quiz.title, ...attachments });
      }}
    >
      <QuizAttachmentsPicker value={attachments} onChange={setAttachments} />
    </QuizBuilderForm>
  );
}

export default function EditQuizPage() {
  const params = useParams<{ quizId: string }>();
  const { data: quiz, isLoading, isError } = useMyQuiz(params.quizId);

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <Link
        href="/teacher/dashboard/quizzes"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"
      >
        <ArrowRight className="size-4" /> الاختبارات
      </Link>

      {isLoading && (
        <div className="flex min-h-[40vh] items-center justify-center">
          <Loader2 className="size-6 animate-spin text-muted-foreground" />
        </div>
      )}
      {isError && <p className="text-center font-medium">تعذّر تحميل الاختبار</p>}

      {quiz && (
        <>
          <div>
            <p className="text-sm font-semibold text-primary">تعديل الاختبار</p>
            <h1 className="mt-1 font-display text-2xl font-semibold tracking-tight sm:text-3xl">{quiz.title}</h1>
            <p className="mt-1 flex items-center gap-1.5 text-sm text-muted-foreground">
              <Users className="size-4" /> {quiz.attemptCount} محاولة من الطلاب
              {quiz.attemptCount > 0 && " — تعديل الأسئلة لا يغيّر درجات المحاولات السابقة"}
            </p>
          </div>
          <EditQuizForm key={quiz.updatedAt} quiz={quiz} />
        </>
      )}
    </div>
  );
}
