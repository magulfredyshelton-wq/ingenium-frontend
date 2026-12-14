import { api } from "../authentication/api";

export type Job = {
  postId: string;
  title: string;
  description: string;
  companyId: string;
  companyName: string;
  workType: "INTERNSHIP" | "JOB" | "BOTH";
  applicationEnd: string;
  daysLeft: number;
  appliedByMe: boolean;
  tags: string[];
  /** compatibilidade 0-100 (só para estudantes) */
  fit: number | null;
};

export async function getJobs(query = "", minFit = 0): Promise<Job[]> {
  const res = await api.get<Job[]>("/jobs", {
    params: {
      query: query.trim() || undefined,
      minFit: minFit || undefined,
      page: 0,
      size: 50,
    },
  });
  return res.data;
}