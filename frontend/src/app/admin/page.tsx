"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import {
  AlertTriangle,
  ArrowLeft,
  BookOpen,
  ClipboardCheck,
  GraduationCap,
  HelpCircle,
  Layers,
  Loader2,
  PlayCircle,
  Star,
  StickyNote,
  TrendingUp,
  Users,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getOverview } from "@/lib/admin-api";
import { cn } from "@/lib/utils";

function Stat({
  label,
  value,
  hint,
  icon: Icon,
  href,
  tone = "primary",
}: {
  label: string;
  value: number | string;
  hint?: string;
  icon: React.ComponentType<{ className?: string }>;
  href?: string;
  tone?: "primary" | "warning" | "danger";
}) {
  const content = (
    <Card className="h-full gap-2 p-5 transition-colors hover:border-primary/40">
      <div className="flex items-center justify-between">
        <span className="text-sm text-muted-foreground">{label}</span>
        <span
          className={cn(
            "flex size-9 items-center justify-center rounded-lg",
            tone === "primary" && "bg-primary/10 text-primary",
            tone === "warning" && "bg-amber-500/10 text-amber-600",
            tone === "danger" && "bg-destructive/10 text-destructive"
          )}
        >
          <Icon className="size-4" />
        </span>
      </div>
      <p className="text-2xl font-bold">{typeof value === "number" ? value.toLocaleString("ar-EG") : value}</p>
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </Card>
  );
  return href ? <Link href={href}>{content}</Link> : content;
}

export default function AdminDashboardPage() {
  const { data, isLoading, isError } = useQuery({ queryKey: ["admin-overview"], queryFn: getOverview });

  if (isLoading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Loader2 className="size-6 animate-spin text-muted-foreground" />
      </div>
    );
  }
  if (isError || !data) {
    return <p className="py-24 text-center font-medium">تعذّر تحميل الإحصائيات</p>;
  }

  const { users, content, learning, platformRating, topTeachers } = data;
  const videoIssues = content.videosPending + content.videosFailed + content.lessonsWithoutVideo;

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold">نظرة عامة على المنصة</h1>
          <p className="mt-1 text-muted-foreground">حالة المستخدمين والمحتوى والتعلم على المنصة.</p>
        </div>
        <Button asChild>
          <Link href="/admin/courses">
            حالة كل الدورات <ArrowLeft />
          </Link>
        </Button>
      </div>

      <section className="space-y-3">
        <h2 className="font-semibold">المستخدمون</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Stat label="الطلاب" value={users.students} hint={`+${users.newStudents30d} خلال 30 يومًا`} icon={Users} href="/admin/users" />
          <Stat label="المدرسون" value={users.teachers} icon={GraduationCap} href="/admin/teachers" />
          <Stat label="المشرفون" value={users.admins} icon={Users} />
          <Stat label="حسابات محظورة" value={users.blocked} icon={AlertTriangle} tone={users.blocked ? "danger" : "primary"} />
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="font-semibold">المحتوى</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Stat label="المراحل الدراسية" value={content.levels} icon={Layers} href="/admin/levels" />
          <Stat label="المواد" value={content.subjects} icon={BookOpen} href="/admin/subjects" />
          <Stat
            label="الدورات"
            value={content.courses}
            hint={`${content.freeCourses} مجانية · ${content.paidCourses} مدفوعة`}
            icon={BookOpen}
            href="/admin/courses"
          />
          <Stat
            label="الدروس"
            value={content.lessons}
            hint={`${content.lessonsWithVideo} بفيديو جاهز`}
            icon={PlayCircle}
          />
          <Stat label="الاختبارات" value={content.quizzes} icon={HelpCircle} />
          <Stat label="ملاحظات الدروس" value={content.notes} icon={StickyNote} />
          <Stat
            label="فيديوهات تحت المعالجة"
            value={content.videosPending}
            icon={Loader2}
            tone={content.videosPending ? "warning" : "primary"}
          />
          <Stat
            label="دروس بدون فيديو / فشل"
            value={content.lessonsWithoutVideo + content.videosFailed}
            hint={videoIssues ? "راجع صفحة حالة الدورات" : "كل الدروس لها فيديو"}
            icon={AlertTriangle}
            tone={content.lessonsWithoutVideo + content.videosFailed ? "danger" : "primary"}
            href="/admin/courses?status=IN_PROGRESS"
          />
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="font-semibold">التعلم</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Stat
            label="الاشتراكات"
            value={learning.enrollments}
            hint={`+${learning.newEnrollments30d} خلال 30 يومًا`}
            icon={TrendingUp}
          />
          <Stat label="محاولات الاختبارات" value={learning.quizAttempts} icon={ClipboardCheck} />
          <Stat label="متوسط درجات الاختبارات" value={`${learning.averageQuizScore}%`} icon={ClipboardCheck} />
          <Stat
            label="تقييم المنصة"
            value={platformRating.average ? platformRating.average.toFixed(1) : "—"}
            hint={`${platformRating.count} تقييم`}
            icon={Star}
            href="/admin/reviews"
          />
        </div>
      </section>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">أكثر المدرسين نشاطًا</CardTitle>
        </CardHeader>
        <CardContent className="overflow-x-auto p-0">
          <table className="w-full text-sm">
            <thead className="bg-muted/50 text-muted-foreground">
              <tr>
                <th className="p-3 text-start font-medium">المدرس</th>
                <th className="p-3 text-center font-medium">الطلاب</th>
                <th className="p-3 text-center font-medium">الدورات</th>
                <th className="p-3 text-center font-medium">الاختبارات</th>
                <th className="p-3 text-center font-medium">التقييم</th>
              </tr>
            </thead>
            <tbody>
              {topTeachers.map((t) => (
                <tr key={t.id} className="border-t">
                  <td className="p-3">
                    <Link href={`/admin/courses?teacherId=${t.id}`} className="font-medium hover:text-primary">
                      {t.name}
                    </Link>
                    {t.isBlocked && (
                      <Badge variant="destructive" className="ms-2">
                        محظور
                      </Badge>
                    )}
                  </td>
                  <td className="p-3 text-center">{t.students}</td>
                  <td className="p-3 text-center">{t.courses}</td>
                  <td className="p-3 text-center">{t.quizzes}</td>
                  <td className="p-3 text-center">{t.rating ? t.rating.toFixed(1) : "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </div>
  );
}
