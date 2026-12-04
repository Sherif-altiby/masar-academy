"use client";

import * as React from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowRight,
  Eye,
  FileText,
  HelpCircle,
  Loader2,
  PlusCircle,
  Save,
  StickyNote,
  Trash2,
  Video,
} from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { ImageUploadField } from "@/components/shared/image-upload-field";
import { NotesManager } from "@/components/teacher/notes-manager";
import { VideoManager } from "@/components/teacher/video-manager";
import {
  useMyLesson,
  useRemoveLessonPdf,
  useUpdateLesson,
} from "@/hooks/use-teacher-console";
import { ApiTeacherOwnLesson } from "@/lib/api-types";
import { getApiErrorMessage } from "@/lib/get-api-error-message";

function LessonDetailsForm({ lesson, courseSlug }: { lesson: ApiTeacherOwnLesson; courseSlug: string }) {
  const update = useUpdateLesson(lesson.id, courseSlug);
  const [title, setTitle] = React.useState(lesson.title);
  const [description, setDescription] = React.useState(lesson.description);
  const [order, setOrder] = React.useState(String(lesson.order));
  const [imageUrl, setImageUrl] = React.useState<string | null>(lesson.imageUrl);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    try {
      await update.mutateAsync({
        title: title.trim(),
        description: description.trim(),
        order: Number(order) || lesson.order,
        imageUrl,
      });
      toast.success("تم حفظ بيانات الدرس");
    } catch (error) {
      toast.error(getApiErrorMessage(error, "تعذّر حفظ الدرس"));
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-[1fr_7rem]">
        <div className="space-y-2">
          <Label htmlFor="title">عنوان الدرس</Label>
          <Input id="title" required minLength={2} value={title} onChange={(e) => setTitle(e.target.value)} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="order">الترتيب</Label>
          <Input id="order" type="number" min={1} value={order} onChange={(e) => setOrder(e.target.value)} />
        </div>
      </div>
      <div className="space-y-2">
        <Label htmlFor="description">وصف الدرس</Label>
        <Textarea
          id="description"
          className="min-h-24"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
      </div>
      <div className="space-y-2">
        <Label>صورة الدرس</Label>
        <ImageUploadField folder="lessons" value={imageUrl} onChange={setImageUrl} />
      </div>
      <Button type="submit" disabled={update.isPending}>
        {update.isPending ? <Loader2 className="animate-spin" /> : <Save />} حفظ البيانات
      </Button>
    </form>
  );
}

export default function EditLessonPage() {
  const params = useParams<{ slug: string; lessonId: string }>();
  const { data: lesson, isLoading, isError } = useMyLesson(params.lessonId);
  const removePdf = useRemoveLessonPdf(params.lessonId, params.slug);
  const base = `/teacher/dashboard/courses/${params.slug}`;

  if (isLoading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Loader2 className="size-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (isError || !lesson) {
    return (
      <div className="mx-auto max-w-md py-24 text-center">
        <p className="font-medium">تعذّر العثور على هذا الدرس</p>
        <Button variant="outline" className="mt-4" asChild>
          <Link href={base}>العودة إلى الدورة</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Link
        href={base}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"
      >
        <ArrowRight className="size-4" /> {lesson.course?.title ?? "الدورة"}
      </Link>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-primary">الدرس {lesson.order}</p>
          <h1 className="mt-1 font-display text-2xl font-semibold tracking-tight sm:text-3xl">{lesson.title}</h1>
        </div>
        <Button variant="outline" asChild>
          <Link href={`/courses/${params.slug}/lessons/${lesson.id}`}>
            <Eye /> معاينة كطالب
          </Link>
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Video className="size-4 text-primary" /> فيديو الدرس
          </CardTitle>
          <CardDescription>
            يُرفع الفيديو مباشرة إلى Cloudflare Stream ويُعرض للطلاب بعد انتهاء المعالجة.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <VideoManager lesson={lesson} courseSlug={params.slug} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">بيانات الدرس</CardTitle>
        </CardHeader>
        <CardContent>
          <LessonDetailsForm key={lesson.updatedAt} lesson={lesson} courseSlug={params.slug} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <StickyNote className="size-4 text-primary" /> ملاحظات الدرس
          </CardTitle>
          <CardDescription>
            نصوص وملفات (PDF، صور، مستندات) تُرفع إلى Cloudflare وتظهر للطلاب أسفل الفيديو.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <NotesManager lessonId={lesson.id} courseSlug={params.slug} notes={lesson.notes} />
        </CardContent>
      </Card>

      <div className="grid gap-4 sm:grid-cols-2">
        <Card className="gap-3 p-5">
          <p className="flex items-center gap-2 font-medium">
            <FileText className="size-4 text-primary" /> ملف PDF الرئيسي
          </p>
          <p className="text-sm text-muted-foreground">
            {lesson.hasPdf ? `مرفق${lesson.pdfPages ? ` · ${lesson.pdfPages} صفحة` : ""}` : "لا يوجد ملف"}
          </p>
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="outline" asChild>
              <Link href={`${base}/lessons/${lesson.id}/pdf`}>
                <PlusCircle /> {lesson.hasPdf ? "استبدال" : "إضافة PDF"}
              </Link>
            </Button>
            {lesson.hasPdf && (
              <Button
                size="sm"
                variant="ghost"
                className="text-destructive"
                disabled={removePdf.isPending}
                onClick={async () => {
                  if (!window.confirm("حذف ملف PDF؟")) return;
                  try {
                    await removePdf.mutateAsync();
                    toast.success("تم حذف الملف");
                  } catch (error) {
                    toast.error(getApiErrorMessage(error, "تعذّر حذف الملف"));
                  }
                }}
              >
                <Trash2 /> حذف
              </Button>
            )}
          </div>
        </Card>

        <Card className="gap-3 p-5">
          <p className="flex items-center gap-2 font-medium">
            <HelpCircle className="size-4 text-primary" /> اختبارات الدرس
          </p>
          {lesson.quizzes.length === 0 ? (
            <p className="text-sm text-muted-foreground">لا يوجد اختبار مرتبط بهذا الدرس.</p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {lesson.quizzes.map((quiz) => (
                <Button key={quiz.id} size="sm" variant="secondary" asChild>
                  <Link href={`/teacher/dashboard/quizzes/${quiz.id}`}>{quiz.title}</Link>
                </Button>
              ))}
            </div>
          )}
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="outline" asChild>
              <Link href={`/teacher/dashboard/quizzes/new?lessonId=${lesson.id}`}>
                <PlusCircle /> اختبار جديد
              </Link>
            </Button>
          </div>
        </Card>
      </div>
    </div>
  );
}
