"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  createAiConversation,
  deleteAiConversation,
  getAiMessages,
  listAiConversations,
  streamAiAnswer,
} from "./api";
import {
  getJobRecommendations,
  getPartnerRecommendations,
  getProfileSuggestions,
} from "./insights";
import type {
  AiConversation,
  AiMessageDto,
  InsightKind,
  RichContent,
  UiMessage,
} from "./types";

function toUi(m: AiMessageDto): UiMessage {
  return {
    id: String(m.id),
    role: m.papel === "UTILIZADOR" ? "user" : "assistant",
    text: m.conteudo,
  };
}

function isAbort(err: unknown) {
  return err instanceof DOMException && err.name === "AbortError";
}

const QUESTION: Record<InsightKind, string> = {
  jobs: "Recomenda-me vagas.",
  partners: "Recomenda-me parceiros.",
  profile: "Quero melhorar o meu perfil.",
};

export function useAiChat() {
  const [conversations, setConversations] = useState<AiConversation[]>([]);
  const [activeId, setActiveId] = useState<number | null>(null);
  const [messages, setMessages] = useState<UiMessage[]>([]);
  const [streaming, setStreaming] = useState(false);
  const [insightLoading, setInsightLoading] = useState(false);
  const [error, setError] = useState("");

  const abortRef = useRef<AbortController | null>(null);
  const initRef = useRef(false);

  const fail = (err: unknown) =>
    setError(err instanceof Error ? err.message : "Ocorreu um erro.");

  const newConversation = useCallback(async () => {
    setError("");
    try {
      const created = await createAiConversation();
      setActiveId(created.conversa.id);
      setMessages([toUi(created.saudacao)]);
      setConversations((prev) => [created.conversa, ...prev]);
      return created.conversa.id;
    } catch (err) {
      fail(err);
      return null;
    }
  }, []);

  const openConversation = useCallback(async (id: number) => {
    setError("");
    setActiveId(id);
    setMessages([]);
    try {
      const list = await getAiMessages(id);
      setMessages(list.map(toUi));
    } catch (err) {
      fail(err);
    }
  }, []);

  // chamada uma só vez, quando a bolha abre: abre a última conversa ou cria uma
  const init = useCallback(async () => {
    if (initRef.current) return;
    initRef.current = true;
    try {
      const list = await listAiConversations();
      setConversations(list);
      if (list.length > 0) await openConversation(list[0].id);
      else await newConversation();
    } catch (err) {
      initRef.current = false;
      fail(err);
    }
  }, [openConversation, newConversation]);

  const removeConversation = useCallback(
    async (id: number) => {
      try {
        await deleteAiConversation(id);
        setConversations((prev) => prev.filter((c) => c.id !== id));
        if (activeId === id) {
          setActiveId(null);
          setMessages([]);
        }
      } catch (err) {
        fail(err);
      }
    },
    [activeId],
  );

  // pergunta de texto livre (resposta em streaming)
  const send = useCallback(
    async (text: string) => {
      const msg = text.trim();
      if (!msg || streaming || insightLoading) return;
      setError("");

      let convId = activeId;
      if (convId === null) {
        convId = await newConversation();
        if (convId === null) return;
      }
      const id = convId;

      const stamp = Date.now();
      const answerId = `a${stamp}`;
      setMessages((prev) => [
        ...prev,
        { id: `u${stamp}`, role: "user", text: msg },
        { id: answerId, role: "assistant", text: "" },
      ]);
      setStreaming(true);

      const controller = new AbortController();
      abortRef.current = controller;

      try {
        const title = await streamAiAnswer(
          id,
          msg,
          (t) =>
            setMessages((prev) =>
              prev.map((m) =>
                m.id === answerId ? { ...m, text: m.text + t } : m,
              ),
            ),
          controller.signal,
        );
        if (title) {
          setConversations((prev) =>
            prev.map((c) => (c.id === id ? { ...c, titulo: title } : c)),
          );
        }
      } catch (err) {
        if (!isAbort(err)) {
          fail(err);
          setMessages((prev) =>
            prev.filter((m) => !(m.id === answerId && m.text === "")),
          );
        }
      } finally {
        setStreaming(false);
        abortRef.current = null;
      }
    },
    [activeId, streaming, insightLoading, newConversation],
  );

  // as 3 opções: vagas, parceiros e melhorar o perfil
  const askInsight = useCallback(
    async (kind: InsightKind, goal?: string) => {
      if (streaming || insightLoading) return;
      setError("");

      if (activeId === null) {
        if ((await newConversation()) === null) return;
      }

      const cleanGoal = kind === "jobs" ? undefined : goal?.trim() || undefined;
      const stamp = Date.now();
      const answerId = `a${stamp}`;
      const question = cleanGoal
        ? `${QUESTION[kind]} Objetivo: ${cleanGoal}`
        : QUESTION[kind];

      setMessages((prev) => [
        ...prev,
        { id: `u${stamp}`, role: "user", text: question },
        { id: answerId, role: "assistant", text: "" },
      ]);
      setInsightLoading(true);

      const reply = (text: string, rich?: RichContent) =>
        setMessages((prev) =>
          prev.map((m) => (m.id === answerId ? { ...m, text, rich } : m)),
        );

      try {
        if (kind === "jobs") {
          const items = await getJobRecommendations();
          if (items.length === 0) {
            reply("Ainda não encontrei vagas que combinem com o seu perfil.");
          } else {
            reply(
              "Encontrei estas vagas que combinam com o seu perfil. Explico o porquê de cada uma:",
              { kind: "jobs", items },
            );
          }
        } else if (kind === "partners") {
          const items = await getPartnerRecommendations(cleanGoal);
          if (items.length === 0) {
            reply("Ainda não encontrei parceiros para si.");
          } else {
            reply(
              "Estas pessoas podem ser bons parceiros para si. Explico o que vos liga:",
              { kind: "partners", items },
            );
          }
        } else {
          const data = await getProfileSuggestions(cleanGoal);
          reply("Analisei o seu perfil. Aqui está o que encontrei:", {
            kind: "profile",
            data,
          });
        }
      } catch (err) {
        fail(err);
        setMessages((prev) => prev.filter((m) => m.id !== answerId));
      } finally {
        setInsightLoading(false);
      }
    },
    [activeId, streaming, insightLoading, newConversation],
  );

  const stop = useCallback(() => abortRef.current?.abort(), []);

  // se sair da página a meio da resposta, corta o streaming
  useEffect(() => () => abortRef.current?.abort(), []);

  return {
    conversations,
    activeId,
    messages,
    streaming,
    busy: streaming || insightLoading,
    error,
    init,
    newConversation,
    openConversation,
    removeConversation,
    send,
    askInsight,
    stop,
  };
}