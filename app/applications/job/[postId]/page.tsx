"use client";

import {
  IconArrowLeft,
  IconEye,
  IconMessageCircle,
  IconStar,
  IconX,
} from "@tabler/icons-react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  STATUS,
  errorMessage,
  getCandidates,
  setApplicationStatus,
  type ApplicationStatus,
  type Candidate,
} from "@/lib/applications/api";
import { getSession } from "@/lib/authentication/session";
import { publicUrl } from "@/lib/feed/api";
import { timeAgo } from "@/lib/time";

type Action = Exclude<ApplicationStatus, "SUBMITTED">;

const ACTIONS: { status: Action; label: string; icon: React.ReactNode }[] = [
  { status: "VIEWED", label: "Marcar como vista", icon: <IconEye size={18} /> },
  { status: "SHORTLISTED", label: "Pré-selecionar", icon: <IconStar size={18} /> },
  { status: "REJECTED", label: "Não avançar", icon: <IconX size={18} /> },
];

export default function CandidatesPage() {
  const { postId } = useParams<{ postId: string }>();
  const router = useRouter();

  const [items, setItems] = useState<Candidate[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!getSession()) {
      router.replace("/login");
      return;
    }

    getCandidates(postId)
      .then(setItems)
      .catch((err) => setError(errorMessage(err, "Não foi possível carregar os candidatos.")))
      .finally(() => setLoading(false));
  }, [postId, router]);

  async function change(c: Candidate, status: Action) {
    if (c.status === status) return;
    const before = c.status;

    setItems((prev) => prev.map((x) => (x.id === c.id ? { ...x, status } : x)));
    try {
      await setApplicationStatus(c.id, status);
    } catch {
      setItems((prev) => prev.map((x) => (x.id === c.id ? { ...x, status: before } : x)));
      window.alert("Não foi possível actualizar. Tenta de novo.");
    }
  }

  return (
    <div className="mx-auto max-w-2xl space-y-3 p-4 pb-24 md:pb-4">
      <div className="flex items-center gap-2">
        <button
          onClick={() => router.back()}
          aria-label="Voltar"
          className="grid size-9 place-items-center rounded-full text-navy/60 hover:bg-surface"
        >
          <IconArrowLeft size={20} />
        </button>
        <h1 className="flex-1 text-base font-semibold text-navy">
          Candidatos{!loading && !error ? ` (${items.length})` : ""}
        </h1>
      </div>

      {loading && <p className="text-sm text-navy/60">A carregar...</p>}
      {error && <p className="text-sm text-red-600">{error}</p>}

      {!loading && !error && items.length === 0 && (
        <p className="py-8 text-center text-sm text-navy/60">
          Ainda ninguém se candidatou a esta vaga.
        </p>
      )}

      {items.map((c) => (
        <article key={c.id} className="rounded-2xl border bg-white p-4 shadow-sm">
          <div className="flex items-start gap-3">
            <Link href={`/profile/${c.studentId}`} className="shrink-0">
              {c.avatarKey ? (
                <img
                  src={publicUrl(c.avatarKey)}
                  alt=""
                  className="size-11 rounded-full object-cover"
                />
              ) : (
                <span className="grid size-11 place-items-center rounded-full bg-primary/10 font-semibold text-primary">
                  {c.name[0]?.toUpperCase()}
                </span>
              )}
            </Link>

            <div className="min-w-0 flex-1">
              <Link
                href={`/profile/${c.studentId}`}
                className="block truncate font-semibold text-navy hover:underline"
              >
                {c.name}
              </Link>
              <p className="truncate text-xs text-navy/60">
                @{c.username}
                {c.courseName ? ` · ${c.courseName}` : ""}
              </p>
              <p className="text-xs text-navy/50">há {timeAgo(c.createdAt)}</p>
            </div>

            <span
              className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-medium ${STATUS[c.status].className}`}
            >
              {STATUS[c.status].label}
            </span>
          </div>

          {c.message && (
            <p className="mt-3 whitespace-pre-wrap break-words rounded-xl bg-surface p-3 text-sm text-navy/80">
              {c.message}
            </p>
          )}

          <div className="mt-3 flex items-center gap-2">
            {ACTIONS.map((a) => (
              <button
                key={a.status}
                onClick={() => change(c, a.status)}
                aria-label={a.label}
                title={a.label}
                aria-pressed={c.status === a.status}
                className={`grid size-9 place-items-center rounded-full border ${
                  c.status === a.status
                    ? "border-primary bg-primary text-white"
                    : "text-navy/60 hover:bg-surface"
                }`}
              >
                {a.icon}
              </button>
            ))}

            <Link
              href={`/chat/${c.studentId}`}
              aria-label="Enviar mensagem"
              title="Enviar mensagem"
              className="ml-auto grid size-9 place-items-center rounded-full border text-navy/60 hover:bg-surface"
            >
              <IconMessageCircle size={18} />
            </Link>
          </div>
        </article>
      ))}
    </div>
  );
}