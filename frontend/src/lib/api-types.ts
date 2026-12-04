export type ApiRole = "STUDENT" | "TEACHER" | "ADMIN";

export interface ApiUser {
  id: string;
  fullName: string;
  email: string | null;
  phone: string;
  parentPhone: string | null;
  educationLevel: string | null;
  grade: string | null;
  role: ApiRole;
  avatarInitials: string;
  avatarUrl: string | null;
  createdAt: string;
}

export interface ApiPagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

/* ------------------------------ Catalog ------------------------------ */

export interface ApiLevel {
  id: string;
  name: string;
  order: number;
  courseCount: number;
  createdAt: string;
}

export interface ApiSubject {
  id: string;
  name: string;
  icon: string;
  description: string;
  imageUrl: string;
  color: string;
  courseCount: number;
  studentCount: number;
}

export interface ApiSocialLinks {
  facebook?: string;
  youtube?: string;
  instagram?: string;
  x?: string;
  tiktok?: string;
  linkedin?: string;
  telegram?: string;
  whatsapp?: string;
  website?: string;
}

export interface ApiTeacherSummary {
  id: string;
  name: string;
  slug: string;
  avatarInitials: string;
  avatarUrl: string | null;
  title: string;
  subjectId: string | null;
  subjectName: string;
  subjects: { id: string; name: string }[];
  yearsExperience: number;
  rating: number;
  reviewCount: number;
  studentCount: number;
}

export interface ApiTeacherDetail extends ApiTeacherSummary {
  about: string;
  credentials: string[];
  education: string;
  socialLinks: ApiSocialLinks;
  courses: {
    id: string;
    slug: string;
    title: string;
    description: string;
    imageUrl: string;
    level: string;
    isFree: boolean;
    price: number;
    discountPercent: number;
    lessonCount: number;
    studentCount: number;
    rating: number;
  }[];
  reviews: {
    id: string;
    studentName: string;
    rating: number;
    comment: string | null;
    date: string;
  }[];
}

export interface ApiCourseSummary {
  id: string;
  slug: string;
  title: string;
  description: string;
  imageUrl: string;
  subjectId: string;
  subjectName: string;
  teacherId: string;
  teacherName: string;
  teacherSlug: string;
  levelId: string;
  /** Level display name, e.g. "الصف الثالث الثانوي". */
  level: string;
  price: number;
  isFree: boolean;
  discountPercent: number;
  finalPrice: number;
  rating: number;
  studentCount: number;
  lessonCount: number;
  quizCount: number;
  createdAt: string;
  updatedAt: string;
}

export type ApiVideoProvider = "YOUTUBE" | "CLOUDFLARE";
export type ApiVideoStatus = "NONE" | "PENDING" | "READY" | "ERROR";

export interface ApiLessonVideo {
  videoId: string | null;
  videoProvider: ApiVideoProvider;
  videoStatus: ApiVideoStatus;
  /** Ready-to-embed player URL (YouTube or Cloudflare Stream), null until the video is ready. */
  videoEmbedUrl: string | null;
}

export interface ApiQuizRef {
  id: string;
  title: string;
  durationSeconds: number;
  questionCount?: number;
}

export interface ApiLessonNote {
  id: string;
  title: string;
  content: string;
  fileUrl: string | null;
  fileName: string | null;
  fileType: string | null;
  fileSize: number | null;
  createdAt: string;
}

export interface ApiLessonSummary extends ApiLessonVideo {
  id: string;
  title: string;
  order: number;
  duration: string;
  description: string;
  imageUrl: string | null;
  hasPdf: boolean;
  pdfPages: number | null;
  noteCount: number;
  hasQuiz: boolean;
  quizDurationSeconds: number | null;
  quizzes: ApiQuizRef[];
  isCompleted: boolean;
}

export interface ApiCourseDetail extends ApiCourseSummary {
  isEnrolled: boolean;
  progress: number;
  quizzes: ApiQuizRef[];
  lessons: ApiLessonSummary[];
}

