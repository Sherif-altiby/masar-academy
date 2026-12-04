"use client";

import * as React from "react";
import { CheckCircle2, Circle, Loader2, Phone, Search, Users } from "lucide-react";

import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useMyCourses, useMyStudent, useMyStudents } from "@/hooks/use-teacher-console";
import { getGradeLabel } from "@/lib/education-options";
import { cn } from "@/lib/utils";

function scoreClass(score: number | null | undefined) {
  if (score == null) return "text-muted-foreground";
  if (score >= 85) return "text-emerald-600 dark:text-emerald-400";
  if (score >= 50) return "text-amber-600 dark:text-amber-400";
  return "text-destructive";
}

function formatDate(value: string) {
  return new Date(value).toLocaleDateString("ar-EG", { dateStyle: "medium" });
}

function StudentDetailDialog({
  studentId,
  onOpenChange,
}: {
  studentId: string | null;
  onOpenChange: (open: boolean) => void;
}) {
  const { data, isLoading } = useMyStudent(studentId ?? undefined);

  return (
    <Dialog open={Boolean(studentId)} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-2xl">
        {isLoading || !data ? (
          <div className="flex min-h-40 items-center justify-center">
            <Loader2 className="size-6 animate-spin text-muted-foreground" />
          </div>
        ) : (
          <>
            <DialogHeader>
              <DialogTitle>{data.student.fullName}</DialogTitle>
              <DialogDescription className="flex flex-wrap gap-x-4 gap-y-1">
                <span dir="ltr">{data.student.phone}</span>
                {data.student.parentPhone && <span>ولي الأمر: <span dir="ltr">{data.student.parentPhone}</span></span>}
                {data.student.grade && <span>{getGradeLabel(data.student.grade)}</span>}
              </DialogDescription>
            </DialogHeader>

            <Tabs defaultValue="progress">
              <TabsList className="w-full">
                <TabsTrigger value="progress" className="flex-1">التقدم في الدروس</TabsTrigger>
                <TabsTrigger value="grades" className="flex-1">الدرجات</TabsTrigger>
              </TabsList>

              <TabsContent value="progress" className="space-y-4 pt-3">
                {data.courses.map((course) => (
                  <div key={course.id} className="space-y-2 rounded-lg border p-3">
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-medium">{course.title}</p>
                      <span className="text-sm font-semibold">{course.progress}%</span>
                    </div>
                    <Progress value={course.progress} />
                    <ul className="grid gap-1 pt-1 sm:grid-cols-2">
                      {course.lessons.map((lesson) => (
                        <li key={lesson.id} className="flex items-center gap-2 text-sm">
                          {lesson.isCompleted ? (
                            <CheckCircle2 className="size-4 shrink-0 text-primary" />
                          ) : (
                            <Circle className="size-4 shrink-0 text-muted-foreground/50" />
                          )}
                          <span className={cn(!lesson.isCompleted && "text-muted-foreground")}>
                            {lesson.order}. {lesson.title}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </TabsContent>

              <TabsContent value="grades" className="space-y-4 pt-3">
                {data.quizzes.length === 0 ? (
                  <p className="text-sm text-muted-foreground">لم يحل الطالب أي اختبار بعد.</p>
                ) : (
                  <>
                    <div className="overflow-x-auto rounded-lg border">
                      <table className="w-full text-sm">
                        <thead className="bg-muted/50 text-muted-foreground">
                          <tr>
                            <th className="p-2 text-start font-medium">الاختبار</th>
                            <th className="p-2 text-center font-medium">المحاولات</th>
                            <th className="p-2 text-center font-medium">أفضل درجة</th>
                            <th className="p-2 text-center font-medium">آخر درجة</th>
                          </tr>
                        </thead>
                        <tbody>
                          {data.quizzes.map((q) => (
                            <tr key={q.quizId} className="border-t">
                              <td className="p-2">{q.title}</td>
                              <td className="p-2 text-center">{q.attempts}</td>
                              <td className={cn("p-2 text-center font-semibold", scoreClass(q.bestScore))}>
                                {q.bestScore}%
                              </td>
                              <td className={cn("p-2 text-center", scoreClass(q.lastScore))}>{q.lastScore}%</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    <div className="space-y-1.5">
                      <p className="text-sm font-medium">سجل المحاولات</p>
                      {data.attempts.map((a) => (
                        <div key={a.id} className="flex flex-wrap items-center gap-2 text-sm">
                          <span className={cn("w-12 font-semibold", scoreClass(a.score))}>{a.score}%</span>
                          <span>{a.quizTitle}</span>
                          {a.lessonTitle && <span className="text-muted-foreground">· {a.lessonTitle}</span>}
                          <span className="text-muted-foreground">
                            · {a.correctCount}/{a.totalQuestions}
                          </span>
                          {a.timedOut && <Badge variant="outline">انتهى الوقت</Badge>}
                          <span className="ms-auto text-xs text-muted-foreground">{formatDate(a.completedAt)}</span>
                        </div>
                      ))}
                    </div>
                  </>
                )}
              </TabsContent>
            </Tabs>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}

export default function TeacherStudentsPage() {
  const { data: courses } = useMyCourses();
  const [courseId, setCourseId] = React.useState("");
  const [searchInput, setSearchInput] = React.useState("");
  const [search, setSearch] = React.useState("");
  const [page, setPage] = React.useState(1);
  const [selected, setSelected] = React.useState<string | null>(null);
  const { data, isLoading } = useMyStudents({ courseId, search, page });

  React.useEffect(() => {
    const t = setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 400);
    return () => clearTimeout(t);
  }, [searchInput]);

  const students = data?.students ?? [];
  const pagination = data?.pagination;

  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm font-semibold text-primary">الطلاب</p>
        <h1 className="mt-1 flex items-center gap-2 font-display text-2xl font-semibold tracking-tight sm:text-3xl">
          <Users className="size-6 text-primary" /> طلابي ودرجاتهم
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          تابع تقدم كل طالب في الدروس ودرجاته في اختباراتك.
        </p>
      </div>

      <div className="flex flex-wrap gap-3">
        <div className="relative min-w-60 flex-1">
          <Search className="absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            className="ps-9"
            placeholder="ابحث بالاسم أو رقم الهاتف"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
          />
        </div>
        <Select
          value={courseId || "all"}
          onValueChange={(v) => {
            setCourseId(v === "all" ? "" : v);
            setPage(1);
          }}
        >
          <SelectTrigger className="w-56">
            <SelectValue placeholder="كل الدورات" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">كل الدورات</SelectItem>
            {(courses ?? []).map((c) => (
              <SelectItem key={c.id} value={c.id}>
                {c.title}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {isLoading ? (
        <div className="flex min-h-[30vh] items-center justify-center">
          <Loader2 className="size-6 animate-spin text-muted-foreground" />
        </div>
      ) : students.length === 0 ? (
        <div className="rounded-xl border border-dashed py-16 text-center">
          <p className="font-medium">لا يوجد طلاب {search || courseId ? "مطابقون للبحث" : "مشتركون بعد"}</p>
        </div>
      ) : (
        <Card className="overflow-hidden p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-muted/50 text-muted-foreground">
                <tr>
                  <th className="p-3 text-start font-medium">الطالب</th>
                  <th className="p-3 text-start font-medium">الدورات</th>
                  <th className="p-3 text-start font-medium">متوسط التقدم</th>
                  <th className="p-3 text-center font-medium">الاختبارات</th>
                  <th className="p-3 text-center font-medium">متوسط الدرجات</th>
                  <th className="p-3" />
                </tr>
              </thead>
              <tbody>
                {students.map((s) => (
                  <tr key={s.id} className="border-t hover:bg-muted/30">
                    <td className="p-3">
                      <div className="flex items-center gap-3">
                        <Avatar className="size-9">
                          <AvatarFallback className="text-xs">{s.avatarInitials}</AvatarFallback>
                        </Avatar>
                        <div>
                          <p className="font-medium">{s.fullName}</p>
                          <p className="flex items-center gap-1 text-xs text-muted-foreground" dir="ltr">
                            <Phone className="size-3" /> {s.phone}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="p-3">
                      <div className="flex flex-wrap gap-1">
                        {s.courses.map((c) => (
                          <Badge key={c.id} variant="secondary" className="font-normal">
                            {c.title} · {c.completedLessons}/{c.totalLessons}
                          </Badge>
                        ))}
                      </div>
                    </td>
                    <td className="p-3">
                      <div className="flex min-w-28 items-center gap-2">
                        <Progress value={s.averageProgress} className="h-2" />
                        <span className="w-9 text-xs font-medium">{s.averageProgress}%</span>
                      </div>
                    </td>
                    <td className="p-3 text-center">{s.quizAttempts}</td>
                    <td className={cn("p-3 text-center font-semibold", scoreClass(s.averageScore))}>
                      {s.averageScore != null ? `${s.averageScore}%` : "—"}
                    </td>
                    <td className="p-3">
                      <Button size="sm" variant="outline" onClick={() => setSelected(s.id)}>
                        التفاصيل
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {pagination && pagination.totalPages > 1 && (
        <div className="flex items-center justify-center gap-3">
          <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
            السابق
          </Button>
          <span className="text-sm text-muted-foreground">
            {pagination.page} / {pagination.totalPages} ({pagination.total} طالب)
          </span>
          <Button
            variant="outline"
            size="sm"
            disabled={page >= pagination.totalPages}
            onClick={() => setPage((p) => p + 1)}
          >
            التالي
          </Button>
        </div>
      )}

      <StudentDetailDialog studentId={selected} onOpenChange={(open) => !open && setSelected(null)} />
    </div>
  );
}
