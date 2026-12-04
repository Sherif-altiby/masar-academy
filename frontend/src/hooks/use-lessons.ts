import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { apiClient, unwrap } from "@/lib/api-client";
import {
  ApiLessonDetail,
  ApiLessonCompletionResponse,
  ApiQuizAttemptAnswer,
  ApiQuizAttemptResponse,
  ApiQuizForTaking,
} from "@/lib/api-types";

export function useLesson(lessonId: string | undefined) {
  return useQuery({
    queryKey: ["lesson", lessonId],
    queryFn: () =>
      unwrap<{ lesson: ApiLessonDetail }>(apiClient.get(`/lessons/${lessonId}`)).then(
        (d) => d.lesson
      ),
    enabled: Boolean(lessonId),
  });
}

/** A lesson's quiz (the first one, or a specific `quizId` when the lesson has several). */
export function useQuizForTaking(lessonId: string | undefined, quizId?: string | null) {
  return useQuery({
    queryKey: ["lesson-quiz", lessonId, quizId ?? null],
    queryFn: () =>
      unwrap<{ quiz: ApiQuizForTaking }>(
        apiClient.get(`/lessons/${lessonId}/quiz`, { params: quizId ? { quizId } : undefined })
      ).then((d) => d.quiz),
    enabled: Boolean(lessonId),
    staleTime: Infinity,
  });
}

export function useSubmitQuizAttempt(lessonId: string | undefined, quizId?: string | null) {
  return useMutation({
    mutationFn: (payload: { answers: ApiQuizAttemptAnswer[]; timedOut: boolean }) =>
      unwrap<ApiQuizAttemptResponse>(
        apiClient.post(`/lessons/${lessonId}/quiz/attempts`, payload, {
          params: quizId ? { quizId } : undefined,
        })
      ),
  });
}

/** Any quiz by id (e.g. a course-level quiz). */
export function useQuiz(quizId: string | undefined) {
  return useQuery({
    queryKey: ["quiz", quizId],
    queryFn: () =>
      unwrap<{ quiz: ApiQuizForTaking }>(apiClient.get(`/quizzes/${quizId}`)).then((d) => d.quiz),
    enabled: Boolean(quizId),
    staleTime: Infinity,
  });
}

export function useSubmitQuiz(quizId: string | undefined) {
  return useMutation({
    mutationFn: (payload: { answers: ApiQuizAttemptAnswer[]; timedOut: boolean }) =>
      unwrap<ApiQuizAttemptResponse>(apiClient.post(`/quizzes/${quizId}/attempts`, payload)),
  });
}

export function useCompleteLesson(lessonId: string | undefined) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () =>
      unwrap<ApiLessonCompletionResponse>(apiClient.post(`/lessons/${lessonId}/complete`)),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["lesson", lessonId] });
      queryClient.invalidateQueries({ queryKey: ["course"] });
    },
  });
}
