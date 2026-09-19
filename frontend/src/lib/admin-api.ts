import { apiClient, unwrap } from "./api-client";
import {
  ApiAdminTeacher,
  ApiAdminTeachersResponse,
  ApiAdminUser,
  ApiAdminUsersResponse,
  ApiAdminSubject,
  ApiAdminSubjectsResponse,
  ApiAdminPlatformReview,
  ApiAdminPlatformReviewsResponse,
} from "./api-types";

/* ------------------ Users ------------------ */

export interface ListUsersParams {
  page?: number;
  limit?: number;
  role?: "STUDENT" | "TEACHER" | "ADMIN";
  search?: string;
}

export async function listUsers(params: ListUsersParams = {}) {
  return unwrap<ApiAdminUsersResponse>(
    apiClient.get("/admin/users", { params })
  );
}

/* ------------------ Teachers ------------------ */

export interface ListTeachersParams {
  page?: number;
  limit?: number;
  subjectId?: string;
  search?: string;
}

export async function listTeachers(params: ListTeachersParams = {}) {
  return unwrap<ApiAdminTeachersResponse>(
    apiClient.get("/admin/teachers", { params })
  );
}

export interface CreateTeacherInput {
  fullName: string;
  email: string;
  password: string;
  phone: string;
  subjectId: string;
  title: string;
  avatarUrl: string;
  yearsExperience?: number;
  about: string;
  credentials?: string[];
  slug?: string;
}

export async function createTeacher(input: CreateTeacherInput) {
  return unwrap<{ teacher: ApiAdminTeacher }>(
    apiClient.post("/admin/teachers", input)
  );
}

export async function blockTeacher(teacherId: string) {
  return unwrap<{ teacher: ApiAdminTeacher }>(
    apiClient.patch(`/admin/teachers/${teacherId}/block`)
  );
}

export async function unblockTeacher(teacherId: string) {
  return unwrap<{ teacher: ApiAdminTeacher }>(
    apiClient.patch(`/admin/teachers/${teacherId}/unblock`)
  );
}

export async function deleteTeacher(teacherId: string) {
  return unwrap<{ teacher: ApiAdminTeacher }>(
    apiClient.delete(`/admin/teachers/${teacherId}`)
  );
}

/* ------------------ Subjects ------------------ */

export async function listSubjects() {
  return unwrap<ApiAdminSubjectsResponse>(
    apiClient.get("/admin/subjects")
  );
}

export interface CreateSubjectInput {
  name: string;
  icon: string;
  description: string;
  imageUrl: string;
  color: string;
}

export async function createSubject(input: CreateSubjectInput) {
  return unwrap<{ subject: ApiAdminSubject }>(
    apiClient.post("/admin/subjects", input)
  );
}

export interface UpdateSubjectInput {
  name?: string;
  icon?: string;
  description?: string;
  imageUrl?: string;
  color?: string;
}

export async function updateSubject(subjectId: string, input: UpdateSubjectInput) {
  return unwrap<{ subject: ApiAdminSubject }>(
    apiClient.patch(`/admin/subjects/${subjectId}`, input)
  );
}

export async function deleteSubject(subjectId: string) {
  return unwrap<{ subject: ApiAdminSubject }>(
    apiClient.delete(`/admin/subjects/${subjectId}`)
  );
}

/* ------------------ Platform Reviews ------------------ */

export interface ListPlatformReviewsParams {
  page?: number;
  limit?: number;
}

export async function listPlatformReviews(params: ListPlatformReviewsParams = {}) {
  return unwrap<ApiAdminPlatformReviewsResponse>(
    apiClient.get("/admin/reviews/platform", { params })
  );
}