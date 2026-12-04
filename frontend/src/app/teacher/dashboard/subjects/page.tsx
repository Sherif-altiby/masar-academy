"use client";

import * as React from "react";
import Link from "next/link";
import { BookOpen, Layers, Loader2, Pencil, PlusCircle, Trash2 } from "lucide-react";
import { toast } from "sonner";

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
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { ImageUploadField } from "@/components/shared/image-upload-field";
import { useDeleteSubject, useMySubjects, useSaveSubject } from "@/hooks/use-teacher-console";
import { ApiTeacherSubject } from "@/lib/api-types";
import { getApiErrorMessage } from "@/lib/get-api-error-message";

function SubjectDialog({
  open,
  subject,
  onOpenChange,
}: {
  open: boolean;
  subject: ApiTeacherSubject | null;
  onOpenChange: (open: boolean) => void;
}) {
  const save = useSaveSubject();
  const [name, setName] = React.useState("");
  const [description, setDescription] = React.useState("");
  const [imageUrl, setImageUrl] = React.useState<string | null>(null);

  // Reset the form whenever the dialog opens (or switches subject) — done during
  // render instead of in an effect, per React's "adjusting state on prop change".
  const formKey = open ? (subject?.id ?? "new") : null;
  const [prevKey, setPrevKey] = React.useState<string | null>(null);
  if (formKey !== prevKey) {
    setPrevKey(formKey);
    if (formKey) {
      setName(subject?.name ?? "");
      setDescription(subject?.description ?? "");
      setImageUrl(subject?.imageUrl ?? null);
    }
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!imageUrl) {
      toast.error("أضف صورة للمادة");
      return;
    }
    try {
      await save.mutateAsync({ id: subject?.id, name: name.trim(), imageUrl, description });
      toast.success(subject ? "تم تحديث المادة" : "تمت إضافة المادة");
      onOpenChange(false);
    } catch (error) {
      toast.error(getApiErrorMessage(error, "تعذّر حفظ المادة"));
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{subject ? "تعديل المادة" : "مادة جديدة"}</DialogTitle>
          <DialogDescription>عنوان المادة وصورتها يظهران للطلاب في صفحتك.</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="subject-name">عنوان المادة</Label>
            <Input
              id="subject-name"
              required
              minLength={2}
              placeholder="مثال: الفيزياء"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label>صورة المادة</Label>
            <ImageUploadField folder="subjects" value={imageUrl} onChange={setImageUrl} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="subject-description">وصف مختصر (اختياري)</Label>
            <Textarea
              id="subject-description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>
          <Button type="submit" className="w-full" disabled={save.isPending}>
            {save.isPending && <Loader2 className="animate-spin" />}
            {subject ? "حفظ التعديلات" : "إضافة المادة"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export default function TeacherSubjectsPage() {
  const { data, isLoading } = useMySubjects();
  const deleteSubject = useDeleteSubject();
  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<ApiTeacherSubject | null>(null);

  function openNew() {
    setEditing(null);
    setDialogOpen(true);
  }

  async function handleDelete(subject: ApiTeacherSubject) {
    if (!window.confirm(`حذف مادة "${subject.name}"؟`)) return;
    try {
      await deleteSubject.mutateAsync(subject.id);
      toast.success("تم حذف المادة");
    } catch (error) {
      toast.error(getApiErrorMessage(error, "تعذّر حذف المادة"));
    }
  }

  const subjects = data?.subjects ?? [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-primary">المواد الدراسية</p>
          <h1 className="mt-1 flex items-center gap-2 font-display text-2xl font-semibold tracking-tight sm:text-3xl">
            <Layers className="size-6 text-primary" /> موادي
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            يمكنك تدريس أكثر من مادة. أضف الدورات داخل كل مادة.
          </p>
        </div>
        <Button onClick={openNew}>
          <PlusCircle /> مادة جديدة
        </Button>
      </div>

      {isLoading ? (
        <div className="flex min-h-[30vh] items-center justify-center">
          <Loader2 className="size-6 animate-spin text-muted-foreground" />
        </div>
      ) : subjects.length === 0 ? (
        <div className="rounded-xl border border-dashed py-16 text-center">
          <p className="font-medium">لم تُضف أي مادة بعد</p>
          <Button className="mt-4" onClick={openNew}>
            <PlusCircle /> أضف أول مادة
          </Button>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {subjects.map((subject) => (
            <Card key={subject.id} className="gap-0 overflow-hidden p-0">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={subject.imageUrl} alt={subject.name} className="aspect-video w-full object-cover" />
              <div className="space-y-3 p-4">
                <div>
                  <p className="font-semibold">{subject.name}</p>
                  {subject.description && (
                    <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{subject.description}</p>
                  )}
                  <p className="mt-1 text-xs text-muted-foreground">{subject.courseCount} دورة</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button size="sm" variant="outline" asChild>
                    <Link href={`/teacher/dashboard/courses?subject=${subject.id}`}>
                      <BookOpen /> الدورات
                    </Link>
                  </Button>
                  <Button size="sm" variant="outline" asChild>
                    <Link href={`/teacher/dashboard/courses/new?subject=${subject.id}`}>
                      <PlusCircle /> دورة
                    </Link>
                  </Button>
                  <Button
                    size="icon"
                    variant="ghost"
                    aria-label="تعديل"
                    onClick={() => {
                      setEditing(subject);
                      setDialogOpen(true);
                    }}
                  >
                    <Pencil />
                  </Button>
                  <Button
                    size="icon"
                    variant="ghost"
                    className="text-destructive"
                    aria-label="حذف"
                    disabled={deleteSubject.isPending}
                    onClick={() => handleDelete(subject)}
                  >
                    <Trash2 />
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      <SubjectDialog open={dialogOpen} subject={editing} onOpenChange={setDialogOpen} />
    </div>
  );
}
