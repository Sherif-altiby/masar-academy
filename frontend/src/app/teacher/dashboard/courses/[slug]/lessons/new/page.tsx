"use client";

import * as React from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { ArrowRight, Loader2, PlusCircle } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { ImageUploadField } from "@/components/shared/image-upload-field";
import { useCreateLesson, useMyCourse } from "@/hooks/use-teacher-console";
import { getApiErrorMessage } from "@/lib/get-api-error-message";

export default function NewLessonPage() {
  const params = useParams<{ slug: string }>();
  const router = useRouter();
  const { data: course } = useMyCourse(params.slug);
  const createLesson = useCreateLesson(params.slug);

  const [title, setTitle] = React.useState("");
  const [description, setDescription] = React.useState("");
  const [imageUrl, setImageUrl] = React.useState<string | null>(null);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    try {
      const lesson = await createLesson.mutateAsync({
        title: title.trim(),
        description: description.trim(),
        imageUrl: imageUrl ?? undefined,
      });
      toast.success("تم إنشاء الدرس. ارفع الفيديو وأضف الملاحظات الآن.");
      router.push(`/teacher/dashboard/courses/${params.slug}/lessons/${lesson.id}`);
    } catch (error) {
      toast.error(getApiErrorMessage(error, "تعذّر إنشاء الدرس"));
    }
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <Link
        href={`/teacher/dashboard/courses/${params.slug}`}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"
      >
        <ArrowRight className="size-4" /> {course?.title ?? "الدورة"}
      </Link>

      <div>
        <p className="text-sm font-semibold text-primary">درس جديد</p>
        <h1 className="mt-1 font-display text-2xl font-semibold tracking-tight sm:text-3xl">إضافة درس</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          الخطوة 1: بيانات الدرس. بعد الحفظ سترفع الفيديو إلى Cloudflare وتضيف الملاحظات والاختبارات.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">بيانات الدرس</CardTitle>
          <CardDescription>العنوان والوصف والصورة تظهر للطالب في قائمة الدروس.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="space-y-2">
              <Label htmlFor="title">عنوان الدرس</Label>
              <Input
                id="title"
                required
                minLength={2}
                placeholder="مثال: مقدمة في المعادلات"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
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
              <Label>صورة الدرس (اختياري)</Label>
              <ImageUploadField folder="lessons" value={imageUrl} onChange={setImageUrl} />
            </div>
            <Button type="submit" className="w-full" disabled={createLesson.isPending}>
              {createLesson.isPending ? <Loader2 className="animate-spin" /> : <PlusCircle />}
              إنشاء الدرس والمتابعة
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
