import { redirect } from "next/navigation";

/** Quizzes are now standalone and can be attached to many lessons/courses. */
export default function LegacyCreateQuizPage() {
  redirect("/teacher/dashboard/quizzes/new");
}
