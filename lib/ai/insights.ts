import axios from "axios";
import { api } from "@/lib/authentication/api";

// formatos iguais aos DTOs do backend (RecomendacaoDtos e PerfilDtos)
export type JobRecommendation = {
  vagaId: string;
  titulo: string;
  pontuacao: number;
  similaridade: number;
  coberturaCompetencias: number;
  competenciasEmComum: string[];
  competenciasEmFalta: string[];
  explicacao: string | null;
};

export type PartnerRecommendation = {
  utilizadorId: string;
  nome: string;
  pontuacao: number;
  similaridade: number;
  competenciasComplementares: string[];
  competenciasEmComum: string[];
  explicacao: string | null;
};

export type ProfileSuggestions = {
  pontuacao: number;
  resumo: string;
  pontosFortes: string[];
  melhorias: string[];
  competenciasSugeridas: string[];
  sobreSugerido: string | null;
};

// os erros da IA vêm como { codigo, mensagem }
function errorMessage(err: unknown, fallback: string): string {
  if (axios.isAxiosError(err)) return err.response?.data?.mensagem ?? fallback;
  return fallback;
}

export async function getJobRecommendations(limit = 5): Promise<JobRecommendation[]> {
  try {
    const res = await api.get<JobRecommendation[]>("/api/ai/recomendacoes/vagas", {
      params: { limite: limit },
    });
    return res.data;
  } catch (err) {
    throw new Error(errorMessage(err, "Não foi possível carregar as vagas."));
  }
}

export async function getPartnerRecommendations(
  goal?: string,
  limit = 5,
): Promise<PartnerRecommendation[]> {
  try {
    const res = await api.get<PartnerRecommendation[]>(
      "/api/ai/recomendacoes/parceiros",
      { params: { limite: limit, objetivo: goal?.trim() || undefined } },
    );
    return res.data;
  } catch (err) {
    throw new Error(errorMessage(err, "Não foi possível carregar os parceiros."));
  }
}

export async function getProfileSuggestions(
  goal?: string,
): Promise<ProfileSuggestions> {
  try {
    const res = await api.post<ProfileSuggestions>(
      "/api/ai/perfil/sugestoes",
      goal?.trim() ? { objetivo: goal.trim() } : undefined,
    );
    return res.data;
  } catch (err) {
    throw new Error(errorMessage(err, "Não foi possível analisar o perfil."));
  }
}