export interface ApiCourseEnrollmentResponse {
  courseId: string;
  enrollmentId: string;
  isEnrolled: true;
  progress: number;
  completedLessonIds: string[];
}

export interface ApiLessonDetail extends ApiLessonVideo {
  id: string;
  courseId: string;
  title: string;
  order: number;
  duration: string;
  description: string;
  imageUrl: string | null;
  hasPdf: boolean;
  pdfUrl: string | null;
  pdfPages: number | null;
  notes: ApiLessonNote[];
  hasQuiz: boolean;
  quizDurationSeconds: number | null;
  quizzes: ApiQuizRef[];
  course: {
    id: string;
    slug: string;
    title: string;
    lessons: { id: string; order: number; title: string }[];
  };
  isCompleted: boolean;
}

/* ------------------------------ Quizzes ------------------------------ */

export type ApiContentType = "AR" | "EN" | "CODE";
export type ApiCodeLanguage =
  | "PYTHON"
  | "JAVASCRIPT"
  | "TYPESCRIPT"
  | "JAVA"
  | "C"
  | "CPP"
  | "CSHARP"
  | "PHP"
  | "HTML"
  | "CSS"
  | "SQL"
  | "OTHER";

export interface ApiQuizOptionForTaking {
  id: string;
  text: string | null;
  imageUrl: string | null;
  contentType: ApiContentType;
  codeLanguage: ApiCodeLanguage | null;
  order: number;
}

export interface ApiQuizQuestionForTaking {
  id: string;
  question: string;
  imageUrl: string | null;
  contentType: ApiContentType;
  codeLanguage: ApiCodeLanguage | null;
  options: ApiQuizOptionForTaking[];
}

export interface ApiQuizForTaking {
  quizId: string;
  title: string;
  description: string;
  lessonId: string | null;
  lessonTitle: string;
  durationSeconds: number;
  questions: ApiQuizQuestionForTaking[];
}

export interface ApiQuizAttemptAnswer {
  questionId: string;
  optionIndex: number;
}

export interface ApiQuizAttemptResult {
  questionId: string;
  correctOptionId: string;
  selectedOptionId: string | null;
  isCorrect: boolean;
}

export interface ApiQuizAttemptResponse {
  score: number;
  correctCount: number;
  totalQuestions: number;
  results: ApiQuizAttemptResult[];
}

export interface ApiLessonCompletionResponse {
  lessonId: string;
  isCompleted: true;
  progress: number;
  nextLesson: { id: string; order: number } | null;
}

/* --------------------------- Teacher console --------------------------- */

export interface ApiTeacherProfile {
  id: string;
  userId: string;
  slug: string;
  fullName: string;
  phone: string;
  email: string | null;
  avatarUrl: string | null;
  avatarInitials: string;
  title: string;
  about: string;
  education: string;
  credentials: string[];
  yearsExperience: number;
  socialLinks: ApiSocialLinks;
  subjectId: string | null;
  subjectName: string;
  subjects: { id: string; name: string }[];
  rating: number;
  reviewCount: number;
  studentCount: number;
}

export interface ApiTeacherStats {
  courses: number;
  lessons: number;
  quizzes: number;
  students: number;
  enrollments: number;
  averageProgress: number;
  completedEnrollments: number;
  quizAttempts: number;
  averageQuizScore: number;
  rating: number;
  reviewCount: number;
}

export interface ApiTeacherSubject {
  id: string;
  name: string;
  imageUrl: string;
  description: string;
  icon: string;
  color: string;
  courseCount: number;
  isOwn: boolean;
  createdAt: string;
}

export interface ApiUsableSubject {
  id: string;
  name: string;
  imageUrl: string;
  isOwn: boolean;
}

export type ApiTeacherOwnCourse = ApiCourseSummary;

