"use client";

import {
  IconBriefcase,
  IconBulb,
  IconPencil,
  IconPhoto,
  IconTag,
  IconX,
} from "@tabler/icons-react";
import axios from "axios";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";

import { getSession } from "@/lib/authentication/session";
import { createPost, getTags } from "@/lib/feed/api";
import type { PostType, TagOption } from "@/lib/feed/types";

type Kind = "JOB" | "PROJECT";

const LABEL: Record<Kind | "GENERAL", string> = {
  JOB: "Vaga",
  PROJECT: "Projeto",
  GENERAL: "Publicação",
};

const TYPE_INFO: Record<
  Kind | "GENERAL",
  { hint: string; icon: React.ReactNode; color: string }
> = {
  GENERAL: { hint: "Partilha uma ideia ou novidade", icon: <IconPencil size={22} />, color: "bg-primary" },
  PROJECT: { hint: "Mostra o que construíste e procura parceiros", icon: <IconBulb size={22} />, color: "bg-amber-500" },
  JOB: { hint: "Estágio ou emprego", icon: <IconBriefcase size={22} />, color: "bg-emerald-500" },
};

const WORK_TYPES = [
  {
    value: "INTERNSHIP",
    label: "Estágio",
  },
  {
    value: "JOB",
    label: "Emprego",
  },
  {
    value: "BOTH",
    label: "Estágio ou emprego",
  },
] as const;

