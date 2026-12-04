import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { apiClient, unwrap } from "@/lib/api-client";
import {
  ApiCodeLanguage,
  ApiContentType,
  ApiCourseSummary,
  ApiLessonNote,
  ApiQuizTargetCourse,
  ApiSocialLinks,
  ApiTeacherOwnCourse,
  ApiTeacherOwnCourseDetail,
  ApiTeacherOwnLesson,
  ApiTeacherProfile,
  ApiTeacherQuiz,
  ApiTeacherQuizDetail,
  ApiTeacherQuizSummary,
  ApiTeacherStats,
  ApiTeacherStudentDetail,
  ApiTeacherStudentsResponse,
  ApiTeacherSubject,
  ApiUsableSubject,
  ApiVideoState,
} from "@/lib/api-types";

/* ------------------------------ Profile ------------------------------ */

export function useMyTeacherProfile() {
  return useQuery({
    queryKey: ["teacher-profile"],
    queryFn: () =>
      unwrap<{ profile: ApiTeacherProfile }>(apiClient.get("/teacher/profile")).then(
        (d) => d.profile
      ),
  });
}

export interface UpdateTeacherProfilePayload {
  fullName?: string;
  phone?: string;
  email?: string;
  title?: string;
  about?: string;
  education?: string;
  credentials?: string[];
  yearsExperience?: number;
  avatarUrl?: string | null;
  socialLinks?: ApiSocialLinks;
}

export function useUpdateTeacherProfile() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: UpdateTeacherProfilePayload) =>
      unwrap<{ profile: ApiTeacherProfile }>(apiClient.patch("/teacher/profile", payload)).then(
        (d) => d.profile
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["teacher-profile"] });
      queryClient.invalidateQueries({ queryKey: ["auth-me"] });
    },
  });
}

export function useTeacherStats() {
  return useQuery({
    queryKey: ["teacher-stats"],
    queryFn: () =>
      unwrap<{ stats: ApiTeacherStats }>(apiClient.get("/teacher/stats")).then((d) => d.stats),
  });
}

export function useMediaConfig() {
  return useQuery({
    queryKey: ["teacher-media-config"],
    queryFn: () => unwrap<{ r2: boolean; stream: boolean }>(apiClient.get("/teacher/media-config")),
    staleTime: Infinity,
  });
}

/* ------------------------------ Subjects ----------------------------- */

export function useMySubjects() {
  return useQuery({
    queryKey: ["teacher-subjects"],
    queryFn: () =>
      unwrap<{ subjects: ApiTeacherSubject[]; usableSubjects: ApiUsableSubject[] }>(
        apiClient.get("/teacher/subjects")
      ),
  });
}

export interface SubjectPayload {
  name: string;
  imageUrl: string;
  description?: string;
}

export function useSaveSubject() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...payload }: SubjectPayload & { id?: string }) =>
      id
        ? unwrap(apiClient.patch(`/teacher/subjects/${id}`, payload))
        : unwrap(apiClient.post("/teacher/subjects", payload)),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["teacher-subjects"] });
      queryClient.invalidateQueries({ queryKey: ["teacher-profile"] });
      queryClient.invalidateQueries({ queryKey: ["subjects"] });
    },
  });
}

export function useDeleteSubject() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => unwrap(apiClient.delete(`/teacher/subjects/${id}`)),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["teacher-subjects"] });
      queryClient.invalidateQueries({ queryKey: ["teacher-profile"] });
    },
  });
}

/* ------------------------------ Courses ------------------------------ */

export function useMyCourses(subjectId?: string) {
  return useQuery({
    queryKey: ["teacher-courses", subjectId ?? "all"],
    queryFn: () =>
      unwrap<{ courses: ApiTeacherOwnCourse[] }>(
        apiClient.get("/teacher/courses", { params: subjectId ? { subjectId } : undefined })
      ).then((d) => d.courses),
  });
}

export function useMyCourse(slug: string | undefined) {
  return useQuery({
    queryKey: ["teacher-course", slug],
    queryFn: () =>
      unwrap<{ course: ApiTeacherOwnCourseDetail }>(
        apiClient.get(`/teacher/courses/${slug}`)
      ).then((d) => d.course),
    enabled: Boolean(slug),
  });
}

export interface CreateCoursePayload {
  title: string;
  description?: string;
  imageUrl: string;
  subjectId: string;
  levelId: string;
  isFree: boolean;
  price: number;
  discountPercent: number;
}

export function useCreateCourse() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateCoursePayload) =>
      unwrap<{ course: ApiCourseSummary }>(apiClient.post("/teacher/courses", payload)).then(
        (d) => d.course
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["teacher-courses"] });
      queryClient.invalidateQueries({ queryKey: ["teacher-subjects"] });
      queryClient.invalidateQueries({ queryKey: ["teacher-quiz-targets"] });
    },
  });
}

