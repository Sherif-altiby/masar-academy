"use client";

import * as React from "react";
import { CheckCircle2, CloudUpload, Link2, Loader2, Trash2, XCircle } from "lucide-react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { LessonVideoPlayer } from "@/components/shared/lesson-video-player";
import {
  uploadToCloudflareStream,
  useCreateVideoUpload,
  useMediaConfig,
  useRemoveVideo,
  useSetYoutubeVideo,
  useSyncVideoStatus,
} from "@/hooks/use-teacher-console";
import { ApiTeacherOwnLesson } from "@/lib/api-types";
import { getApiErrorMessage } from "@/lib/get-api-error-message";

/** Cloudflare's basic (non-resumable) direct upload accepts files up to 200 MB. */
const MAX_DIRECT_UPLOAD_BYTES = 200 * 1024 * 1024;

const STATUS_LABEL: Record<ApiTeacherOwnLesson["videoStatus"], string> = {
  NONE: "لا يوجد فيديو",
  PENDING: "جارٍ المعالجة",
  READY: "جاهز",
  ERROR: "فشل المعالجة",
};

export function VideoManager({
  lesson,
  courseSlug,
}: {
  lesson: ApiTeacherOwnLesson;
  courseSlug: string;
}) {
  const { data: media } = useMediaConfig();
  const createUpload = useCreateVideoUpload(lesson.id);
  const syncStatus = useSyncVideoStatus(lesson.id, courseSlug);
  const setYoutube = useSetYoutubeVideo(lesson.id, courseSlug);
  const removeVideo = useRemoveVideo(lesson.id, courseSlug);

  const fileRef = React.useRef<HTMLInputElement>(null);
  const abortRef = React.useRef<AbortController | null>(null);
  const [progress, setProgress] = React.useState<number | null>(null);
  const [youtubeUrl, setYoutubeUrl] = React.useState("");
  const [polling, setPolling] = React.useState(lesson.videoStatus === "PENDING");

  // Poll Cloudflare until encoding finishes.
  const syncRef = React.useRef(syncStatus.mutateAsync);
  React.useEffect(() => {
    syncRef.current = syncStatus.mutateAsync;
  });
  React.useEffect(() => {
    if (!polling) return;
    let cancelled = false;
    const tick = async () => {
      try {
        const video = await syncRef.current();
        if (cancelled) return;
        if (video.videoStatus === "READY") {
          toast.success("الفيديو جاهز للمشاهدة");
          setPolling(false);
        } else if (video.videoStatus === "ERROR") {
          toast.error("فشلت معالجة الفيديو على Cloudflare، حاول رفعه مرة أخرى");
          setPolling(false);
        }
      } catch {
        // keep polling; transient errors are expected while uploading
      }
    };
    tick();
    const interval = setInterval(tick, 8000);
    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, [polling]);

  React.useEffect(() => () => abortRef.current?.abort(), []);

  async function handleFile(file: File) {
    if (!file.type.startsWith("video/")) {
      toast.error("اختر ملف فيديو");
      return;
    }
    if (file.size > MAX_DIRECT_UPLOAD_BYTES) {
      toast.error("الحد الأقصى لحجم الفيديو 200 ميجابايت. اضغط الفيديو أو قسّمه ثم أعد المحاولة.");
      return;
    }
    try {
      const { uploadURL } = await createUpload.mutateAsync();
      abortRef.current = new AbortController();
      setProgress(0);
      await uploadToCloudflareStream(uploadURL, file, setProgress, abortRef.current.signal);
      toast.success("تم رفع الفيديو، جارٍ تجهيزه للمشاهدة…");
      setPolling(true);
    } catch (error) {
      toast.error(getApiErrorMessage(error, "تعذّر رفع الفيديو"));
    } finally {
      setProgress(null);
      abortRef.current = null;
    }
  }

  async function handleYoutube(event: React.FormEvent) {
    event.preventDefault();
    try {
      await setYoutube.mutateAsync(youtubeUrl);
      setYoutubeUrl("");
      setPolling(false);
      toast.success("تم ربط فيديو يوتيوب بالدرس");
    } catch (error) {
      toast.error(getApiErrorMessage(error, "رابط يوتيوب غير صحيح"));
    }
  }

  async function handleRemove() {
    if (!window.confirm("حذف فيديو هذا الدرس؟")) return;
    try {
      await removeVideo.mutateAsync();
      setPolling(false);
      toast.success("تم حذف الفيديو");
    } catch (error) {
      toast.error(getApiErrorMessage(error, "تعذّر حذف الفيديو"));
    }
  }

  const uploading = progress !== null;
  const status = polling ? "PENDING" : lesson.videoStatus;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <Badge
          variant={status === "READY" ? "default" : status === "ERROR" ? "destructive" : "secondary"}
          className="gap-1"
        >
          {status === "READY" && <CheckCircle2 className="size-3" />}
          {status === "PENDING" && <Loader2 className="size-3 animate-spin" />}
          {status === "ERROR" && <XCircle className="size-3" />}
          {STATUS_LABEL[status]}
        </Badge>
        {lesson.videoId && (
          <Badge variant="outline">
            {lesson.videoProvider === "CLOUDFLARE" ? "Cloudflare Stream" : "YouTube"}
          </Badge>
        )}
        {lesson.videoId && (
          <Button
            size="sm"
            variant="ghost"
            className="ms-auto text-destructive"
            onClick={handleRemove}
            disabled={removeVideo.isPending || uploading}
          >
            <Trash2 /> حذف الفيديو
          </Button>
        )}
      </div>

      {lesson.videoId && <LessonVideoPlayer video={{ ...lesson, videoStatus: status }} title={lesson.title} />}

      <Tabs defaultValue="cloudflare">
        <TabsList className="w-full">
          <TabsTrigger value="cloudflare" className="flex-1">
            <CloudUpload className="size-4" /> رفع فيديو
          </TabsTrigger>
          <TabsTrigger value="youtube" className="flex-1">
            <Link2 className="size-4" /> رابط يوتيوب
          </TabsTrigger>
        </TabsList>

        <TabsContent value="cloudflare" className="space-y-3 pt-3">
          {media && !media.stream ? (
            <p className="rounded-lg border border-dashed p-4 text-sm text-muted-foreground">
              رفع الفيديو على Cloudflare Stream غير مفعّل بعد. أضف{" "}
              <code dir="ltr">CLOUDFLARE_ACCOUNT_ID</code> و{" "}
              <code dir="ltr">CLOUDFLARE_STREAM_API_TOKEN</code> في ملف <code dir="ltr">server/.env</code>.
            </p>
          ) : (
            <>
              <input
                ref={fileRef}
                type="file"
                accept="video/*"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) handleFile(file);
                  e.target.value = "";
                }}
              />
              {uploading ? (
                <div className="space-y-2 rounded-lg border p-4">
                  <div className="flex items-center justify-between text-sm">
                    <span>جارٍ رفع الفيديو إلى Cloudflare…</span>
                    <span className="font-mono">{progress}%</span>
                  </div>
                  <Progress value={progress ?? 0} />
                  <Button size="sm" variant="ghost" onClick={() => abortRef.current?.abort()}>
                    إلغاء
                  </Button>
                </div>
              ) : (
                <Button
                  type="button"
                  variant="outline"
                  className="h-24 w-full flex-col border-dashed"
                  disabled={createUpload.isPending || polling}
                  onClick={() => fileRef.current?.click()}
                >
                  {createUpload.isPending ? <Loader2 className="animate-spin" /> : <CloudUpload />}
                  {lesson.videoId ? "استبدال الفيديو" : "اختر ملف الفيديو (حتى 200 ميجابايت)"}
                </Button>
              )}
            </>
          )}
        </TabsContent>

        <TabsContent value="youtube" className="pt-3">
          <form onSubmit={handleYoutube} className="space-y-2">
            <Label htmlFor="youtube">رابط الفيديو على يوتيوب</Label>
            <div className="flex gap-2">
              <Input
                id="youtube"
                dir="ltr"
                placeholder="https://www.youtube.com/watch?v=..."
                value={youtubeUrl}
                onChange={(e) => setYoutubeUrl(e.target.value)}
                required
              />
              <Button type="submit" disabled={setYoutube.isPending}>
                {setYoutube.isPending && <Loader2 className="animate-spin" />}
                حفظ
              </Button>
            </div>
          </form>
        </TabsContent>
      </Tabs>
    </div>
  );
}
