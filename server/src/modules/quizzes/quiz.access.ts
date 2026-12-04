import { prisma } from "../../db";

/**
 * A student may take a quiz when they are enrolled in at least one course the quiz
 * is attached to, either directly or through one of the course's lessons.
 */
export async function canStudentTakeQuiz(userId: string, quizId: string) {
  const count = await prisma.enrollment.count({
    where: {
      userId,
      course: {
        OR: [
          { quizzes: { some: { id: quizId } } },
          { lessons: { some: { quizzes: { some: { id: quizId } } } } },
        ],
      },
    },
  });
  return count > 0;
}