export type UpdateCoursePayload = Partial<CreateCoursePayload>;

export function useUpdateCourse(slug: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: UpdateCoursePayload) =>
      unwrap<{ course: ApiCourseSummary }>(apiClient.patch(`/teacher/courses/${slug}`, payload)).then(
        (d) => d.course
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["teacher-courses"] });
      queryClient.invalidateQueries({ queryKey: ["teacher-course", slug] });
    },
  });
}

export function useDeleteCourse() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (slug: string) => unwrap(apiClient.delete(`/teacher/courses/${slug}`)),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["teacher-courses"] });
      queryClient.invalidateQueries({ queryKey: ["teacher-subjects"] });
      queryClient.invalidateQueries({ queryKey: ["teacher-quiz-targets"] });
    },
  });
}

/* ------------------------------ Lessons ------------------------------ */

export function useMyLesson(lessonId: string | undefined) {
  return useQuery({
    queryKey: ["teacher-lesson", lessonId],
    queryFn: () =>
      unwrap<{ lesson: ApiTeacherOwnLesson }>(apiClient.get(`/teacher/lessons/${lessonId}`)).then(
        (d) => d.lesson
      ),
    enabled: Boolean(lessonId),
  });
}

export interface CreateLessonPayload {
  title: string;
  description?: string;
  imageUrl?: string;
  videoUrl?: string;
  duration?: string;
  order?: number;
}

export function useCreateLesson(courseSlug: string | undefined) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateLessonPayload) =>
      unwrap<{ lesson: ApiTeacherOwnLesson }>(
        apiClient.post(`/teacher/courses/${courseSlug}/lessons`, payload)
      ).then((d) => d.lesson),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["teacher-course", courseSlug] });
      queryClient.invalidateQueries({ queryKey: ["teacher-quiz-targets"] });
    },
  });
}

export interface UpdateLessonPayload {
  title?: string;
  description?: string;
  imageUrl?: string | null;
  duration?: string;
  order?: number;
}

/** Invalidates everything that shows lesson data after a lesson-level change. */
function useLessonInvalidator(lessonId: string | undefined, courseSlug?: string) {
  const queryClient = useQueryClient();
  return () => {
    queryClient.invalidateQueries({ queryKey: ["teacher-lesson", lessonId] });
    if (courseSlug) queryClient.invalidateQueries({ queryKey: ["teacher-course", courseSlug] });
    else queryClient.invalidateQueries({ queryKey: ["teacher-course"] });
  };
}

export function useUpdateLesson(lessonId: string | undefined, courseSlug?: string) {
  const invalidate = useLessonInvalidator(lessonId, courseSlug);
  return useMutation({
    mutationFn: (payload: UpdateLessonPayload) =>
      unwrap<{ lesson: ApiTeacherOwnLesson }>(
        apiClient.patch(`/teacher/lessons/${lessonId}`, payload)
      ).then((d) => d.lesson),
    onSuccess: invalidate,
  });
}

export function useDeleteLesson(courseSlug?: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (lessonId: string) => unwrap(apiClient.delete(`/teacher/lessons/${lessonId}`)),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["teacher-course", courseSlug] });
      queryClient.invalidateQueries({ queryKey: ["teacher-quiz-targets"] });
    },
  });
}

/* ------------------------------- Video ------------------------------- */

export function useCreateVideoUpload(lessonId: string | undefined) {
  return useMutation({
    mutationFn: () =>
      unwrap<{ uid: string; uploadURL: string }>(
        apiClient.post(`/teacher/lessons/${lessonId}/video/upload-url`)
      ),
  });
}

export function useSyncVideoStatus(lessonId: string | undefined, courseSlug?: string) {
  const invalidate = useLessonInvalidator(lessonId, courseSlug);
  return useMutation({
    mutationFn: () =>
      unwrap<{ video: ApiVideoState }>(
        apiClient.get(`/teacher/lessons/${lessonId}/video/status`)
      ).then((d) => d.video),
    onSuccess: (video) => {
      if (video.videoStatus !== "PENDING") invalidate();
    },
  });
}

export function useSetYoutubeVideo(lessonId: string | undefined, courseSlug?: string) {
  const invalidate = useLessonInvalidator(lessonId, courseSlug);
  return useMutation({
    mutationFn: (videoUrl: string) =>
      unwrap(apiClient.put(`/teacher/lessons/${lessonId}/video/youtube`, { videoUrl })),
    onSuccess: invalidate,
  });
}

