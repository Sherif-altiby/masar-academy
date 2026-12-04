"use client";

import * as React from "react";
import Link from "next/link";
import { ExternalLink, Loader2, Save, UserCog } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { ImageUploadField } from "@/components/shared/image-upload-field";
import { useMyTeacherProfile, useUpdateTeacherProfile } from "@/hooks/use-teacher-console";
import { ApiSocialLinks, ApiTeacherProfile } from "@/lib/api-types";
import { getApiErrorMessage } from "@/lib/get-api-error-message";

const SOCIAL_FIELDS: { key: keyof ApiSocialLinks; label: string; placeholder: string }[] = [
  { key: "facebook", label: "فيسبوك", placeholder: "https://facebook.com/..." },
  { key: "youtube", label: "يوتيوب", placeholder: "https://youtube.com/@..." },
  { key: "instagram", label: "إنستجرام", placeholder: "https://instagram.com/..." },
  { key: "tiktok", label: "تيك توك", placeholder: "https://tiktok.com/@..." },
  { key: "x", label: "X (تويتر)", placeholder: "https://x.com/..." },
  { key: "linkedin", label: "لينكدإن", placeholder: "https://linkedin.com/in/..." },
  { key: "telegram", label: "تيليجرام", placeholder: "https://t.me/..." },
  { key: "whatsapp", label: "واتساب", placeholder: "01xxxxxxxxx أو رابط wa.me" },
  { key: "website", label: "الموقع الشخصي", placeholder: "https://..." },
];

function ProfileForm({ profile }: { profile: ApiTeacherProfile }) {
  const update = useUpdateTeacherProfile();
  const [fullName, setFullName] = React.useState(profile.fullName);
  const [phone, setPhone] = React.useState(profile.phone);
  const [email, setEmail] = React.useState(profile.email ?? "");
  const [title, setTitle] = React.useState(profile.title);
  const [yearsExperience, setYearsExperience] = React.useState(String(profile.yearsExperience));
  const [about, setAbout] = React.useState(profile.about);
  const [education, setEducation] = React.useState(profile.education);
  const [avatarUrl, setAvatarUrl] = React.useState<string | null>(profile.avatarUrl);
  const [social, setSocial] = React.useState<ApiSocialLinks>(profile.socialLinks ?? {});

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    try {
      await update.mutateAsync({
        fullName: fullName.trim(),
        phone: phone.trim(),
        email: email.trim(),
        title: title.trim(),
        yearsExperience: Number(yearsExperience) || 0,
        about: about.trim(),
        education: education.trim(),
        avatarUrl,
        socialLinks: Object.fromEntries(
          SOCIAL_FIELDS.map(({ key }) => [key, (social[key] ?? "").trim()])
        ) as ApiSocialLinks,
      });
      toast.success("تم حفظ ملفك الشخصي");
    } catch (error) {
      toast.error(getApiErrorMessage(error, "تعذّر حفظ الملف الشخصي"));
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="text-base">البيانات الأساسية</CardTitle>
          <CardDescription>تُستخدم في تسجيل الدخول وتظهر للطلاب في صفحتك.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
            <ImageUploadField
              folder="avatars"
              aspect="square"
              label="صورتك"
              value={avatarUrl}
              onChange={setAvatarUrl}
            />
            <div className="grid flex-1 gap-4 sm:grid-cols-2">
              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="fullName">الاسم</Label>
                <Input id="fullName" required value={fullName} onChange={(e) => setFullName(e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="phone">رقم الهاتف (للدخول)</Label>
                <Input id="phone" dir="ltr" required value={phone} onChange={(e) => setPhone(e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="email">البريد الإلكتروني (اختياري)</Label>
                <Input id="email" dir="ltr" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
              </div>
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-[1fr_10rem]">
            <div className="space-y-2">
              <Label htmlFor="title">اللقب المهني</Label>
              <Input
                id="title"
                placeholder="مثال: مدرس أول رياضيات"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="years">سنوات الخبرة</Label>
              <Input
                id="years"
                type="number"
                min={0}
                value={yearsExperience}
                onChange={(e) => setYearsExperience(e.target.value)}
              />
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">نبذة عنك ومؤهلاتك</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="about">نبذة عنك</Label>
            <Textarea
              id="about"
              className="min-h-28"
              placeholder="عرّف الطلاب بنفسك وبطريقتك في التدريس"
              value={about}
              onChange={(e) => setAbout(e.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="education">المؤهلات الدراسية</Label>
            <Textarea
              id="education"
              className="min-h-24"
              placeholder="مثال: بكالوريوس العلوم والتربية - جامعة القاهرة"
              value={education}
              onChange={(e) => setEducation(e.target.value)}
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">روابط التواصل الاجتماعي</CardTitle>
          <CardDescription>اترك الحقل فارغًا لإخفائه.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          {SOCIAL_FIELDS.map((field) => (
            <div key={field.key} className="space-y-2">
              <Label htmlFor={`social-${field.key}`}>{field.label}</Label>
              <Input
                id={`social-${field.key}`}
                dir="ltr"
                placeholder={field.placeholder}
                value={social[field.key] ?? ""}
                onChange={(e) => setSocial((prev) => ({ ...prev, [field.key]: e.target.value }))}
              />
            </div>
          ))}
        </CardContent>
      </Card>

      <Button type="submit" size="lg" className="w-full" disabled={update.isPending}>
        {update.isPending ? <Loader2 className="animate-spin" /> : <Save />} حفظ الملف الشخصي
      </Button>
    </form>
  );
}

export default function TeacherProfilePage() {
  const { data: profile, isLoading } = useMyTeacherProfile();

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-primary">الإعدادات</p>
          <h1 className="mt-1 flex items-center gap-2 font-display text-2xl font-semibold tracking-tight sm:text-3xl">
            <UserCog className="size-6 text-primary" /> ملفي الشخصي
          </h1>
        </div>
        {profile && (
          <Button variant="outline" asChild>
            <Link href={`/teachers/${profile.slug}`} target="_blank">
              <ExternalLink /> عرض صفحتي العامة
            </Link>
          </Button>
        )}
      </div>

      {isLoading || !profile ? (
        <div className="flex min-h-[40vh] items-center justify-center">
          <Loader2 className="size-6 animate-spin text-muted-foreground" />
        </div>
      ) : (
        <ProfileForm profile={profile} />
      )}
    </div>
  );
}
