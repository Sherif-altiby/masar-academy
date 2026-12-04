import { Loader2, VideoOff } from "lucide-react";

import { ApiLessonVideo } from "@/lib/api-types";

/** Plays a lesson video hosted on Cloudflare Stream or YouTube. */
export function LessonVideoPlayer({ video, title }: { video: ApiLessonVideo; title: string }) {
  if (video.videoEmbedUrl) {
    return (
      <div className="relative aspect-video w-full overflow-hidden rounded-xl border bg-black shadow-sm">
        <iframe
          className="absolute inset-0 size-full"
          src={video.videoEmbedUrl}
          title={title}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          referrerPolicy="strict-origin-when-cross-origin"
          allowFullScreen
        />
      </div>
    );
  }

  const pending = video.videoStatus === "PENDING";
  return (
    <div className="flex aspect-video w-full flex-col items-center justify-center gap-2 rounded-xl border bg-muted text-muted-foreground">
      {pending ? <Loader2 className="size-7 animate-spin" /> : <VideoOff className="size-7" />}
      <p className="text-sm">
        {pending ? "جارٍ تجهيز الفيديو، يرجى المحاولة بعد قليل" : "لا يوجد فيديو لهذا الدرس بعد"}
      </p>
    </div>
  );
}