export interface ApiTeacherOwnLesson extends ApiLessonVideo {
  id: string;
  courseId: string;
  title: string;
  order: number;
  duration: string;
  description: string;
  imageUrl: string | null;
  hasPdf: boolean;
  pdfUrl: string | null;
  pdfPages: number | null;
  notes: ApiLessonNote[];
  hasQuiz: boolean;
  quizDurationSeconds: number | null;
  quizzes: ApiQuizRef[];
  createdAt: string;
  updatedAt: string;
  course?: { id: string; slug: string; title: string };
}

export interface ApiTeacherOwnCourseDetail extends ApiCourseSummary {
  quizzes: ApiQuizRef[];
  lessons: ApiTeacherOwnLesson[];
}

export interface ApiTeacherQuizOption {
  id: string;
  text: string | null;
  imageUrl: string | null;
  contentType: ApiContentType;
  codeLanguage: ApiCodeLanguage | null;
  order: number;
}

export interface ApiTeacherQuizQuestion {
  id: string;
  question: string;
  imageUrl: string | null;
  contentType: ApiContentType;
  codeLanguage: ApiCodeLanguage | null;
  correctIndex: number;
  order: number;
  options: ApiTeacherQuizOption[];
}

/** Quiz of a single lesson (legacy editor). */
export interface ApiTeacherQuiz {
  lessonId: string;
  lessonTitle: string;
  quizId: string | null;
  title: string;
  durationMinutes: number;
  questions: ApiTeacherQuizQuestion[];
}

export interface ApiTeacherQuizSummary {
  id: string;
  title: string;
  description: string;
  durationSeconds: number;
  questionCount: number;
  attemptCount: number;
  lessons: { id: string; title: string; course: { slug: string; title: string } }[];
  courses: { id: string; slug: string; title: string }[];
  updatedAt: string;
}

