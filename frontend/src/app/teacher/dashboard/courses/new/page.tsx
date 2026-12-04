"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { toast } from "sonner";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { CourseForm } from "@/components/teacher/course-form";
import { useCreateCourse } from "@/hooks/use-teacher-console";

function NewCourseContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const createCourse = useCreateCourse();

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <Link
        href="/teacher/dashboard/courses"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"
      >
        <ArrowRight className="size-4" /> دوراتي
      </Link>

      <div>
        <p className="text-sm font-semibold text-primary">دورة جديدة</p>
        <h1 className="mt-1 font-display text-2xl font-semibold tracking-tight sm:text-3xl">
          إضافة دورة
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          املأ بيانات الدورة، ثم أضف الدروس والاختبارات بعد إنشائها.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">بيانات الدورة</CardTitle>
          <CardDescription>هذه المعلومات ستظهر للطلاب في صفحة الدورة.</CardDescription>
        </CardHeader>
        <CardContent>
          <CourseForm
            defaultSubjectId={searchParams.get("subject") ?? undefined}
            submitLabel="إنشاء الدورة"
            submitting={createCourse.isPending}
            onSubmit={async (payload) => {
              const course = await createCourse.mutateAsync(payload);
              toast.success("تم إنشاء الدورة بنجاح! يمكنك الآن إضافة الدروس.");
              router.push(`/teacher/dashboard/courses/${course.slug}`);
            }}
          />
        </CardContent>
      </Card>
    </div>
  );
}

export default function NewCoursePage() {
  return (
    <React.Suspense fallback={null}>
      <NewCourseContent />
    </React.Suspense>
  );
}
