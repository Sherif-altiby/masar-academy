import { VideoProvider, VideoStatus } from "@prisma/client";

import { streamService } from "../../services/stream.service";

/** Normalised video info for any lesson, regardless of where the video is hosted. */
export function mapLessonVideo(lesson: {
  videoId: string | null;
  videoProvider: VideoProvider;
  videoStatus: VideoStatus;
}) {
  const { videoId, videoProvider, videoStatus } = lesson;
  let embedUrl: string | null = null;
  if (videoId) {
    embedUrl =
      videoProvider === "CLOUDFLARE"
        ? streamService.iframeUrl(videoId)
        : `https://www.youtube.com/embed/${videoId}`;
  }
  return {
    videoId,
    videoProvider,
    videoStatus,
    videoEmbedUrl: videoStatus === "READY" ? embedUrl : null,
  };
}

export function mapNote(note: {
  id: string;
  title: string;
  content: string;
  fileUrl: string | null;
  fileName: string | null;
  fileType: string | null;
  fileSize: number | null;
  createdAt: Date;
}) {
  return {
    id: note.id,
    title: note.title,
    content: note.content,
    fileUrl: note.fileUrl,
    fileName: note.fileName,
    fileType: note.fileType,
    fileSize: note.fileSize,
    createdAt: note.createdAt,
  };
}
