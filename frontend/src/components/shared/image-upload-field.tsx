"use client";

import * as React from "react";
import { ImagePlus, Loader2, X } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { getApiErrorMessage } from "@/lib/get-api-error-message";
import { ImageFolder, useUploadImage } from "@/hooks/use-teacher-console";

/**
 * Picks an image, uploads it to Cloudflare R2 (through the API) right away and
 * reports the resulting public URL.
 */
export function ImageUploadField({
  value,
  onChange,
  folder = "images",
  aspect = "video",
  label = "اختر صورة",
  disabled,
}: {
  value: string | null | undefined;
  onChange: (url: string | null) => void;
  folder?: ImageFolder;
  aspect?: "video" | "square";
  label?: string;
  disabled?: boolean;
}) {
  const inputRef = React.useRef<HTMLInputElement>(null);
  const upload = useUploadImage(folder);

  async function handleFile(file: File) {
    if (!file.type.startsWith("image/")) {
      toast.error("يُسمح فقط بملفات الصور");
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      toast.error("الحد الأقصى لحجم الصورة 8 ميجابايت");
      return;
    }
    try {
      const url = await upload.mutateAsync(file);
      onChange(url);
    } catch (error) {
      toast.error(getApiErrorMessage(error, "تعذّر رفع الصورة"));
    }
  }

  return (
    <div className="space-y-2">
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) handleFile(file);
          e.target.value = "";
        }}
      />
      <div
        className={cn(
          "relative flex items-center justify-center overflow-hidden rounded-lg border border-dashed bg-muted/40",
          aspect === "video" ? "aspect-video w-full" : "size-32"
        )}
      >
        {value ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={value} alt="" className="absolute inset-0 size-full object-cover" />
        ) : (
          <button
            type="button"
            disabled={disabled || upload.isPending}
            onClick={() => inputRef.current?.click()}
            className="flex flex-col items-center gap-2 text-sm text-muted-foreground"
          >
            <ImagePlus className="size-6" />
            {label}
          </button>
        )}
        {upload.isPending && (
          <div className="absolute inset-0 flex items-center justify-center bg-background/70">
            <Loader2 className="size-6 animate-spin text-primary" />
          </div>
        )}
      </div>
      {value && (
        <div className="flex gap-2">
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={disabled || upload.isPending}
            onClick={() => inputRef.current?.click()}
          >
            <ImagePlus /> تغيير الصورة
          </Button>
          <Button
            type="button"
            size="sm"
            variant="ghost"
            disabled={disabled || upload.isPending}
            onClick={() => onChange(null)}
          >
            <X /> إزالة
          </Button>
        </div>
      )}
    </div>
  );
}
