import { prisma } from "../../db";
import { ApiError } from "../../utils/apiError";
import { SubmitQuizAttemptInput } from "../lessons/lessons.validation";
import { canStudentTakeQuiz } from "./quiz.access";

export const quizzesService = {
  /** Quiz questions for a student — correct answers are withheld until grading. */
  async getForTaking(quizId: string, userId: string, lesson?: { id: string; title: string }) {
    const quiz = await prisma.quiz.findUnique({
      where: { id: quizId },
      include: {
        questions: {
          orderBy: { order: "asc" },
          include: { options: { orderBy: { order: "asc" } } },
        },
      },
    });
    if (!quiz || quiz.questions.length === 0) throw ApiError.notFound("الاختبار غير موجود");

    if (!(await canStudentTakeQuiz(userId, quiz.id))) {
      throw ApiError.forbidden("يجب الاشتراك في الدورة لفتح الاختبار");
    }

    return {
      quizId: quiz.id,
      title: quiz.title,
      description: quiz.description,
      lessonId: lesson?.id ?? null,
      lessonTitle: lesson?.title ?? quiz.title,
      durationSeconds: quiz.durationSeconds,
      questions: quiz.questions.map((q) => ({
        id: q.id,
        question: q.question,
        imageUrl: q.imageUrl,
        contentType: q.contentType,
        codeLanguage: q.codeLanguage,
        options: q.options.map((o) => ({
          id: o.id,
          text: o.text,
          imageUrl: o.imageUrl,
          contentType: o.contentType,
          codeLanguage: o.codeLanguage,
          order: o.order,
        })),
      })),
    };
  },

  /** Grades a submitted attempt server-side and stores it. */
  async submitAttempt(
    userId: string,
    quizId: string,
    input: SubmitQuizAttemptInput,
    lessonId?: string | null
  ) {
    if (!(await canStudentTakeQuiz(userId, quizId))) {
      throw ApiError.forbidden("يجب الاشتراك في الدورة لحل الاختبار");
    }

    const questions = await prisma.quizQuestion.findMany({
      where: { quizId },
      include: { options: { orderBy: { order: "asc" } } },
      orderBy: { order: "asc" },
    });
    if (questions.length === 0) throw ApiError.notFound("الاختبار غير موجود");

    const answerMap = new Map(input.answers.map((a) => [a.questionId, a.optionIndex]));

    let correctCount = 0;
    const results = questions.map((question) => {
      const optionIds = question.options.map((o) => o.id);
      const userOptionIndex = answerMap.get(question.id);
      const isCorrect = userOptionIndex === question.correctIndex;
      if (isCorrect) correctCount += 1;
      return {
        questionId: question.id,
        correctOptionId: optionIds[question.correctIndex],
        selectedOptionId:
          userOptionIndex !== undefined ? optionIds[userOptionIndex] ?? null : null,
        isCorrect,
      };
    });

    const score = Math.round((correctCount / questions.length) * 100);

    await prisma.quizAttempt.create({
      data: {
        userId,
        quizId,
        lessonId: lessonId ?? input.lessonId ?? null,
        score,
        correctCount,
        totalQuestions: questions.length,
        answers: input.answers,
        timedOut: input.timedOut,
      },
    });

    return { score, correctCount, totalQuestions: questions.length, results };
  },

  /** The current student's attempts on a quiz, newest first. */
  async myAttempts(userId: string, quizId: string) {
    return prisma.quizAttempt.findMany({
      where: { userId, quizId },
      select: { id: true, score: true, correctCount: true, totalQuestions: true, timedOut: true, completedAt: true },
      orderBy: { completedAt: "desc" },
    });
  },
};
