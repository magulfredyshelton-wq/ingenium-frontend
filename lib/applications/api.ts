import axios from "axios";
import { api } from "../authentication/api";

export type ApplicationStatus = "SUBMITTED" | "VIEWED" | "SHORTLISTED" | "REJECTED";

export const STATUS: Record<ApplicationStatus, { label: string; className: string }> = {
  SUBMITTED: { label: "Enviada", className: "bg-surface text-navy/70" },
  VIEWED: { label: "Vista", className: "bg-primary/10 text-primary" },
  SHORTLISTED: { label: "Pré-selecionado", className: "bg-green-100 text-green-700" },
  REJECTED: { label: "Não avançou", className: "bg-red-50 text-red-600" },
};

export type Candidate = {
  id: string;
  studentId: string;
  name: string;
  username: string;
  avatarKey: string | null;
  courseName: string | null;
  message: string | null;
  status: ApplicationStatus;
  createdAt: string;
};

export type MyApplication = {
  id: string;
  postId: string;
  jobTitle: string;
  companyId: string;
  companyName: string;
  workType: "INTERNSHIP" | "JOB" | "BOTH";
  jobOpen: boolean;
  status: ApplicationStatus;
  createdAt: string;
};

export type MyJob = {
  postId: string;
  title: string;
  workType: "INTERNSHIP" | "JOB" | "BOTH";
  applicationEnd: string;
  open: boolean;
  applicationsCount: number;
  newCount: number;
};

export type JobFit = {
  postId: string;
  score: number;
  minScore: number;
  workTypeOk: boolean;
  commonTags: string[];
  relatedTags: string[];
  missingTags: string[];
  issues: string[];
  canApply: boolean;
  alreadyApplied: boolean;
  minMessage: number;
  maxMessage: number;
};

export function errorMessage(err: unknown, fallback: string): string {
  if (axios.isAxiosError(err)) {
    return err.response?.data?.error ?? fallback;
  }
  return fallback;
}

export async function applyToJob(postId: string, message?: string): Promise<void> {
  await api.post(`/jobs/${postId}/apply`, { message: message ?? null });
}

export async function withdrawApplication(postId: string): Promise<void> {
  await api.delete(`/jobs/${postId}/apply`);
}

export async function getJobFit(postId: string): Promise<JobFit> {
  const res = await api.get<JobFit>(`/jobs/${postId}/fit`);
  return res.data;
}

export async function getMyApplications(): Promise<MyApplication[]> {
  const res = await api.get<MyApplication[]>("/applications/mine");
  return res.data;
}

export async function getMyJobs(): Promise<MyJob[]> {
  const res = await api.get<MyJob[]>("/jobs/mine");
  return res.data;
}

export async function getCandidates(postId: string): Promise<Candidate[]> {
  const res = await api.get<Candidate[]>(`/jobs/${postId}/applications`);
  return res.data;
}

export async function setApplicationStatus(
  id: string,
  status: Exclude<ApplicationStatus, "SUBMITTED">,
): Promise<void> {
  await api.post(`/applications/${id}/status`, { status });
}