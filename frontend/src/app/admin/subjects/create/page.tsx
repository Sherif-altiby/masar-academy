"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Save } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { createSubject } from "@/lib/admin-api";

export default function CreateSubjectPage() {
  const router = useRouter();
  const [loading, setLoading] = React.useState(false);
  const [formData, setFormData] = React.useState({
    name: "",
    icon: "",
    description: "",
    imageUrl: "",
    color: "",
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      await createSubject(formData);
      toast.success("تم إنشاء المادة الدراسية بنجاح");
      router.push("/admin/subjects");
    } catch (error) {
      console.error("Failed to create subject:", error);
      toast.error("فشل في إنشاء المادة الدراسية");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold font-display">إضافة مادة دراسية جديدة</h1>
          <p className="text-muted-foreground mt-1">
            إضافة مادة جديدة مع الأيقونة واللون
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
                <Label htmlFor="name">اسم المادة *</Label>
                <Input
                  id="name"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="icon">الأيقونة (emoji) *</Label>
                <Input
                  id="icon"
                  value={formData.icon}
                  onChange={(e) => setFormData({ ...formData, icon: e.target.value })}
                  placeholder="📚"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="color">اللون (hex) *</Label>
                <Input
                  id="color"
                  value={formData.color}
                  onChange={(e) => setFormData({ ...formData, color: e.target.value })}
                  placeholder="#3B82F6"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="imageUrl">رابط الصورة *</Label>
                <Input
                  id="imageUrl"
                  value={formData.imageUrl}
                  onChange={(e) => setFormData({ ...formData, imageUrl: e.target.value })}
                  placeholder="https://example.com/subject.jpg"
                  required
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="description">الوصف *</Label>
              <Textarea
                id="description"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                rows={4}
                required
              />
            </div>

            {/* Preview */}
            {(formData.name || formData.icon || formData.color) && (
              <div className="border rounded-lg p-4 bg-muted/50">
                <p className="text-sm font-medium mb-2">معاينة</p>
                <div className="flex items-center gap-3">
                  <div
                    className="size-12 rounded-lg flex items-center justify-center text-2xl"
                    style={{ backgroundColor: formData.color + "20" }}
                  >
                    {formData.icon || "📚"}
                  </div>
                  <div>
                    <p className="font-semibold">{formData.name || "اسم المادة"}</p>
                    <p className="text-sm text-muted-foreground">
                      {formData.description || "وصف المادة"}
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* Submit Button */}
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => router.back()}>
                إلغاء
              </Button>
              <Button type="submit" disabled={loading}>
                <Save className="ml-2 size-4" />
                {loading ? "جاري الحفظ..." : "حفظ"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}