export function useRemoveVideo(lessonId: string | undefined, courseSlug?: string) {
  const invalidate = useLessonInvalidator(lessonId, courseSlug);
  return useMutation({
    mutationFn: () => unwrap(apiClient.delete(`/teacher/lessons/${lessonId}/video`)),
    onSuccess: invalidate,
  });
}

/* -------------------------------- PDF -------------------------------- */

export function useUploadLessonPdf(courseSlug: string | undefined) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ lessonId, file, pages }: { lessonId: string; file: File; pages?: number }) => {
      const formData = new FormData();
      formData.append("pdf", file);
      if (pages !== undefined) formData.append("pages", String(pages));
      return unwrap<{ lesson: ApiTeacherOwnLesson }>(
        apiClient.post(`/teacher/lessons/${lessonId}/pdf`, formData, {
          headers: { "Content-Type": "multipart/form-data" },
        })
      ).then((d) => d.lesson);
    },
    onSuccess: (lesson) => {
      queryClient.invalidateQueries({ queryKey: ["teacher-course", courseSlug] });
      queryClient.invalidateQueries({ queryKey: ["teacher-lesson", lesson.id] });
    },
  });
}

export function useRemoveLessonPdf(lessonId: string | undefined, courseSlug?: string) {
  const invalidate = useLessonInvalidator(lessonId, courseSlug);
  return useMutation({
    mutationFn: () => unwrap(apiClient.delete(`/teacher/lessons/${lessonId}/pdf`)),
    onSuccess: invalidate,
  });
}

/* ------------------------------- Notes ------------------------------- */

export function useSaveNote(lessonId: string | undefined, courseSlug?: string) {
  const invalidate = useLessonInvalidator(lessonId, courseSlug);
  return useMutation({
    mutationFn: ({
      noteId,
      title,
      content,
      file,
    }: {
      noteId?: string;
      title: string;
      content: string;
      file?: File | null;
    }) => {
      const formData = new FormData();
      formData.append("title", title);
      formData.append("content", content);
      if (file) formData.append("file", file);
      const config = { headers: { "Content-Type": "multipart/form-data" } };
      return unwrap<{ note: ApiLessonNote }>(
        noteId
          ? apiClient.patch(`/teacher/notes/${noteId}`, formData, config)
          : apiClient.post(`/teacher/lessons/${lessonId}/notes`, formData, config)
      ).then((d) => d.note);
    },
    onSuccess: invalidate,
  });
}

export function useDeleteNote(lessonId: string | undefined, courseSlug?: string) {
  const invalidate = useLessonInvalidator(lessonId, courseSlug);
  return useMutation({
    mutationFn: (noteId: string) => unwrap(apiClient.delete(`/teacher/notes/${noteId}`)),
    onSuccess: invalidate,
  });
}

/* ------------------------------ Quizzes ------------------------------ */

export interface QuizOptionPayload {
  text?: string;
  imageUrl?: string | null;
  contentType: ApiContentType;
  codeLanguage?: ApiCodeLanguage | null;
}

export interface QuizQuestionPayload {
  question: string;
  imageUrl?: string | null;
  contentType: ApiContentType;
  codeLanguage?: ApiCodeLanguage | null;
  correctIndex: number;
  options: QuizOptionPayload[];
}

export interface UpsertQuizPayload {
  title?: string;
  description?: string;
  durationMinutes: number;
  questions: QuizQuestionPayload[];
}

export interface SaveQuizPayload extends UpsertQuizPayload {
  title: string;
  lessonIds?: string[];
  courseIds?: string[];
}

export function useMyQuizzes() {
  return useQuery({
    queryKey: ["teacher-quizzes"],
    queryFn: () =>
      unwrap<{ quizzes: ApiTeacherQuizSummary[] }>(apiClient.get("/teacher/quizzes")).then(
        (d) => d.quizzes
      ),
  });
}

export function useMyQuiz(quizId: string | undefined) {
  return useQuery({
    queryKey: ["teacher-quiz", quizId],
    queryFn: () =>
      unwrap<{ quiz: ApiTeacherQuizDetail }>(apiClient.get(`/teacher/quizzes/${quizId}`)).then(
        (d) => d.quiz
      ),
    enabled: Boolean(quizId),
  });
}

export function useQuizTargets() {
  return useQuery({
    queryKey: ["teacher-quiz-targets"],
    queryFn: () =>
      unwrap<{ courses: ApiQuizTargetCourse[] }>(apiClient.get("/teacher/quiz-targets")).then(
        (d) => d.courses
      ),
  });
}

