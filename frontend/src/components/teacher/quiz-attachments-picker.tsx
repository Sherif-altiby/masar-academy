"use client";

import { BookOpen, Loader2, PlayCircle } from "lucide-react";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useQuizTargets } from "@/hooks/use-teacher-console";

export interface QuizAttachments {
  lessonIds: string[];
  courseIds: string[];
}

function toggle(list: string[], id: string, on: boolean) {
  return on ? [...new Set([...list, id])] : list.filter((x) => x !== id);
}

/**
 * Lets the teacher attach a quiz to whole courses and/or individual lessons —
 * one lesson, several lessons, one course or several courses.
 */
export function QuizAttachmentsPicker({
  value,
  onChange,
}: {
  value: QuizAttachments;
  onChange: (value: QuizAttachments) => void;
}) {
  const { data: courses, isLoading } = useQuizTargets();

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">أين يظهر هذا الاختبار؟</CardTitle>
        <CardDescription>
          اختر دورة كاملة (اختبار عام للدورة) و/أو دروسًا محددة. يمكنك اختيار أكثر من دورة وأكثر من درس.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        {isLoading && <Loader2 className="size-5 animate-spin text-muted-foreground" />}
        {courses?.length === 0 && (
          <p className="text-sm text-muted-foreground">أنشئ دورة أولًا لتتمكن من ربط الاختبار بها.</p>
        )}
        {courses?.map((course) => {
          const courseChecked = value.courseIds.includes(course.id);
          const selectedLessons = course.lessons.filter((l) => value.lessonIds.includes(l.id)).length;
          return (
            <details key={course.id} className="rounded-lg border" open={selectedLessons > 0}>
              <summary className="flex cursor-pointer items-center gap-3 p-3">
                <input
                  type="checkbox"
                  className="size-4 accent-primary"
                  checked={courseChecked}
                  onClick={(e) => e.stopPropagation()}
                  onChange={(e) =>
                    onChange({ ...value, courseIds: toggle(value.courseIds, course.id, e.target.checked) })
                  }
                />
                <BookOpen className="size-4 text-primary" />
                <span className="flex-1 font-medium">{course.title}</span>
                <span className="text-xs text-muted-foreground">
                  {selectedLessons > 0 ? `${selectedLessons} درس محدد · ` : ""}
                  {course.lessons.length} دروس
                </span>
              </summary>
              <div className="space-y-1 border-t p-3">
                {course.lessons.length === 0 && (
                  <p className="text-xs text-muted-foreground">لا توجد دروس في هذه الدورة.</p>
                )}
                {course.lessons.map((lesson) => (
                  <label
                    key={lesson.id}
                    className="flex cursor-pointer items-center gap-3 rounded-md px-2 py-1.5 text-sm hover:bg-muted"
                  >
                    <input
                      type="checkbox"
                      className="size-4 accent-primary"
                      checked={value.lessonIds.includes(lesson.id)}
                      onChange={(e) =>
                        onChange({
                          ...value,
                          lessonIds: toggle(value.lessonIds, lesson.id, e.target.checked),
                        })
                      }
                    />
                    <PlayCircle className="size-3.5 text-muted-foreground" />
                    <span className="text-muted-foreground">{lesson.order}.</span>
                    {lesson.title}
                  </label>
                ))}
              </div>
            </details>
          );
        })}
      </CardContent>
    </Card>
  );
}
