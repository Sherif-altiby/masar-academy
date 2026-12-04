"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { ArrowRight, Loader2 } from "lucide-react";
import { toast } from "sonner";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { CourseForm } from "@/components/teacher/course-form";
import { useMyCourse, useUpdateCourse } from "@/hooks/use-teacher-console";

export default function EditCoursePage() {
  const params = useParams<{ slug: string }>();
  const router = useRouter();
  const { data: course, isLoading } = useMyCourse(params.slug);
  const updateCourse = useUpdateCourse(params.slug);

  if (isLoading || !course) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Loader2 className="size-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <Link
        href={`/teacher/dashboard/courses/${course.slug}`}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"
      >
        <ArrowRight className="size-4" /> {course.title}
      </Link>

      <div>
        <p className="text-sm font-semibold text-primary">تعديل الدورة</p>
        <h1 className="mt-1 font-display text-2xl font-semibold tracking-tight sm:text-3xl">
          {course.title}
        </h1>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">بيانات الدورة</CardTitle>
          <CardDescription>العنوان، الصورة، المرحلة، السعر والخصم.</CardDescription>
        </CardHeader>
        <CardContent>
          <CourseForm
            initial={{
              title: course.title,
              description: course.description,
              imageUrl: course.imageUrl,
              subjectId: course.subjectId,
              levelId: course.levelId,
              isFree: course.isFree,
              price: course.price ? String(course.price) : "",
              discountPercent: String(course.discountPercent),
            }}
            submitLabel="حفظ التعديلات"
            submitting={updateCourse.isPending}
            onSubmit={async (payload) => {
              await updateCourse.mutateAsync(payload);
              toast.success("تم حفظ الدورة");
              router.push(`/teacher/dashboard/courses/${course.slug}`);
            }}
          />
        </CardContent>
      </Card>
    </div>
  );
}
