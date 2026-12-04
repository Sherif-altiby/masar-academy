"use client";

import * as React from "react";
import { FileText, Loader2, Paperclip, Pencil, PlusCircle, Trash2, X } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useDeleteNote, useSaveNote } from "@/hooks/use-teacher-console";
import { ApiLessonNote } from "@/lib/api-types";
import { getApiErrorMessage } from "@/lib/get-api-error-message";

const MAX_NOTE_FILE = 50 * 1024 * 1024;

export function formatFileSize(bytes: number | null | undefined) {
  if (!bytes) return "";
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function NoteEditor({
  note,
  saving,
  onCancel,
  onSave,
}: {
  note?: ApiLessonNote;
  saving: boolean;
  onCancel: () => void;
  onSave: (values: { title: string; content: string; file: File | null }) => Promise<void>;
}) {
  const [title, setTitle] = React.useState(note?.title ?? "");
  const [content, setContent] = React.useState(note?.content ?? "");
  const [file, setFile] = React.useState<File | null>(null);
  const fileRef = React.useRef<HTMLInputElement>(null);

  return (
    <form
      className="space-y-3 rounded-lg border bg-muted/30 p-4"
      onSubmit={async (e) => {
        e.preventDefault();
        if (!content.trim() && !file && !note?.fileUrl) {
          toast.error("أضف نص الملاحظة أو ملفًا مرفقًا");
          return;
        }
        await onSave({ title, content, file });
      }}
    >
      <div className="space-y-1.5">
        <Label>عنوان الملاحظة</Label>
        <Input required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="مثال: ملخص القوانين" />
      </div>
      <div className="space-y-1.5">
        <Label>المحتوى (اختياري)</Label>
        <Textarea className="min-h-24" value={content} onChange={(e) => setContent(e.target.value)} />
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <input
          ref={fileRef}
          type="file"
          className="hidden"
          accept=".pdf,image/*,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.zip"
          onChange={(e) => {
            const picked = e.target.files?.[0] ?? null;
            if (picked && picked.size > MAX_NOTE_FILE) {
              toast.error("الحد الأقصى لحجم الملف 50 ميجابايت");
              return;
            }
            setFile(picked);
            e.target.value = "";
          }}
        />
        <Button type="button" size="sm" variant="outline" onClick={() => fileRef.current?.click()}>
          <Paperclip /> {note?.fileUrl || file ? "استبدال الملف" : "إرفاق ملف"}
        </Button>
        {(file || note?.fileName) && (
          <span className="text-xs text-muted-foreground">{file?.name ?? note?.fileName}</span>
        )}
      </div>
      <div className="flex gap-2">
        <Button type="submit" size="sm" disabled={saving}>
          {saving && <Loader2 className="animate-spin" />} حفظ الملاحظة
        </Button>
        <Button type="button" size="sm" variant="ghost" onClick={onCancel}>
          <X /> إلغاء
        </Button>
      </div>
    </form>
  );
}

export function NotesManager({
  lessonId,
  courseSlug,
  notes,
}: {
  lessonId: string;
  courseSlug: string;
  notes: ApiLessonNote[];
}) {
  const saveNote = useSaveNote(lessonId, courseSlug);
  const deleteNote = useDeleteNote(lessonId, courseSlug);
  const [editing, setEditing] = React.useState<string | "new" | null>(null);

  async function handleSave(noteId: string | undefined, values: { title: string; content: string; file: File | null }) {
    try {
      await saveNote.mutateAsync({ noteId, ...values });
      toast.success("تم حفظ الملاحظة");
      setEditing(null);
    } catch (error) {
      toast.error(getApiErrorMessage(error, "تعذّر حفظ الملاحظة"));
    }
  }

  async function handleDelete(noteId: string) {
    if (!window.confirm("حذف هذه الملاحظة؟")) return;
    try {
      await deleteNote.mutateAsync(noteId);
      toast.success("تم حذف الملاحظة");
    } catch (error) {
      toast.error(getApiErrorMessage(error, "تعذّر حذف الملاحظة"));
    }
  }

  return (
    <div className="space-y-3">
      {notes.length === 0 && editing !== "new" && (
        <p className="text-sm text-muted-foreground">لا توجد ملاحظات لهذا الدرس بعد.</p>
      )}

      {notes.map((note) =>
        editing === note.id ? (
          <NoteEditor
            key={note.id}
            note={note}
            saving={saveNote.isPending}
            onCancel={() => setEditing(null)}
            onSave={(values) => handleSave(note.id, values)}
          />
        ) : (
          <Card key={note.id} className="gap-2 p-4">
            <div className="flex items-start gap-3">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <FileText className="size-4" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="font-medium">{note.title}</p>
                {note.content && (
                  <p className="mt-1 whitespace-pre-line text-sm text-muted-foreground">{note.content}</p>
                )}
                {note.fileUrl && (
                  <a
                    href={note.fileUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-2 inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline"
                  >
                    <Paperclip className="size-3.5" /> {note.fileName ?? "الملف المرفق"}
                    <span className="text-xs text-muted-foreground">{formatFileSize(note.fileSize)}</span>
                  </a>
                )}
              </div>
              <div className="flex gap-1">
                <Button size="icon" variant="ghost" onClick={() => setEditing(note.id)} aria-label="تعديل">
                  <Pencil />
                </Button>
                <Button
                  size="icon"
                  variant="ghost"
                  className="text-destructive"
                  onClick={() => handleDelete(note.id)}
                  disabled={deleteNote.isPending}
                  aria-label="حذف"
                >
                  <Trash2 />
                </Button>
              </div>
            </div>
          </Card>
        )
      )}

      {editing === "new" ? (
        <NoteEditor
          saving={saveNote.isPending}
          onCancel={() => setEditing(null)}
          onSave={(values) => handleSave(undefined, values)}
        />
      ) : (
        <Button variant="outline" className="w-full" onClick={() => setEditing("new")}>
          <PlusCircle /> إضافة ملاحظة
        </Button>
      )}
    </div>
  );
}
