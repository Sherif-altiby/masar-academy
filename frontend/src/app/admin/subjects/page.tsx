"use client";

import * as React from "react";
import { Plus, BookOpen, Edit, Trash2, ArrowRight } from "lucide-react";
import { toast } from "sonner";
import { useRouter } from "next/navigation";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { listSubjects, deleteSubject } from "@/lib/admin-api";
import { type ApiAdminSubject } from "@/lib/api-types";

export default function AdminSubjectsPage() {
  const router = useRouter();
  const [subjects, setSubjects] = React.useState<ApiAdminSubject[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [deleteDialog, setDeleteDialog] = React.useState<{
    open: boolean;
    subjectId: string;
    subjectName: string;
  }>({ open: false, subjectId: "", subjectName: "" });

  const loadSubjects = React.useCallback(async () => {
    setLoading(true);
    try {
      const response = await listSubjects();
      setSubjects(response.subjects);
    } catch (error) {
      console.error("Failed to load subjects:", error);
      toast.error("فشل في تحميل المواد الدراسية");
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    loadSubjects();
  }, [loadSubjects]);

  const handleDelete = async () => {
    try {
      await deleteSubject(deleteDialog.subjectId);
      toast.success(`تم حذف المادة "${deleteDialog.subjectName}"`);
      setDeleteDialog({ open: false, subjectId: "", subjectName: "" });
      loadSubjects();
    } catch (error) {
      console.error("Failed to delete subject:", error);
      toast.error("فشل في حذف المادة");
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold font-display">إدارة المواد الدراسية</h1>
          <p className="text-muted-foreground mt-1">
            عرض وإدارة جميع المواد الدراسية في المنصة
          </p>
        </div>
        <Button asChild>
          <a href="/admin/subjects/create">
            <Plus className="ml-2 size-4" />
            إضافة مادة
          </a>
        </Button>
      </div>

      {/* Subjects Grid */}
      {loading ? (
        <div className="flex items-center justify-center py-8">
          <div className="text-muted-foreground">جاري التحميل...</div>
        </div>
      ) : subjects.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <BookOpen className="size-12 text-muted-foreground mb-4" />
            <p className="text-muted-foreground mb-4">لا يوجد مواد دراسية</p>
            <Button asChild>
              <a href="/admin/subjects/create">
                <Plus className="ml-2 size-4" />
                إضافة مادة جديدة
              </a>
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {subjects.map((subject) => (
            <Card key={subject.id} className="overflow-hidden">
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div
                      className="size-12 rounded-lg flex items-center justify-center text-2xl"
                      style={{ backgroundColor: subject.color + "20" }}
                    >
                      {subject.icon}
                    </div>
                    <div>
                      <CardTitle className="text-lg">{subject.name}</CardTitle>
                    </div>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground mb-4 line-clamp-2">
                  {subject.description}
                </p>
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    className="flex-1"
                    onClick={() => router.push(`/admin/subjects/${subject.id}/edit`)}
                  >
                    <Edit className="size-4 ml-1" />
                    تعديل
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setDeleteDialog({
                      open: true,
                      subjectId: subject.id,
                      subjectName: subject.name,
                    })}
                  >
                    <Trash2 className="size-4 text-red-600" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Delete Confirmation Dialog */}
      <Dialog open={deleteDialog.open} onOpenChange={(open) => setDeleteDialog({ ...deleteDialog, open })}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>تأكيد الحذف</DialogTitle>
            <DialogDescription>
              هل أنت متأكد من حذف المادة "{deleteDialog.subjectName}"؟ هذا الإجراء لا يمكن التراجع عنه.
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