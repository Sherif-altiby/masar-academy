"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { ArrowRight, Loader2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { QuizRunner } from "@/components/shared/quiz-runner";
import { useCourse } from "@/hooks/use-courses";
import { useQuiz, useSubmitQuiz } from "@/hooks/use-lessons";
import { getApiErrorMessage } from "@/lib/get-api-error-message";
import { useAuth } from "@/providers/auth-provider";

/** A quiz attached to a whole course (not to a single lesson). */
export default function CourseQuizPage() {
  const params = useParams<{ slug: string; quizId: string }>();
  const router = useRouter();
  const { isAuthenticated, status } = useAuth();
  const { data: course } = useCourse(params.slug);
  const { data: quiz, isLoading, isError } = useQuiz(params.quizId);
  const submit = useSubmitQuiz(params.quizId);

  if (status !== "loading" && !isAuthenticated) {
    if (typeof window !== "undefined") router.replace("/login");
    return null;
  }

  if (isLoading || status === "loading") {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Loader2 className="size-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (isError || !quiz) {
    return (
      <div className="mx-auto max-w-md px-4 py-24 text-center">
        <p className="font-medium">تعذّر تحميل هذا الاختبار</p>
        <Button variant="outline" className="mt-4" asChild>
          <Link href={`/courses/${params.slug}`}>العودة إلى الدورة</Link>
        </Button>
      </div>
    );
  }

  return (
    <section className="mx-auto max-w-2xl px-4 py-12 sm:px-6 sm:py-16">
      <Link
        href={`/courses/${params.slug}`}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"
      >
        <ArrowRight className="size-4" /> {course?.title ?? "الدورة"}
      </Link>
      <h1 className="mt-4 font-display text-2xl font-semibold tracking-tight sm:text-3xl">{quiz.title}</h1>
      {quiz.description && <p className="mt-2 text-muted-foreground">{quiz.description}</p>}
      <div className="mt-8">
        <QuizRunner
          quiz={quiz}
          courseSlug={params.slug}
          courseTitle={course?.title ?? quiz.title}
          onSubmit={(payload) =>
            submit.mutateAsync(payload).catch((error) => {
              toast.error(getApiErrorMessage(error, "تعذّر إرسال الاختبار"));
              throw error;
            })
          }
        />
      </div>
    </section>
  );
}
