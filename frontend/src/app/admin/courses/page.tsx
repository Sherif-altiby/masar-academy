"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { BookOpen, ExternalLink, Loader2, Search } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { listCoursesStatus } from "@/lib/admin-api";
import { ApiCourseStatus } from "@/lib/api-types";

const STATUS_META: Record<ApiCourseStatus, { label: string; variant: "secondary" | "outline" | "destructive" | "default" }> = {
  READY: { label: "جاهزة", variant: "default" },
  IN_PROGRESS: { label: "قيد الإعداد", variant: "secondary" },
  EMPTY: { label: "بدون دروس", variant: "outline" },
};

function CoursesStatusContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const status = (searchParams.get("status") as ApiCourseStatus | null) ?? undefined;
  const teacherId = searchParams.get("teacherId") ?? undefined;
  const [searchInput, setSearchInput] = React.useState("");
  const [search, setSearch] = React.useState("");
  const [page, setPage] = React.useState(1);

  React.useEffect(() => {
    const t = setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 400);
    return () => clearTimeout(t);
  }, [searchInput]);

  const { data, isLoading } = useQuery({
    queryKey: ["admin-courses-status", { status, teacherId, search, page }],
    queryFn: () =>
      listCoursesStatus({ status, teacherId, search: search || undefined, page, limit: 20 }),
  });

  function setFilter(key: string, value: string | undefined) {
    const params = new URLSearchParams(searchParams.toString());
    if (value) params.set(key, value);
    else params.delete(key);
    setPage(1);
    router.replace(`/admin/courses${params.toString() ? `?${params}` : ""}`);
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="flex items-center gap-2 text-3xl font-bold">
          <BookOpen className="size-7 text-primary" /> حالة الدورات
        </h1>
        <p className="mt-1 text-muted-foreground">
          كل دورات المنصة: الدروس، الفيديوهات، الاختبارات، الطلاب ومتوسط تقدمهم.
        </p>
      </div>

      <div className="flex flex-wrap gap-3">
        <div className="relative min-w-60 flex-1">
          <Search className="absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            className="ps-9"
            placeholder="ابحث باسم الدورة أو المدرس"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
          />
        </div>
        <Select value={status ?? "all"} onValueChange={(v) => setFilter("status", v === "all" ? undefined : v)}>
          <SelectTrigger className="w-44">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">كل الحالات</SelectItem>
            <SelectItem value="READY">جاهزة</SelectItem>
            <SelectItem value="IN_PROGRESS">قيد الإعداد</SelectItem>
            <SelectItem value="EMPTY">بدون دروس</SelectItem>
          </SelectContent>
        </Select>
        {teacherId && (
          <Button variant="outline" onClick={() => setFilter("teacherId", undefined)}>
            إلغاء فلتر المدرس
          </Button>
        )}
      </div>

      <Card className="overflow-hidden p-0">
        {isLoading ? (
          <div className="flex min-h-40 items-center justify-center">
            <Loader2 className="size-6 animate-spin text-muted-foreground" />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-muted/50 text-muted-foreground">
                <tr>
                  <th className="p-3 text-start font-medium">الدورة</th>
                  <th className="p-3 text-start font-medium">المدرس</th>
                  <th className="p-3 text-center font-medium">الحالة</th>
                  <th className="p-3 text-center font-medium">الدروس / الفيديو</th>
                  <th className="p-3 text-center font-medium">اختبارات</th>
                  <th className="p-3 text-center font-medium">ملاحظات</th>
                  <th className="p-3 text-center font-medium">الطلاب</th>
                  <th className="p-3 text-start font-medium">متوسط التقدم</th>
                  <th className="p-3 text-center font-medium">السعر</th>
                  <th className="p-3" />
                </tr>
              </thead>
              <tbody>
                {data?.courses.map((c) => (
                  <tr key={c.id} className="border-t hover:bg-muted/30">
                    <td className="p-3">
                      <p className="font-medium">{c.title}</p>
                      <p className="text-xs text-muted-foreground">
                        {c.subject.name} · {c.level.name}
                      </p>
                    </td>
                    <td className="p-3">
                      <button
                        className="hover:text-primary"
                        onClick={() => setFilter("teacherId", c.teacher.id)}
                      >
                        {c.teacher.name}
                      </button>
                    </td>
                    <td className="p-3 text-center">
                      <Badge variant={STATUS_META[c.status].variant}>{STATUS_META[c.status].label}</Badge>
                    </td>
                    <td className="p-3 text-center">
                      {c.lessons} / <span className="text-primary">{c.readyVideos}</span>
                      {c.pendingVideos > 0 && <span className="block text-xs text-amber-600">{c.pendingVideos} قيد المعالجة</span>}
                      {c.failedVideos > 0 && <span className="block text-xs text-destructive">{c.failedVideos} فشل</span>}
                    </td>
                    <td className="p-3 text-center">{c.quizzes}</td>
                    <td className="p-3 text-center">{c.notes}</td>
                    <td className="p-3 text-center">
                      {c.students}
                      {c.completedStudents > 0 && (
                        <span className="block text-xs text-muted-foreground">{c.completedStudents} أكملوا</span>
                      )}
                    </td>
                    <td className="p-3">
                      <div className="flex min-w-28 items-center gap-2">
                        <Progress value={c.averageProgress} className="h-2" />
                        <span className="w-9 text-xs">{c.averageProgress}%</span>
                      </div>
                    </td>
                    <td className="p-3 text-center">
                      {c.isFree ? (
                        "مجانية"
                      ) : (
                        <>
                          {Math.round(c.price * (1 - c.discountPercent / 100))} ج
                          {c.discountPercent > 0 && (
                            <span className="block text-xs text-muted-foreground">خصم {c.discountPercent}%</span>
                          )}
                        </>
                      )}
                    </td>
                    <td className="p-3">
                      <Button size="icon" variant="ghost" asChild aria-label="عرض">
                        <Link href={`/courses/${c.slug}`} target="_blank">
                          <ExternalLink />
                        </Link>
                      </Button>
                    </td>
                  </tr>
                ))}
                {data?.courses.length === 0 && (
                  <tr>
                    <td colSpan={10} className="p-8 text-center text-muted-foreground">
                      لا توجد دورات مطابقة
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {data && data.pagination.totalPages > 1 && (
        <div className="flex items-center justify-center gap-3">
          <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
            السابق
          </Button>
          <span className="text-sm text-muted-foreground">
            {data.pagination.page} / {data.pagination.totalPages} ({data.pagination.total} دورة)
          </span>
          <Button
            variant="outline"
            size="sm"
            disabled={page >= data.pagination.totalPages}
            onClick={() => setPage((p) => p + 1)}
          >
            التالي
          </Button>
        </div>
      )}
    </div>
  );
}

export default function AdminCoursesStatusPage() {
  return (
    <React.Suspense fallback={null}>
      <CoursesStatusContent />
    </React.Suspense>
  );
}
