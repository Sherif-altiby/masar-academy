"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowRight,
  CheckCircle2,
  FileText,
  HelpCircle,
  Loader2,
  Pencil,
  PlayCircle,
  PlusCircle,
  Settings2,
  StickyNote,
  Trash2,
  VideoOff,
} from "lucide-react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useDeleteLesson, useMyCourse } from "@/hooks/use-teacher-console";
import { ApiTeacherOwnLesson } from "@/lib/api-types";
import { getApiErrorMessage } from "@/lib/get-api-error-message";

function VideoBadge({ lesson }: { lesson: ApiTeacherOwnLesson }) {
  switch (lesson.videoStatus) {
    case "READY":
      return (
        <Badge variant="secondary" className="gap-1">
          <CheckCircle2 className="size-3" /> فيديو
        </Badge>
      );
    case "PENDING":
      return (
        <Badge variant="outline" className="gap-1">
          <Loader2 className="size-3 animate-spin" /> جارٍ معالجة الفيديو
        </Badge>
      );
    case "ERROR":
      return <Badge variant="destructive">فشل الفيديو</Badge>;
    default:
      return (
        <Badge variant="outline" className="gap-1 text-muted-foreground">
          <VideoOff className="size-3" /> بدون فيديو
        </Badge>
      );
  }
}

export default function ManageCourseLessonsPage() {
  const params = useParams<{ slug: string }>();
  const { data: course, isLoading, isError } = useMyCourse(params.slug);
  const deleteLesson = useDeleteLesson(params.slug);

  async function handleDelete(lesson: ApiTeacherOwnLesson) {
    if (!window.confirm(`حذف درس "${lesson.title}" مع الفيديو والملاحظات؟`)) return;
    try {
      await deleteLesson.mutateAsync(lesson.id);
      toast.success("تم حذف الدرس");
    } catch (error) {
      toast.error(getApiErrorMessage(error, "تعذّر حذف الدرس"));
    }
  }

  if (isLoading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Loader2 className="size-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (isError || !course) {
    return (
      <div className="mx-auto max-w-md py-24 text-center">
        <p className="font-medium">تعذّر العثور على هذه الدورة</p>
        <Button variant="outline" className="mt-4" asChild>
          <Link href="/teacher/dashboard/courses">العودة إلى دوراتي</Link>
        </Button>
      </div>
    );
  }

  const base = `/teacher/dashboard/courses/${course.slug}`;

  return (
    <div className="space-y-6">
      <Link
        href="/teacher/dashboard/courses"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"
      >
        <ArrowRight className="size-4" /> دوراتي
      </Link>

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-primary">
            {course.subjectName} · {course.level}
          </p>
          <h1 className="mt-1 font-display text-2xl font-semibold tracking-tight sm:text-3xl">
            {course.title}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {course.lessons.length} دروس · {course.studentCount.toLocaleString()} طالب ·{" "}
            {course.isFree
              ? "مجانية"
              : course.discountPercent > 0
                ? `${course.finalPrice} جنيه بعد خصم ${course.discountPercent}%`
                : `${course.price} جنيه`}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" asChild>
            <Link href={`${base}/edit`}>
              <Settings2 /> بيانات الدورة
            </Link>
          </Button>
          <Button asChild>
            <Link href={`${base}/lessons/new`}>
              <PlusCircle /> إضافة درس
            </Link>
          </Button>
        </div>
      </div>

      <Card className="gap-3 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="flex items-center gap-2 font-medium">
            <HelpCircle className="size-4 text-primary" /> اختبارات الدورة
          </p>
          <Button size="sm" variant="outline" asChild>
            <Link href={`/teacher/dashboard/quizzes/new?courseId=${course.id}`}>
              <PlusCircle /> اختبار للدورة
            </Link>
          </Button>
        </div>
        {course.quizzes.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            لا توجد اختبارات مرتبطة بالدورة كاملة. يمكنك ربط أي اختبار بدورة أو أكثر.
          </p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {course.quizzes.map((quiz) => (
              <Button key={quiz.id} size="sm" variant="secondary" asChild>
                <Link href={`/teacher/dashboard/quizzes/${quiz.id}`}>{quiz.title}</Link>
              </Button>
            ))}
          </div>
        )}
      </Card>

      {course.lessons.length === 0 && (
        <div className="rounded-xl border border-dashed py-16 text-center">
          <p className="font-medium">لا توجد دروس بعد في هذه الدورة</p>
          <Button className="mt-4" asChild>
            <Link href={`${base}/lessons/new`}>
              <PlusCircle /> إضافة أول درس
            </Link>
          </Button>
        </div>
      )}

      <div className="space-y-3">
        {course.lessons.map((lesson) => (
          <Card key={lesson.id} className="gap-3 p-4">
            <div className="flex flex-wrap items-center gap-3">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-secondary text-xs font-semibold text-secondary-foreground">
                {String(lesson.order).padStart(2, "0")}
              </span>
              {lesson.imageUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={lesson.imageUrl} alt="" className="h-9 w-14 shrink-0 rounded-md object-cover" />
              ) : (
                <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                  <PlayCircle className="size-4" />
                </span>
              )}
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium">{lesson.title}</p>
                <p className="text-sm text-muted-foreground">{lesson.duration}</p>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <VideoBadge lesson={lesson} />
                {lesson.notes.length > 0 && (
                  <Badge variant="secondary" className="gap-1">
                    <StickyNote className="size-3" /> {lesson.notes.length} ملاحظات
                  </Badge>
                )}
                {lesson.hasPdf && (
                  <Badge variant="secondary" className="gap-1">
                    <FileText className="size-3" /> PDF
                  </Badge>
                )}
                {lesson.quizzes.length > 0 && (
                  <Badge variant="accent" className="gap-1">
                    <HelpCircle className="size-3" /> {lesson.quizzes.length} اختبار
                  </Badge>
                )}
              </div>
            </div>

            <div className="flex flex-wrap gap-2 border-t pt-3">
              <Button size="sm" variant="outline" asChild>
                <Link href={`${base}/lessons/${lesson.id}`}>
                  <Pencil /> تعديل الدرس والفيديو والملاحظات
                </Link>
              </Button>
              <Button size="sm" variant="outline" asChild>
                <Link href={`${base}/lessons/${lesson.id}/quiz`}>
                  <HelpCircle />
                  {lesson.hasQuiz ? "تعديل الاختبار" : "إضافة اختبار"}
                </Link>
              </Button>
              <Button size="sm" variant="ghost" asChild>
                <Link href={`/courses/${course.slug}/lessons/${lesson.id}`}>معاينة كطالب</Link>
              </Button>
              <Button
                size="sm"
                variant="ghost"
                className="ms-auto text-destructive"
                disabled={deleteLesson.isPending}
                onClick={() => handleDelete(lesson)}
              >
                <Trash2 /> حذف
              </Button>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