function useQuizInvalidator() {
  const queryClient = useQueryClient();
  return () => {
    queryClient.invalidateQueries({ queryKey: ["teacher-quizzes"] });
    queryClient.invalidateQueries({ queryKey: ["teacher-quiz"] });
    queryClient.invalidateQueries({ queryKey: ["teacher-course"] });
    queryClient.invalidateQueries({ queryKey: ["teacher-lesson"] });
    queryClient.invalidateQueries({ queryKey: ["teacher-lesson-quiz"] });
  };
}

export function useSaveQuiz(quizId?: string) {
  const invalidate = useQuizInvalidator();
  return useMutation({
    mutationFn: (payload: SaveQuizPayload) =>
      unwrap<{ quiz: ApiTeacherQuizDetail }>(
        quizId
          ? apiClient.put(`/teacher/quizzes/${quizId}`, payload)
          : apiClient.post("/teacher/quizzes", payload)
      ).then((d) => d.quiz),
    onSuccess: invalidate,
  });
}

export function useSetQuizAttachments(quizId: string | undefined) {
  const invalidate = useQuizInvalidator();
  return useMutation({
    mutationFn: (payload: { lessonIds: string[]; courseIds: string[] }) =>
      unwrap(apiClient.put(`/teacher/quizzes/${quizId}/attachments`, payload)),
    onSuccess: invalidate,
  });
}

export function useDeleteQuiz() {
  const invalidate = useQuizInvalidator();
  return useMutation({
    mutationFn: (quizId: string) => unwrap(apiClient.delete(`/teacher/quizzes/${quizId}`)),
    onSuccess: invalidate,
  });
}

/** Quiz of a single lesson (shortcut editor on the lesson page). */
export function useGetLessonQuiz(lessonId: string | undefined) {
  return useQuery({
    queryKey: ["teacher-lesson-quiz", lessonId],
    queryFn: () =>
      unwrap<{ quiz: ApiTeacherQuiz }>(apiClient.get(`/teacher/lessons/${lessonId}/quiz`)).then(
        (d) => d.quiz
      ),
    enabled: Boolean(lessonId),
  });
}

export const useMyLessonQuiz = useGetLessonQuiz;

export function useUpsertQuiz(lessonId: string | undefined, _courseSlug?: string) {
  const invalidate = useQuizInvalidator();
  return useMutation({
    mutationFn: (payload: UpsertQuizPayload) =>
      unwrap<{ quiz: ApiTeacherQuiz }>(
        apiClient.put(`/teacher/lessons/${lessonId}/quiz`, payload)
      ).then((d) => d.quiz),
    onSuccess: invalidate,
  });
}

/* ------------------------------ Students ----------------------------- */

export function useMyStudents(params: { courseId?: string; search?: string; page?: number }) {
  return useQuery({
    queryKey: ["teacher-students", params],
    queryFn: () =>
      unwrap<ApiTeacherStudentsResponse>(
        apiClient.get("/teacher/students", {
          params: {
            courseId: params.courseId || undefined,
            search: params.search || undefined,
            page: params.page ?? 1,
          },
        })
      ),
  });
}

export function useMyStudent(studentId: string | undefined) {
  return useQuery({
    queryKey: ["teacher-student", studentId],
    queryFn: () =>
      unwrap<ApiTeacherStudentDetail>(apiClient.get(`/teacher/students/${studentId}`)),
    enabled: Boolean(studentId),
  });
}

/* ------------------------------ Uploads ------------------------------ */

export type ImageFolder = "images" | "avatars" | "subjects" | "courses" | "lessons" | "quizzes";

export function useUploadImage(folder: ImageFolder = "images") {
  return useMutation({
    mutationFn: (file: File) => {
      const formData = new FormData();
      formData.append("image", file);
      formData.append("folder", folder);
      return unwrap<{ url: string }>(
        apiClient.post("/teacher/uploads/image", formData, {
          headers: { "Content-Type": "multipart/form-data" },
        })
      ).then((d) => d.url);
    },
  });
}

/**
 * Uploads a video file straight to Cloudflare Stream using a one-time direct-upload URL.
 * Uses XHR so upload progress can be reported.
 */
export function uploadToCloudflareStream(
  uploadURL: string,
  file: File,
  onProgress?: (percent: number) => void,
  signal?: AbortSignal
): Promise<void> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", uploadURL);
    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) onProgress?.(Math.round((event.loaded / event.total) * 100));
    };
    xhr.onload = () =>
      xhr.status >= 200 && xhr.status < 300
        ? resolve()
        : reject(new Error(`Upload failed (${xhr.status})`));
    xhr.onerror = () => reject(new Error("Network error during upload"));
    xhr.onabort = () => reject(new Error("Upload cancelled"));
    signal?.addEventListener("abort", () => xhr.abort());
    const form = new FormData();
    form.append("file", file);
    xhr.send(form);
  });
}
