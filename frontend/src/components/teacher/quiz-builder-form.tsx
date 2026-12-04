"use client";

import * as React from "react";
import { Clock, Image as ImageIcon, PlusCircle, Trash2, X } from "lucide-react";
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
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";
import { ApiCodeLanguage, ApiContentType, ApiTeacherQuizQuestion } from "@/lib/api-types";
import { UpsertQuizPayload } from "@/hooks/use-teacher-console";
import {
  CODE_LANGUAGES,
  CODE_LANGUAGE_LABELS,
  CONTENT_TYPE_LABELS,
  getContentDir,
  getContentFontClass,
} from "@/lib/quiz-content";

interface DraftOption {
  text: string;
  contentType: ApiContentType;
  imageFile: File | null;
  imagePreviewUrl: string | null;
  existingImageUrl?: string | null;
}

interface DraftQuestion {
  key: string;
  question: string;
  contentType: ApiContentType;
  codeLanguage: ApiCodeLanguage;
  imageFile: File | null;
  imagePreviewUrl: string | null;
  existingImageUrl?: string | null;
  options: DraftOption[];
  correctIndex: number;
}

const MIN_OPTIONS = 2;
const MAX_OPTIONS = 8;

let keyCounter = 0;
function nextKey() {
  keyCounter += 1;
  return `draft-${keyCounter}`;
}

function emptyOption(contentType: ApiContentType = "AR"): DraftOption {
  return { text: "", contentType, imageFile: null, imagePreviewUrl: null };
}

function emptyQuestion(): DraftQuestion {
  return {
    key: nextKey(),
    question: "",
    contentType: "AR",
    codeLanguage: "PYTHON",
    imageFile: null,
    imagePreviewUrl: null,
    options: [emptyOption(), emptyOption(), emptyOption(), emptyOption()],
    correctIndex: 0,
  };
}

