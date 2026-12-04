"use client";

import * as React from "react";
import Link from "next/link";
import { Loader2, Save } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ImageUploadField } from "@/components/shared/image-upload-field";
import { useLevels } from "@/hooks/use-levels";
import { CreateCoursePayload, useMySubjects } from "@/hooks/use-teacher-console";
import { getApiErrorMessage } from "@/lib/get-api-error-message";

export interface CourseFormValues {
  title: string;
  description: string;
  imageUrl: string | null;
  subjectId: string;
  levelId: string;
  isFree: boolean;
  price: string;
  discountPercent: string;
}

const EMPTY: CourseFormValues = {
  title: "",
  description: "",
  imageUrl: null,
  subjectId: "",
  levelId: "",
  isFree: true,
  price: "",
  discountPercent: "0",
};

export function CourseForm({
  initial,
  defaultSubjectId,
  submitLabel,
  submitting,
  onSubmit,
}: {
  initial?: Partial<CourseFormValues>;
  defaultSubjectId?: string;
  submitLabel: string;
  submitting: boolean;
  onSubmit: (payload: CreateCoursePayload) => Promise<void>;
}) {
  const { data: subjectsData } = useMySubjects();
  const { data: levels } = useLevels();
  const [values, setValues] = React.useState<CourseFormValues>({
    ...EMPTY,
    subjectId: defaultSubjectId ?? "",
    ...initial,
  });

  const usableSubjects = subjectsData?.usableSubjects ?? [];
  const price = Number(values.price) || 0;
  const discount = Math.min(Math.max(Number(values.discountPercent) || 0, 0), 100);
  const finalPrice = Math.round(price * (1 - discount / 100));

  function set<K extends keyof CourseFormValues>(key: K, value: CourseFormValues[K]) {
    setValues((prev) => ({ ...prev, [key]: value }));
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!values.imageUrl) return toast.error("أضف صورة للدورة");
    if (!values.subjectId) return toast.error("اختر المادة الدراسية");
    if (!values.levelId) return toast.error("اختر المرحلة الدراسية");
    if (!values.isFree && price <= 0) return toast.error("أدخل سعر الدورة");

    try {
      await onSubmit({
        title: values.title.trim(),
        description: values.description.trim(),
        imageUrl: values.imageUrl,
        subjectId: values.subjectId,
        levelId: values.levelId,
        isFree: values.isFree,
        price: values.isFree ? 0 : price,
        discountPercent: values.isFree ? 0 : discount,
      });
    } catch (error) {
      toast.error(getApiErrorMessage(error, "تعذّر حفظ الدورة"));
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div className="space-y-2">
        <Label htmlFor="title">عنوان الدورة</Label>
        <Input
          id="title"
          required
          minLength={3}
          placeholder="مثال: أساسيات الجبر"
          value={values.title}
          onChange={(e) => set("title", e.target.value)}
        />
      </div>

      <div className="space-y-2">
        <Label>صورة الدورة</Label>
        <ImageUploadField
          folder="courses"
          value={values.imageUrl}
          onChange={(url) => set("imageUrl", url)}
          label="ارفع صورة غلاف الدورة"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="description">وصف الدورة (اختياري)</Label>
        <Textarea
          id="description"
          className="min-h-24"
          placeholder="ماذا سيتعلم الطالب في هذه الدورة؟"
          value={values.description}
          onChange={(e) => set("description", e.target.value)}
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label>المادة الدراسية</Label>
          <Select value={values.subjectId} onValueChange={(v) => set("subjectId", v)}>
            <SelectTrigger className="w-full">
              <SelectValue placeholder="اختر المادة" />
            </SelectTrigger>
            <SelectContent>
              {usableSubjects.map((s) => (
                <SelectItem key={s.id} value={s.id}>
                  {s.name}
                  {!s.isOwn && " (عامة)"}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {subjectsData && subjectsData.subjects.length === 0 && (
            <p className="text-xs text-muted-foreground">
              لم تُنشئ موادك بعد.{" "}
              <Link href="/teacher/dashboard/subjects" className="font-medium text-primary underline">
                أضف مادة
              </Link>
            </p>
          )}
        </div>
        <div className="space-y-2">
          <Label>المرحلة الدراسية</Label>
          <Select value={values.levelId} onValueChange={(v) => set("levelId", v)}>
            <SelectTrigger className="w-full">
              <SelectValue placeholder="اختر المرحلة" />
            </SelectTrigger>
            <SelectContent>
              {(levels ?? []).map((level) => (
                <SelectItem key={level.id} value={level.id}>
                  {level.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="space-y-2">
        <Label>نوع الدورة</Label>
        <RadioGroup
          value={values.isFree ? "free" : "paid"}
          onValueChange={(v) => set("isFree", v === "free")}
          className="grid grid-cols-2 gap-3"
        >
          {[
            { value: "free", label: "مجانية" },
            { value: "paid", label: "مدفوعة" },
          ].map((option) => (
            <Label
              key={option.value}
              htmlFor={`pricing-${option.value}`}
              className="flex cursor-pointer items-center gap-2 rounded-lg border p-3 has-[[data-state=checked]]:border-primary has-[[data-state=checked]]:bg-primary/5"
            >
              <RadioGroupItem value={option.value} id={`pricing-${option.value}`} />
              {option.label}
            </Label>
          ))}
        </RadioGroup>
      </div>

      {!values.isFree && (
        <div className="grid gap-4 rounded-lg border p-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="price">السعر (جنيه)</Label>
            <Input
              id="price"
              type="number"
              min={1}
              className="text-right"
              placeholder="200"
              value={values.price}
              onChange={(e) => set("price", e.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="discount">الخصم (%)</Label>
            <Input
              id="discount"
              type="number"
              min={0}
              max={100}
              className="text-right"
              value={values.discountPercent}
              onChange={(e) => set("discountPercent", e.target.value)}
            />
          </div>
          {price > 0 && (
            <p className="text-sm text-muted-foreground sm:col-span-2">
              السعر النهائي للطالب:{" "}
              <span className="font-semibold text-foreground">{finalPrice} جنيه</span>
              {discount > 0 && (
                <span className="ms-2 line-through">{price} جنيه</span>
              )}
            </p>
          )}
        </div>
      )}

      <Button type="submit" className="w-full" disabled={submitting}>
        {submitting ? <Loader2 className="animate-spin" /> : <Save />}
        {submitLabel}
      </Button>
    </form>
  );
}
