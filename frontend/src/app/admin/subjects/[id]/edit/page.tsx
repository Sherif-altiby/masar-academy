"use client";

import * as React from "react";
import { useRouter, useParams } from "next/navigation";
import { ArrowRight, Save } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { listSubjects, updateSubject } from "@/lib/admin-api";
import { type ApiAdminSubject } from "@/lib/api-types";

export default function EditSubjectPage() {
  const router = useRouter();
  const params = useParams();
  const subjectId = params.id as string;
  const [loading, setLoading] = React.useState(true);
  const [saving, setSaving] = React.useState(false);
  const [subject, setSubject] = React.useState<ApiAdminSubject | null>(null);
  const [formData, setFormData] = React.useState({
    name: "",
    icon: "",
    description: "",
    imageUrl: "",
    color: "",
  });

  React.useEffect(() => {
    async function loadSubject() {
      try {
        const response = await listSubjects();
        const foundSubject = response.subjects.find((s) => s.id === subjectId);
        if (foundSubject) {
          setSubject(foundSubject);
          setFormData({
            name: foundSubject.name,
            icon: foundSubject.icon,
            description: foundSubject.description,
            imageUrl: foundSubject.imageUrl,
            color: foundSubject.color,
          });
        } else {
          toast.error("المادة الدراسية غير موجودة");
          router.push("/admin/subjects");
        }
      } catch (error) {
        console.error("Failed to load subject:", error);
        toast.error("فشل في تحميل المادة الدراسية");
      } finally {
        setLoading(false);
      }
    }
    loadSubject();
  }, [subjectId, router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);

    try {
      const updateData = Object.fromEntries(
        Object.entries(formData).filter(([_, value]) => value !== "")
      );

      await updateSubject(subjectId, updateData);
      toast.success("تم تحديث المادة الدراسية بنجاح");
      router.push("/admin/subjects");
    } catch (error) {
      console.error("Failed to update subject:", error);
      toast.error("فشل في تحديث المادة الدراسية");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-8">
        <div className="text-muted-foreground">جاري التحميل...</div>
      </div>
    );
  }

  if (!subject) {
    return null;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold font-display">تعديل المادة الدراسية</h1>
          <p className="text-muted-foreground mt-1">
            تعديل بيانات المادة الدراسية
          </p>
        </div>
        <Button variant="outline" onClick={() => router.back()}>
          <ArrowRight className="ml-2 size-4" />
          رجوع
        </Button>
      </div>

      {/* Form */}
      <Card>
        <CardHeader>
          <CardTitle>بيانات المادة الدراسية</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="name">اسم المادة</Label>
                <Input
                  id="name"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder={subject.name}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="icon">الأيقونة (emoji)</Label>
                <Input
                  id="icon"
                  value={formData.icon}
                  onChange={(e) => setFormData({ ...formData, icon: e.target.value })}
                  placeholder={subject.icon}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="color">اللون (hex)</Label>
                <Input
                  id="color"
                  value={formData.color}
                  onChange={(e) => setFormData({ ...formData, color: e.target.value })}
                  placeholder={subject.color}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="imageUrl">رابط الصورة</Label>
                <Input
                  id="imageUrl"
                  value={formData.imageUrl}
                  onChange={(e) => setFormData({ ...formData, imageUrl: e.target.value })}
                  placeholder={subject.imageUrl}
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="description">الوصف</Label>
              <Textarea
                id="description"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                rows={4}
                placeholder={subject.description}
              />
            </div>

            {/* Preview */}
            <div className="border rounded-lg p-4 bg-muted/50">
              <p className="text-sm font-medium mb-2">معاينة</p>
              <div className="flex items-center gap-3">
                <div
                  className="size-12 rounded-lg flex items-center justify-center text-2xl"
                  style={{ backgroundColor: (formData.color || subject.color) + "20" }}
                >
                  {formData.icon || subject.icon}
                </div>
                <div>
                  <p className="font-semibold">{formData.name || subject.name}</p>
                  <p className="text-sm text-muted-foreground">
                    {formData.description || subject.description}
                  </p>
                </div>
              </div>
            </div>

            {/* Submit Button */}
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => router.back()}>
                إلغاء
              </Button>
              <Button type="submit" disabled={saving}>
                <Save className="ml-2 size-4" />
                {saving ? "جاري الحفظ..." : "حفظ التغييرات"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}