function ContentTypeSelect({
  value,
  onChange,
  className,
}: {
  value: ApiContentType;
  onChange: (value: ApiContentType) => void;
  className?: string;
}) {
  return (
    <Select value={value} onValueChange={(v) => onChange(v as ApiContentType)}>
      <SelectTrigger size="sm" className={cn("w-28", className)}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {(Object.keys(CONTENT_TYPE_LABELS) as ApiContentType[]).map((type) => (
          <SelectItem key={type} value={type}>
            {CONTENT_TYPE_LABELS[type]}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

/** A small, controlled image picker used for both question and option images. */
function ImagePicker({
  previewUrl,
  onPick,
  onRemove,
  compact,
}: {
  previewUrl: string | null;
  onPick: (file: File) => void;
  onRemove: () => void;
  compact?: boolean;
}) {
  const inputRef = React.useRef<HTMLInputElement>(null);

  return (
    <div className="flex items-center gap-2">
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) onPick(file);
          e.target.value = "";
        }}
      />
      {previewUrl ? (
        <div className="flex items-center gap-2">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={previewUrl}
            alt=""
            className={cn("rounded-md border object-cover", compact ? "size-10" : "size-16")}
          />
          <Button type="button" variant="ghost" size="sm" onClick={onRemove}>
            <X /> إزالة
          </Button>
        </div>
      ) : (
        <Button type="button" variant="outline" size="sm" onClick={() => inputRef.current?.click()}>
          <ImageIcon /> {compact ? "صورة" : "إضافة صورة للسؤال"}
        </Button>
      )}
    </div>
  );
}

interface QuizBuilderFormProps {
  initialQuestions?: ApiTeacherQuizQuestion[];
  initialDurationMinutes?: number;
  initialTitle?: string;
  initialDescription?: string;
  /** Show title/description fields (standalone quizzes). */
  withDetails?: boolean;
  /** Extra content rendered before the submit button (e.g. lesson/course attachments). */
  children?: React.ReactNode;
  submitLabel?: string;
  uploadImage: (file: File) => Promise<string>;
  onSubmit: (payload: UpsertQuizPayload) => Promise<void>;
}

export function QuizBuilderForm({
  initialQuestions,
  initialDurationMinutes = 10,
  initialTitle = "",
  initialDescription = "",
  withDetails = false,
  children,
  submitLabel = "حفظ الاختبار",
  uploadImage,
  onSubmit,
}: QuizBuilderFormProps) {
  const [title, setTitle] = React.useState(initialTitle);
  const [description, setDescription] = React.useState(initialDescription);
  const [durationMinutes, setDurationMinutes] = React.useState(initialDurationMinutes);
  const [questions, setQuestions] = React.useState<DraftQuestion[]>(() => {
    if (initialQuestions && initialQuestions.length > 0) {
      return initialQuestions.map((q) => ({
        key: nextKey(),
        question: q.question,
        contentType: q.contentType ?? "AR",
        codeLanguage: q.codeLanguage ?? "PYTHON",
        imageFile: null,
        imagePreviewUrl: null,
        existingImageUrl: q.imageUrl,
        options: q.options.map((o) => ({
          text: o.text ?? "",
          contentType: o.contentType ?? "AR",
          imageFile: null,
          imagePreviewUrl: null,
          existingImageUrl: o.imageUrl,
        })),
        correctIndex: q.correctIndex,
      }));
    }
    return [emptyQuestion()];
  });
  const [submitting, setSubmitting] = React.useState(false);

  function updateQuestion(key: string, patch: Partial<DraftQuestion>) {
    setQuestions((prev) => prev.map((q) => (q.key === key ? { ...q, ...patch } : q)));
  }

  function updateOption(key: string, index: number, patch: Partial<DraftOption>) {
    setQuestions((prev) =>
      prev.map((q) =>
        q.key === key
          ? { ...q, options: q.options.map((o, i) => (i === index ? { ...o, ...patch } : o)) }
          : q
      )
    );
  }

  function addOption(key: string) {
    setQuestions((prev) =>
      prev.map((q) =>
        q.key === key && q.options.length < MAX_OPTIONS
          ? { ...q, options: [...q.options, emptyOption(q.contentType)] }
          : q
      )
    );
  }

  function removeOption(key: string, index: number) {
    setQuestions((prev) =>
      prev.map((q) => {
        if (q.key !== key || q.options.length <= MIN_OPTIONS) return q;
        const options = q.options.filter((_, i) => i !== index);
        let correctIndex = q.correctIndex;
        if (index === q.correctIndex) correctIndex = 0;
        else if (index < q.correctIndex) correctIndex -= 1;
        return { ...q, options, correctIndex };
      })
    );
  }

  function setQuestionContentType(key: string, contentType: ApiContentType) {
    // Switching the question type also switches options that still use the previous type.
    setQuestions((prev) =>
      prev.map((q) =>
        q.key === key
          ? {
              ...q,
              contentType,
              options: q.options.map((o) =>
                o.contentType === q.contentType && !o.text.trim() ? { ...o, contentType } : o
              ),
            }
          : q
      )
    );
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (withDetails && !title.trim()) {
      toast.error("أدخل عنوان الاختبار.");
      return;
    }
    const incomplete = questions.some((q) => {
      if (!q.question.trim()) return true;
      return q.options.some((o) => !o.text.trim() && !o.imageFile && !o.existingImageUrl);
    });
    if (incomplete) {
      toast.error("الرجاء إكمال نص كل سؤال، ونص أو صورة لكل اختيار من اختياراته.");
      return;
    }

    setSubmitting(true);
    try {
      // Upload any newly-picked images first, then build the JSON payload.
      const builtQuestions = await Promise.all(
        questions.map(async (q) => {
          const imageUrl = q.imageFile
            ? await uploadImage(q.imageFile)
            : q.existingImageUrl ?? null;

          const options = await Promise.all(
            q.options.map(async (o) => ({
              text: o.text || undefined,
              contentType: o.contentType,
              codeLanguage: o.contentType === "CODE" ? q.codeLanguage : null,
              imageUrl: o.imageFile ? await uploadImage(o.imageFile) : o.existingImageUrl ?? null,
            }))
          );

          return {
            question: q.question,
            imageUrl,
            contentType: q.contentType,
            codeLanguage: q.contentType === "CODE" || q.options.some((o) => o.contentType === "CODE")
              ? q.codeLanguage
              : null,
            correctIndex: q.correctIndex,
            options,
          };
        })
      );

      await onSubmit({
        ...(withDetails && { title: title.trim(), description: description.trim() }),
        durationMinutes,
        questions: builtQuestions,
      });
      toast.success("تم حفظ الاختبار بنجاح.");
    } catch {
      toast.error("تعذّر حفظ الاختبار.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Clock className="size-4 text-primary" /> {withDetails ? "بيانات الاختبار" : "مدة الاختبار"}
          </CardTitle>
          <CardDescription>
            الوقت الذي سيُمنح للطالب لإنهاء الاختبار قبل الإرسال التلقائي.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {withDetails && (
            <>
              <div className="space-y-2">
                <Label htmlFor="quiz-title">عنوان الاختبار</Label>
                <Input
                  id="quiz-title"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="مثال: اختبار الوحدة الأولى"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="quiz-description">وصف مختصر (اختياري)</Label>
                <Textarea
                  id="quiz-description"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                />
              </div>
            </>
          )}
          <div className="flex items-center gap-3">
            <Input
              type="number"
              min={1}
              max={300}
              value={durationMinutes}
              onChange={(e) => setDurationMinutes(Number(e.target.value))}
              className="w-24 text-right"
            />
            <span className="text-sm text-muted-foreground">دقيقة</span>
          </div>
        </CardContent>
      </Card>

      <div className="space-y-4">
        {questions.map((question, qIndex) => {
          const dir = getContentDir(question.contentType);
          const fontClass = getContentFontClass(question.contentType);
          const questionImage = question.imagePreviewUrl ?? question.existingImageUrl ?? null;
          const usesCode =
            question.contentType === "CODE" || question.options.some((o) => o.contentType === "CODE");

          return (
            <Card key={question.key} className="gap-4 p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Label className="text-sm font-semibold">السؤال {qIndex + 1}</Label>
                <div className="flex flex-wrap items-center gap-2">
                  <ContentTypeSelect
                    value={question.contentType}
                    onChange={(value) => setQuestionContentType(question.key, value)}
                  />
                  {usesCode && (
                    <Select
                      value={question.codeLanguage}
                      onValueChange={(value) =>
                        updateQuestion(question.key, { codeLanguage: value as ApiCodeLanguage })
                      }
                    >
                      <SelectTrigger size="sm" className="w-32">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {CODE_LANGUAGES.map((lang) => (
                          <SelectItem key={lang} value={lang}>
                            {CODE_LANGUAGE_LABELS[lang]}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() =>
                      setQuestions((prev) =>
                        prev.length > 1 ? prev.filter((q) => q.key !== question.key) : prev
                      )
                    }
                    disabled={questions.length === 1}
                  >
                    <Trash2 /> حذف
                  </Button>
                </div>
              </div>

              <Textarea
                placeholder={
                  question.contentType === "CODE"
                    ? "الصق الشيفرة البرمجية هنا…"
                    : question.contentType === "EN"
                      ? "Type the question here"
                      : "اكتب نص السؤال هنا"
                }
                value={question.question}
                onChange={(e) => updateQuestion(question.key, { question: e.target.value })}
                dir={dir}
                className={cn("min-h-16", fontClass, dir === "ltr" ? "text-left" : "text-right")}
              />

              <div className="space-y-2">
                <Label className="text-xs text-muted-foreground">صورة السؤال (اختياري)</Label>
                <ImagePicker
                  previewUrl={questionImage}
                  onPick={(file) =>
                    updateQuestion(question.key, {
                      imageFile: file,
                      imagePreviewUrl: URL.createObjectURL(file),
                      existingImageUrl: undefined,
                    })
                  }
                  onRemove={() =>
                    updateQuestion(question.key, {
                      imageFile: null,
                      imagePreviewUrl: null,
                      existingImageUrl: undefined,
                    })
                  }
                />
              </div>

              <Separator />

              <div className="space-y-2">
                <Label className="text-xs text-muted-foreground">
                  الاختيارات — حدد الإجابة الصحيحة (نص أو كود أو صورة)
                </Label>
                <RadioGroup
                  value={question.correctIndex.toString()}
                  onValueChange={(value) => updateQuestion(question.key, { correctIndex: Number(value) })}
                  className="gap-3"
                >
                  {question.options.map((option, oIndex) => {
                    const optionImage = option.imagePreviewUrl ?? option.existingImageUrl ?? null;
                    const optionDir = getContentDir(option.contentType);
                    const isCode = option.contentType === "CODE";
                    return (
                      <div key={oIndex} className="space-y-2 rounded-lg border p-2.5">
                        <div className="flex items-start gap-2">
                          <RadioGroupItem
                            value={oIndex.toString()}
                            id={`${question.key}-${oIndex}`}
                            className="mt-2.5"
                          />
                          {isCode ? (
                            <Textarea
                              value={option.text}
                              onChange={(e) => updateOption(question.key, oIndex, { text: e.target.value })}
                              placeholder={`// الاختيار ${oIndex + 1}`}
                              dir="ltr"
                              className="min-h-14 flex-1 text-left font-mono text-sm"
                            />
                          ) : (
                            <Input
                              value={option.text}
                              onChange={(e) => updateOption(question.key, oIndex, { text: e.target.value })}
                              placeholder={`الاختيار ${oIndex + 1}`}
                              dir={optionDir}
                              className={cn(getContentFontClass(option.contentType), "flex-1")}
                            />
                          )}
                        </div>
                        <div className="flex flex-wrap items-center gap-2 ps-6">
                          <ContentTypeSelect
                            value={option.contentType}
                            onChange={(value) => updateOption(question.key, oIndex, { contentType: value })}
                            className="w-24"
                          />
                          <ImagePicker
                            previewUrl={optionImage}
                            onPick={(file) =>
                              updateOption(question.key, oIndex, {
                                imageFile: file,
                                imagePreviewUrl: URL.createObjectURL(file),
                                existingImageUrl: undefined,
                              })
                            }
                            onRemove={() =>
                              updateOption(question.key, oIndex, {
                                imageFile: null,
                                imagePreviewUrl: null,
                                existingImageUrl: undefined,
                              })
                            }
                            compact
                          />
                          <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            className="ms-auto"
                            disabled={question.options.length <= MIN_OPTIONS}
                            onClick={() => removeOption(question.key, oIndex)}
                          >
                            <X /> حذف الاختيار
                          </Button>
                        </div>
                      </div>
                    );
                  })}
                </RadioGroup>
                {question.options.length < MAX_OPTIONS && (
                  <Button type="button" size="sm" variant="outline" onClick={() => addOption(question.key)}>
                    <PlusCircle /> إضافة اختيار
                  </Button>
                )}
              </div>
            </Card>
          );
        })}
      </div>

      <Button
        type="button"
        variant="outline"
        onClick={() => setQuestions((prev) => [...prev, emptyQuestion()])}
        className="w-full"
      >
        <PlusCircle /> إضافة سؤال جديد
      </Button>

      {children}

      <Button type="submit" size="lg" className="w-full" disabled={submitting}>
        {submitting ? "جارٍ حفظ الاختبار…" : submitLabel}
      </Button>
    </form>
  );
}
