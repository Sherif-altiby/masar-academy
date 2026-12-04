"use client";

import * as React from "react";
import { useState } from "react";
import {
  Search,
  Filter,
  ChevronLeft,
  ChevronRight,
  Plus,
  GraduationCap,
  Ban,
  Unlock,
  Trash2,
  BookOpen,
  KeyRound,
} from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { listTeachers, blockTeacher, unblockTeacher, deleteTeacher, resetTeacherPassword, type ListTeachersParams } from "@/lib/admin-api";
import { getApiErrorMessage } from "@/lib/get-api-error-message";
import { type ApiAdminTeacher } from "@/lib/api-types";

export default function AdminTeachersPage() {
  const [teachers, setTeachers] = React.useState<ApiAdminTeacher[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [params, setParams] = useState<ListTeachersParams>({
    page: 1,
    limit: 20,
    subjectId: undefined,
    search: "",
  });
  const [pagination, setPagination] = React.useState({
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 0,
  });
  const [deleteDialog, setDeleteDialog] = React.useState<{
    open: boolean;
    teacherId: string;
    teacherName: string;
  }>({ open: false, teacherId: "", teacherName: "" });

  const loadTeachers = React.useCallback(async () => {
    setLoading(true);
    try {
      const response = await listTeachers(params);
      setTeachers(response.teachers);
      setPagination(response.pagination);
    } catch (error) {
      console.error("Failed to load teachers:", error);
      toast.error("فشل في تحميل المدرّسين");
    } finally {
      setLoading(false);
    }
  }, [params]);

  React.useEffect(() => {
    loadTeachers();
  }, [loadTeachers]);

  const handleSearch = (value: string) => {
    setParams((prev) => ({ ...prev, search: value, page: 1 }));
  };

  const handleSubjectFilter = (value: string) => {
    setParams((prev) => ({
      ...prev,
      subjectId: value === "all" ? undefined : value,
      page: 1,
    }));
  };

  const handlePageChange = (newPage: number) => {
    setParams((prev) => ({ ...prev, page: newPage }));
  };

  const handleBlock = async (teacherId: string, teacherName: string) => {
    try {
      await blockTeacher(teacherId);
      toast.success(`تم حظر المدرّس ${teacherName}`);
      loadTeachers();
    } catch (error) {
      console.error("Failed to block teacher:", error);
      toast.error("فشل في حظر المدرّس");
    }
  };

  const handleUnblock = async (teacherId: string, teacherName: string) => {
    try {
      await unblockTeacher(teacherId);
      toast.success(`تم فك حظر المدرّس ${teacherName}`);
      loadTeachers();
    } catch (error) {
      console.error("Failed to unblock teacher:", error);
      toast.error("فشل في فك حظر المدرّس");
    }
  };

  const handleDelete = async () => {
    try {
      await deleteTeacher(deleteDialog.teacherId);
      toast.success(`تم حذف المدرّس ${deleteDialog.teacherName}`);
      setDeleteDialog({ open: false, teacherId: "", teacherName: "" });
      loadTeachers();
    } catch (error) {
      console.error("Failed to delete teacher:", error);
      toast.error("فشل في حذف المدرّس");
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold font-display">إدارة المدرّسين</h1>
          <p className="text-muted-foreground mt-1">
            عرض وإدارة جميع المدرّسين في المنصة
          </p>
        </div>
        <Button asChild>
          <a href="/admin/teachers/create">
            <Plus className="ml-2 size-4" />
            إضافة مدرّس
          </a>
        </Button>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <Search className="absolute right-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
              <Input
                placeholder="بحث بالاسم أو البريد الإلكتروني..."
                className="pr-10"
                value={params.search}
                onChange={(e) => handleSearch(e.target.value)}
              />
            </div>
            <div className="flex items-center gap-2">
              <Filter className="size-4 text-muted-foreground" />
              <Select
                value={params.subjectId || "all"}
                onValueChange={handleSubjectFilter}
              >
                <SelectTrigger className="w-[180px]">
                  <SelectValue placeholder="تصفية حسب المادة" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">جميع المواد</SelectItem>
                  {/* Will be populated dynamically with subjects */}
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Teachers Table */}
      <Card>
        <CardHeader>
          <CardTitle>
            المدرّسون ({pagination.total})
          </CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex items-center justify-center py-8">
              <div className="text-muted-foreground">جاري التحميل...</div>
            </div>
          ) : teachers.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-8">
              <GraduationCap className="size-12 text-muted-foreground mb-4" />
              <p className="text-muted-foreground">لا يوجد مدرّسين</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b">
                    <th className="text-right p-3 text-sm font-medium">المدرّس</th>
                    <th className="text-right p-3 text-sm font-medium">المادة</th>
                    <th className="text-right p-3 text-sm font-medium">الدورات</th>
                    <th className="text-right p-3 text-sm font-medium">الخبرة</th>
                    <th className="text-right p-3 text-sm font-medium">الحالة</th>
                    <th className="text-right p-3 text-sm font-medium">الإجراءات</th>
                  </tr>
                </thead>
                <tbody>
                  {teachers.map((teacher) => (
                    <tr key={teacher.id} className="border-b hover:bg-muted/50">
                      <td className="p-3">
                        <div className="flex items-center gap-3">
                          {teacher.avatarUrl ? (
                            <img
                              src={teacher.avatarUrl}
                              alt={teacher.user.fullName}
                              className="size-10 rounded-full object-cover"
                            />
                          ) : (
                            <div className="size-10 rounded-full bg-secondary flex items-center justify-center">
                              <span className="text-sm font-semibold">
                                {teacher.user.fullName.charAt(0)}
                              </span>
                            </div>
                          )}
                          <div>
                            <p className="font-medium">{teacher.user.fullName}</p>
                            <p className="text-sm text-muted-foreground" dir="ltr">{teacher.user.phone}</p>
                          </div>
                        </div>
                      </td>
                      <td className="p-3">
                        <div className="flex items-center gap-2">
                          <BookOpen className="size-4 text-primary" />
                          <span className="text-sm">{teacher.ownedSubjects?.length ? teacher.ownedSubjects.map((s) => s.name).join("، ") : teacher.subject?.name ?? "—"}</span>
                        </div>
                      </td>
                      <td className="p-3 text-sm">{teacher._count.courses}</td>
                      <td className="p-3 text-sm">{teacher.yearsExperience} سنة</td>
                      <td className="p-3">
                        {teacher.user.isBlocked ? (
                          <div className="flex items-center gap-1.5 text-red-600">
                            <Ban className="size-3" />
                            <span className="text-sm">محظور</span>
                          </div>
                        ) : (
                          <div className="flex items-center gap-1.5 text-green-600">
                            <div className="size-2 rounded-full bg-green-500" />
                            <span className="text-sm">نشط</span>
                          </div>
                        )}
                      </td>
                      <td className="p-3">
                        <div className="flex items-center gap-1">
                          {teacher.user.isBlocked ? (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleUnblock(teacher.id, teacher.user.fullName)}
                            >
                              <Unlock className="size-4 ml-1" />
                              فك الحظر
                            </Button>
                          ) : (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleBlock(teacher.id, teacher.user.fullName)}
                            >
                              <Ban className="size-4 ml-1" />
                              حظر
                            </Button>
                          )}
                          <Button
                            variant="ghost"
                            size="sm"
                            title="إعادة تعيين كلمة المرور"
                            onClick={async () => {
                              if (!window.confirm(`إنشاء كلمة مرور جديدة للمدرس ${teacher.user.fullName}؟`)) return;
                              try {
                                const { credentials } = await resetTeacherPassword(teacher.id);
                                window.prompt(
                                  `بيانات الدخول الجديدة (رقم الهاتف: ${credentials.login}) — انسخ كلمة المرور:`,
                                  credentials.password
                                );
                              } catch (error) {
                                toast.error(getApiErrorMessage(error, "تعذّر إعادة تعيين كلمة المرور"));
                              }
                            }}
                          >
                            <KeyRound className="size-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setDeleteDialog({
                              open: true,
                              teacherId: teacher.id,
                              teacherName: teacher.user.fullName,
                            })}
                          >
                            <Trash2 className="size-4 text-red-600" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Pagination */}
          {pagination.totalPages > 1 && (
            <div className="flex items-center justify-between mt-4 pt-4 border-t">
              <p className="text-sm text-muted-foreground">
                صفحة {pagination.page} من {pagination.totalPages} ({pagination.total} إجمالي)
              </p>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handlePageChange(pagination.page - 1)}
                  disabled={pagination.page === 1}
                >
                  <ChevronRight className="size-4 ml-1" />
                  السابق
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handlePageChange(pagination.page + 1)}
                  disabled={pagination.page === pagination.totalPages}
                >
                  التالي
                  <ChevronLeft className="size-4 mr-1" />
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Delete Confirmation Dialog */}
      <Dialog open={deleteDialog.open} onOpenChange={(open) => setDeleteDialog({ ...deleteDialog, open })}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>تأكيد الحذف</DialogTitle>
            <DialogDescription>
              هل أنت متأكد من حذف المدرّس "{deleteDialog.teacherName}"؟ هذا الإجراء لا يمكن التراجع عنه.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteDialog({ ...deleteDialog, open: false })}>
              إلغاء
            </Button>
            <Button onClick={handleDelete} className="bg-red-600 hover:bg-red-700">
              حذف
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}