export interface ApiTeacherQuizDetail {
  id: string;
  title: string;
  description: string;
  durationSeconds: number;
  durationMinutes: number;
  questions: ApiTeacherQuizQuestion[];
  lessons: {
    id: string;
    title: string;
    order: number;
    course: { id: string; slug: string; title: string };
  }[];
  courses: { id: string; slug: string; title: string }[];
  attemptCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface ApiQuizTargetCourse {
  id: string;
  slug: string;
  title: string;
  lessons: { id: string; title: string; order: number }[];
}

export interface ApiTeacherStudent {
  id: string;
  fullName: string;
  phone: string;
  parentPhone: string | null;
  email: string | null;
  grade: string | null;
  avatarInitials: string;
  avatarUrl: string | null;
  courses: {
    id: string;
    slug: string;
    title: string;
    progress: number;
    completedLessons: number;
    totalLessons: number;
    enrolledAt: string;
  }[];
  averageProgress: number;
  quizAttempts: number;
  averageScore: number | null;
  lastQuizAt: string | null;
}

export interface ApiTeacherStudentsResponse {
  students: ApiTeacherStudent[];
  pagination: ApiPagination;
}

export interface ApiTeacherStudentDetail {
  student: {
    id: string;
    fullName: string;
    phone: string;
    parentPhone: string | null;
    email: string | null;
    grade: string | null;
    educationLevel: string | null;
    avatarInitials: string;
    avatarUrl: string | null;
    createdAt: string;
  };
  courses: {
    id: string;
    slug: string;
    title: string;
    progress: number;
    enrolledAt: string;
    lessons: { id: string; title: string; order: number; isCompleted: boolean }[];
  }[];
  quizzes: {
    quizId: string;
    title: string;
    attempts: number;
    bestScore: number;
    lastScore: number;
    lastAt: string;
  }[];
  attempts: {
    id: string;
    quizId: string;
    quizTitle: string;
    lessonId: string | null;
    lessonTitle: string | null;
    score: number;
    correctCount: number;
    totalQuestions: number;
    timedOut: boolean;
    completedAt: string;
  }[];
}

export interface ApiVideoState extends ApiLessonVideo {
  duration: string;
  state?: string;
}

/* ------------------ Admin API Types ------------------ */

export type ApiAdminRole = ApiRole;

export interface ApiAdminUser {
  id: string;
  fullName: string;
  email: string | null;
  phone: string;
  parentPhone: string | null;
  educationLevel: string | null;
  grade: string | null;
  role: ApiAdminRole;
  avatarInitials: string;
  avatarUrl: string | null;
  isBlocked: boolean;
  createdAt: string;
}

export type ApiAdminPagination = ApiPagination;

export interface ApiAdminUsersResponse {
  users: ApiAdminUser[];
  pagination: ApiAdminPagination;
}

export interface ApiAdminTeacher {
  id: string;
  slug: string;
  title: string;
  avatarUrl: string | null;
  subjectId: string | null;
  yearsExperience: number;
  about: string;
  credentials: string[];
  createdAt: string;
  user: {
    id: string;
    fullName: string;
    email: string | null;
    phone: string;
    isBlocked: boolean;
  };
  subject: { id: string; name: string } | null;
  ownedSubjects: { id: string; name: string }[];
  _count: {
    courses: number;
    ownedSubjects: number;
    quizzes: number;
  };
}

export interface ApiAdminTeachersResponse {
  teachers: ApiAdminTeacher[];
  pagination: ApiAdminPagination;
}

export interface ApiAdminCreatedTeacher {
  teacher: { id: string; fullName: string; phone: string; email: string | null };
  credentials: { login: string; password: string };
}

export interface ApiAdminSubject {
  id: string;
  name: string;
  icon: string;
  description: string;
  imageUrl: string;
  color: string;
  teacherId: string | null;
  owner: { id: string; slug: string; user: { fullName: string } } | null;
  createdAt: string;
  _count?: { courses: number; teachers: number };
}

export interface ApiAdminSubjectsResponse {
  subjects: ApiAdminSubject[];
}

export interface ApiAdminPlatformReview {
  id: string;
  rating: number;
  comment: string | null;
  createdAt: string;
  student: { id: string; fullName: string; avatarUrl: string | null; avatarInitials: string };
}

export interface ApiAdminPlatformReviewsResponse {
  reviews: ApiAdminPlatformReview[];
  stats: { count: number; averageRating: number };
  pagination: ApiAdminPagination;
}

export interface ApiAdminOverview {
  users: { students: number; teachers: number; admins: number; blocked: number; newStudents30d: number };
  content: {
    subjects: number;
    levels: number;
    courses: number;
    freeCourses: number;
    paidCourses: number;
    lessons: number;
    lessonsWithVideo: number;
    lessonsWithoutVideo: number;
    videosPending: number;
    videosFailed: number;
    quizzes: number;
    notes: number;
  };
  learning: {
    enrollments: number;
    newEnrollments30d: number;
    quizAttempts: number;
    averageQuizScore: number;
  };
  platformRating: { count: number; average: number };
  topTeachers: {
    id: string;
    slug: string;
    name: string;
    isBlocked: boolean;
    students: number;
    rating: number;
    courses: number;
    quizzes: number;
  }[];
}

export type ApiCourseStatus = "EMPTY" | "IN_PROGRESS" | "READY";

export interface ApiAdminCourseStatus {
  id: string;
  slug: string;
  title: string;
  imageUrl: string;
  teacher: { id: string; slug: string; name: string };
  subject: { id: string; name: string };
  level: { id: string; name: string };
  isFree: boolean;
  price: number;
  discountPercent: number;
  status: ApiCourseStatus;
  lessons: number;
  readyVideos: number;
  pendingVideos: number;
  failedVideos: number;
  notes: number;
  quizzes: number;
  students: number;
  completedStudents: number;
  averageProgress: number;
  createdAt: string;
  updatedAt: string;
}

export interface ApiAdminCoursesStatusResponse {
  courses: ApiAdminCourseStatus[];
  pagination: ApiAdminPagination;
}
