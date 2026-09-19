"use client";

import * as React from "react";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Save } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { createTeacher, listSubjects } from "@/lib/admin-api";
import { type ApiAdminSubject } from "@/lib/api-types";

export default function CreateTeacherPage() {
  const router = useRouter();
  const [loading, setLoading] = React.useState(false);
  const [subjects, setSubjects] = React.useState<ApiAdminSubject[]>([]);
  const [formData, setFormData] = useState({
    // Account info
    fullName: "",
    email: "",
    password: "",
    phone: "",
    // Profile info
    subjectId: "",
    title: "",
    avatarUrl: "",
    yearsExperience: 0,
    about: "",
    credentials: "",
    slug: "",
  });

  React.useEffect(() => {
    async function loadSubjects() {
      try {
        const response = await listSubjects();
        setSubjects(response.subjects);
      } catch (error) {
        console.error("Failed to load subjects:", error);
        toast.error("فشل في تحميل المواد الدراسية");
      }
    }
    loadSubjects();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const credentialsArray = formData.credentials
        .split(",")
        .map((c) => c.trim())
        .filter((c) => c.length > 0);

      await createTeacher({
        fullName: formData.fullName,
        email: formData.email,
        password: formData.password,
        phone: formData.phone,
        subjectId: formData.subjectId,
        title: formData.title,
        avatarUrl: formData.avatarUrl,
        yearsExperience: formData.yearsExperience,
        about: formData.about,
        credentials: credentialsArray,
        slug: formData.slug || undefined,
      });

      toast.success("تم إنشاء المدرّس بنجاح");
      router.push("/admin/teachers");
    } catch (error) {
      console.error("Failed to create teacher:", error);
      toast.error("فشل في إنشاء المدرّس");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold font-display">إضافة مدرّس جديد</h1>
          <p className="text-muted-foreground mt-1">
            إنشاء حساب مدرّس وربطه بمادة دراسية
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
          <CardTitle>بيانات المدرّس</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Account Information */}
            <div className="space-y-4">
              <h3 className="font-semibold">معلومات الحساب</h3>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="fullName">الاسم الكامل *</Label>
                  <Input
                    id="fullName"
                    value={formData.fullName}
                    onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="email">البريد الإلكتروني *</Label>
                  <Input
                    id="email"
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="password">كلمة المرور *</Label>
                  <Input
                    id="password"
                    type="password"
                    value={formData.password}
                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                    required
                    minLength={8}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="phone">رقم الهاتف *</Label>
                  <Input
                    id="phone"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    required
                  />
                </div>
              </div>
            </div>

            {/* Profile Information */}
            <div className="space-y-4">
              <h3 className="font-semibold">معلومات الملف الشخصي</h3>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="subjectId">المادة الدراسية *</Label>
                  <Select
                    value={formData.subjectId}
                    onValueChange={(value) => setFormData({ ...formData, subjectId: value })}
                    required
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="اختر المادة" />
                    </SelectTrigger>
                    <SelectContent>
                      {subjects.map((subject) => (
                        <SelectItem key={subject.id} value={subject.id}>
                          {subject.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="title">اللقب الأكاديمي *</Label>
                  <Input
                    id="title"
                    value={formData.title}
                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                    placeholder="مثال: د.، أ.د."
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="avatarUrl">رابط الصورة الشخصية *</Label>
                  <Input
                    id="avatarUrl"
                    value={formData.avatarUrl}
                    onChange={(e) => setFormData({ ...formData, avatarUrl: e.target.value })}
                    placeholder="https://example.com/avatar.jpg"
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="yearsExperience">سنوات الخبرة</Label>
                  <Input
                    id="yearsExperience"
                    type="number"
                    value={formData.yearsExperience}
                    onChange={(e) => setFormData({ ...formData, yearsExperience: parseInt(e.target.value) || 0 })}
                    min={0}
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="about">نبذة عن المدرّس *</Label>
                <Textarea
                  id="about"
                  value={formData.about}
                  onChange={(e) => setFormData({ ...formData, about: e.target.value })}
                  rows={4}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="credentials">المؤهلات (مفصولة بفواصل)</Label>
                <Input
                  id="credentials"
                  value={formData.credentials}
                  onChange={(e) => setFormData({ ...formData, credentials: e.target.value })}
                  placeholder="مثال: بكالوريوس، ماجستير، دكتوراه"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="slug">الرابط المختصر (اختياري)</Label>
                <Input
                  id="slug"
                  value={formData.slug}
                  onChange={(e) => setFormData({ ...formData, slug: e.target.value })}
                  placeholder="teacher-name"
                  pattern="^[\p{L}\p{N}]+(?:-[\p{L}\p{N}]+)*$"
                />
                <p className="text-xs text-muted-foreground">
                  سيتم إنشاء رابط تلقائي إذا لم يتم تحديده
                </p>
              </div>
            </div>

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