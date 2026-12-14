import type {
  JobRecommendation,
  PartnerRecommendation,
  ProfileSuggestions,
} from "./insights";

export type AiConversation = {
  id: number;
  titulo: string;
  atualizadaEm: string;
};

export type AiMessageDto = {
  id: number;
  papel: "UTILIZADOR" | "ASSISTENTE";
  conteudo: string;
  criadaEm: string;
};

export type AiConversationCreated = {
  conversa: AiConversation;
  saudacao: AiMessageDto;
};

// as 3 opções que ficam em cima da caixa de escrever
export type InsightKind = "jobs" | "partners" | "profile";

// conteúdo com cartões dentro de uma resposta da IA
export type RichContent =
  | { kind: "jobs"; items: JobRecommendation[] }
  | { kind: "partners"; items: PartnerRecommendation[] }
  | { kind: "profile"; data: ProfileSuggestions };

// mensagem como o ecrã a mostra
export type UiMessage = {
  id: string;
  role: "user" | "assistant";
  text: string;
  rich?: RichContent;
};