export default function PublishPage() {
  const router = useRouter();

  const [role, setRole] = useState<"STUDENT" | "COMPANY" | null>(null);

  const [kind, setKind] = useState<Kind | null>(null);
  /** o tipo escolhe-se antes de entrar no formulário e depois fica fixo */
  const [chosen, setChosen] = useState(false);
  const [title, setTitle] = useState("");
  const [caption, setCaption] = useState("");
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [availableTags, setAvailableTags] = useState<TagOption[]>([]);
  const [tagSearch, setTagSearch] = useState("");
  const [workType, setWorkType] =
    useState<(typeof WORK_TYPES)[number]["value"]>("INTERNSHIP");
  const [applicationEnd, setApplicationEnd] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [image, setImage] = useState<File | null>(null);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [community, setCommunity] = useState<{ id: string; name: string } | null>(null);

  useEffect(() => {
    if (!getSession()) {
      router.replace("/login");
      return;
    }

    const currentRole =
      localStorage.getItem("type") === "COMPANY" ? "COMPANY" : "STUDENT";

    setRole(currentRole);

    // /publish?community=<id>&name=<nome>: publicar dentro de uma comunidade
    const params = new URLSearchParams(window.location.search);
    const communityId = params.get("community");
    if (communityId) {
      setCommunity({ id: communityId, name: params.get("name") ?? "Comunidade" });
    }

    // /publish?type=GENERAL|PROJECT|JOB: vem do botão "Publicar" em leque.
    // Sem tipo válido, a página mostra primeiro a escolha do tipo.
    const wanted = params.get("type");
    const allowed = (
      currentRole === "COMPANY" ? ["JOB", "PROJECT"] : ["GENERAL", "PROJECT"]
    ).filter((t) => !(communityId && t === "JOB")); // vagas não vão para comunidades
    if (wanted && allowed.includes(wanted)) {
      setKind(wanted === "GENERAL" ? null : (wanted as Kind));
      setChosen(true);
    } else if (allowed.length === 1) {
      setKind(allowed[0] === "GENERAL" ? null : (allowed[0] as Kind));
      setChosen(true);
    }

    getTags()
      .then(setAvailableTags)
      .catch(() => setAvailableTags([]));
  }, [router]);

  const type: PostType = kind ?? "GENERAL";

  const options: (Kind | "GENERAL")[] = (
    role === "COMPANY" ? ["JOB", "PROJECT"] : ["GENERAL", "PROJECT"]
  ).filter((o) => !(community && o === "JOB")) as (Kind | "GENERAL")[];

  const filteredTags = useMemo(
    () =>
      availableTags
        .filter(
          (tag) =>
            !selectedTags.includes(tag.slug) &&
            tag.name.toLowerCase().includes(tagSearch.toLowerCase()),
        )
        .slice(0, 12),
    [availableTags, selectedTags, tagSearch],
  );

  const imagePreview = useMemo(
    () => (image ? URL.createObjectURL(image) : null),
    [image],
  );

  useEffect(
    () => () => {
      if (imagePreview) {
        URL.revokeObjectURL(imagePreview);
      }
    },
    [imagePreview],
  );

  function pick(value: Kind | "GENERAL") {
    setKind(value === "GENERAL" ? null : value);
    setChosen(true);
  }

  function toggleTag(tag: string) {
    setSelectedTags((current) =>
      current.includes(tag)
        ? current.filter((item) => item !== tag)
        : current.length >= 5
          ? current
          : [...current, tag],
    );
  }

  async function submit() {
    setError("");

    if (!caption.trim()) {
      setError("Escreva a legenda da publicação.");
      return;
    }

    <input
      value={title}
      onChange={(event) => setTitle(event.target.value)}
      placeholder={
        type === "JOB"
          ? "Título da vaga"
          : type === "PROJECT"
            ? "Nome do projeto"
            : "Assunto da foto (opcional)"
      }
      maxLength={120}
      className="h-11 w-full rounded-lg bg-surface px-3 text-sm font-semibold text-navy outline-none"
    />;

    if (type === "JOB" && !applicationEnd) {
      setError("Indique o fim das candidaturas.");
      return;
    }

    // a base de dados exige data de fim nos estágios (sem ela dava erro)
    if (type === "JOB" && workType === "INTERNSHIP" && !endDate) {
      setError("Indique a data de fim do estágio.");
      return;
    }

    if (type === "JOB" && startDate && endDate && endDate < startDate) {
      setError("A data de fim não pode ser antes da data de início.");
      return;
    }

    if (image && image.size > 5 * 1024 * 1024) {
      setError("A imagem deve ter no máximo 5 MB.");
      return;
    }

    setSending(true);

    try {
      const result = await createPost(
        {
          type,
          title: title.trim() || undefined,
          content: caption.trim(),
          tags: selectedTags,
          communityId: community?.id,
          ...(type === "JOB"
            ? {
                workType,
                applicationStart: new Date().toISOString().slice(0, 10),
                applicationEnd,
                ...(workType !== "JOB"
                  ? {
                      startDate: startDate || undefined,
                      endDate: endDate || undefined,
                    }
                  : {}),
              }
            : {}),
        },
        image ? [image] : [],
      );

      if (result.mediaFailed) {
        window.alert("A publicação foi criada, mas a imagem não foi enviada.");
      }

      // o feed não mostra os próprios posts: o perfil (ou a comunidade) mostra
      router.replace(community ? `/communities/${community.id}` : "/profile");
    } catch (err) {
      setError(
        axios.isAxiosError(err)
          ? (err.response?.data?.error ??
              "Não foi possível publicar. Tente de novo.")
          : "Erro de ligação ao servidor.",
      );
      setSending(false);
    }
  }

  if (!role) {
    return null;
  }

  // ---------- 1.º passo: escolher o tipo (depois já não se muda) ----------
  if (!chosen) {
    return (
      <div className="fixed inset-0 z-50 flex h-dvh flex-col bg-white md:mx-auto md:max-w-xl md:border-x">
        <header className="flex items-center gap-3 border-b px-4 py-3">
          <button onClick={() => router.back()} aria-label="Fechar" className="text-navy/60">
            <IconX size={24} />
          </button>
          <h1 className="min-w-0 flex-1 truncate font-semibold text-navy">
            O que queres publicar?
            {community && (
              <span className="block truncate text-xs font-normal text-primary">em {community.name}</span>
            )}
          </h1>
        </header>

        <div className="flex flex-1 flex-col justify-center gap-3 p-6">
          {options.map((option, i) => {
            const info = TYPE_INFO[option];
            return (
              <button
                key={option}
                type="button"
                onClick={() => pick(option)}
                className="flex items-center gap-4 rounded-2xl border p-4 text-left hover:border-primary hover:bg-primary/5"
                style={{ animation: `ing-pop .3s ${i * 70}ms cubic-bezier(.2,.8,.2,1) both` }}
              >
                <span className={`grid size-12 shrink-0 place-items-center rounded-full text-white ${info.color}`}>
                  {info.icon}
                </span>
                <span>
                  <span className="block font-semibold text-navy">{LABEL[option]}</span>
                  <span className="block text-sm text-navy/60">{info.hint}</span>
                </span>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex h-dvh flex-col bg-white md:mx-auto md:max-w-xl md:border-x">
      <header className="flex items-center gap-3 border-b px-4 py-3">
        <button
          onClick={() => router.back()}
          aria-label="Fechar"
          className="text-navy/60"
        >
          <IconX size={24} />
        </button>

        <h1 className="min-w-0 flex-1 truncate font-semibold text-navy">
          {LABEL[type]}
          {community && (
            <span className="block truncate text-xs font-normal text-primary">
              em {community.name}
            </span>
          )}
        </h1>

        <button
          onClick={submit}
          disabled={sending}
          className="rounded-full bg-primary px-4 py-1.5 text-sm font-semibold text-white disabled:opacity-50"
        >
          {sending ? "A publicar..." : "Publicar"}
        </button>
      </header>

      <div className="flex-1 space-y-4 overflow-y-auto p-4">
        {type !== "GENERAL" && (
          <input
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder={type === "JOB" ? "Título da vaga" : "Nome do projeto"}
            maxLength={120}
            className="h-11 w-full rounded-lg bg-surface px-3 text-sm font-semibold text-navy outline-none"
          />
        )}

        {type === "JOB" && (
          <div className="grid grid-cols-2 gap-3">
            <select
              value={workType}
              onChange={(event) =>
                setWorkType(event.target.value as typeof workType)
              }
              className="h-11 rounded-lg bg-surface px-3 text-sm text-navy outline-none"
            >
              {WORK_TYPES.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </select>

            <input
              type="date"
              value={applicationEnd}
              onChange={(event) => setApplicationEnd(event.target.value)}
              min={new Date().toISOString().slice(0, 10)}
              aria-label="Fim das candidaturas"
              className="h-11 rounded-lg bg-surface px-3 text-sm text-navy outline-none"
            />
          </div>
        )}

        {type === "JOB" && workType !== "JOB" && (
          <div className="grid grid-cols-2 gap-3">
            <label className="space-y-1 text-xs text-navy/60">
              Início do estágio
              <input
                type="date"
                value={startDate}
                onChange={(event) => setStartDate(event.target.value)}
                className="h-11 w-full rounded-lg bg-surface px-3 text-sm text-navy outline-none"
              />
            </label>

            <label className="space-y-1 text-xs text-navy/60">
              Fim do estágio{workType === "INTERNSHIP" ? " *" : ""}
              <input
                type="date"
                value={endDate}
                min={startDate || undefined}
                onChange={(event) => setEndDate(event.target.value)}
                className="h-11 w-full rounded-lg bg-surface px-3 text-sm text-navy outline-none"
              />
            </label>
          </div>
        )}

        <textarea
          value={caption}
          onChange={(event) => setCaption(event.target.value)}
          placeholder={
            type === "JOB"
              ? "Descreva a vaga, requisitos e como candidatar-se..."
              : type === "PROJECT"
                ? "Descreva o projeto e que parceiros procura..."
                : "Escreva a legenda da publicação..."
          }
          maxLength={2000}
          rows={6}
          className="w-full resize-none rounded-lg bg-surface p-3 text-sm text-navy outline-none"
        />

        <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-dashed p-3 text-sm text-navy/70">
          <IconPhoto size={20} className="text-primary" />

          <span>{image ? image.name : "Anexar imagem"}</span>

          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="hidden"
            onChange={(event) => setImage(event.target.files?.[0] ?? null)}
          />
        </label>

        {imagePreview && (
          <img
            src={imagePreview}
            alt="Pré-visualização"
            className="max-h-64 w-full rounded-xl object-cover"
          />
        )}

        <div className="rounded-xl bg-surface p-3">
          <div className="flex items-center gap-2">
            <IconTag size={18} className="text-primary" />

            <input
              value={tagSearch}
              onChange={(event) => setTagSearch(event.target.value)}
              placeholder="Procurar tags"
              className="h-9 min-w-0 flex-1 bg-transparent text-sm text-navy outline-none"
            />

            <span className="text-xs text-navy/50">
              {selectedTags.length}/5
            </span>
          </div>

          <div className="mt-2 flex flex-wrap gap-2">
            {selectedTags.map((tag) => (
              <button
                key={tag}
                type="button"
                onClick={() => toggleTag(tag)}
                className="rounded-full bg-primary px-3 py-1 text-xs text-white"
              >
                #{tag} ×
              </button>
            ))}

            {filteredTags.map((tag) => (
              <button
                key={tag.slug}
                type="button"
                onClick={() => toggleTag(tag.slug)}
                className="rounded-full border border-primary/30 px-3 py-1 text-xs text-primary"
              >
                #{tag.name}
              </button>
            ))}
          </div>
        </div>

        {error && (
          <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">
            {error}
          </p>
        )}
      </div>

    </div>
  );
}