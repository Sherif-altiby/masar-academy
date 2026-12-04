"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Check, Copy, Loader2, Save } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createTeacher } from "@/lib/admin-api";
import { getApiErrorMessage } from "@/lib/get-api-error-message";

export default function CreateTeacherPage() {
  const router = useRouter();
  const [fullName, setFullName] = React.useState("");
  const [phone, setPhone] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [loading, setLoading] = React.useState(false);
  const [created, setCreated] = React.useState<{ name: string; login: string; password: string } | null>(null);
  const [copied, setCopied] = React.useState(false);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setLoading(true);
    try {
      const result = await createTeacher({
        fullName: fullName.trim(),
        phone: phone.trim(),
        password: password.trim() || undefined,
      });
      setCreated({ name: fullName.trim(), ...result.credentials });
      toast.success("تم إنشاء حساب المدرس");
    } catch (error) {
      toast.error(getApiErrorMessage(error, "تعذّر إنشاء المدرس"));
    } finally {
      setLoading(false);
    }
  }

  async function copyCredentials() {
    if (!created) return;
    await navigator.clipboard.writeText(
      `منصة مسار — بيانات دخول المدرس\nالاسم: ${created.name}\nرقم الهاتف: ${created.login}\nكلمة المرور: ${created.password}`
    );
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="mx-auto max-w-xl space-y-6">
      <Link
        href="/admin/teachers"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"
      >
        <ArrowRight className="size-4" /> المدرسون
      </Link>

      <div>
        <h1 className="text-3xl font-bold">إضافة مدرس جديد</h1>
        <p className="mt-1 text-muted-foreground">
          يكفي الاسم ورقم الهاتف. يدخل المدرس برقم هاتفه ويكمل بقية بياناته (النبذة، المؤهلات،
          روابط التواصل، المواد) من لوحة التحكم الخاصة به.
        </p>
      </div>

      {created ? (
        <Card className="border-primary/40">
          <CardHeader>
            <CardTitle className="text-base">تم إنشاء الحساب ✅</CardTitle>
            <CardDescription>
              أرسل بيانات الدخول للمدرس. لن تظهر كلمة المرور مرة أخرى (يمكنك إعادة تعيينها لاحقًا).
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2 rounded-lg bg-muted p-4 text-sm">
              <p>
                الاسم: <span className="font-semibold">{created.name}</span>
              </p>
              <p>
                رقم الهاتف: <span className="font-mono font-semibold" dir="ltr">{created.login}</span>
              </p>
              <p>
                كلمة المرور: <span className="font-mono font-semibold" dir="ltr">{created.password}</span>
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button onClick={copyCredentials}>
                {copied ? <Check /> : <Copy />} نسخ البيانات
              </Button>
              <Button
                variant="outline"
                onClick={() => {
                  setCreated(null);
                  setFullName("");
                  setPhone("");
                  setPassword("");
                }}
              >
                إضافة مدرس آخر
              </Button>
              <Button variant="ghost" onClick={() => router.push("/admin/teachers")}>
                العودة للقائمة
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">بيانات المدرس</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="fullName">الاسم *</Label>
                <Input
                  id="fullName"
                  required
                  minLength={2}
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="أ. أحمد محمد"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="phone">رقم الهاتف *</Label>
                <Input
                  id="phone"
                  required
                  dir="ltr"
                  inputMode="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="01xxxxxxxxx"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="password">كلمة المرور (اختياري)</Label>
                <Input
                  id="password"
                  dir="ltr"
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="اتركها فارغة لإنشاء كلمة مرور تلقائيًا"
                />
              </div>
              <Button type="submit" className="w-full" disabled={loading}>
                {loading ? <Loader2 className="animate-spin" /> : <Save />} إنشاء المدرس
              </Button>
            </form>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
