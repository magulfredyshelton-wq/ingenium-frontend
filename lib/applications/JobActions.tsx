"use client";

import {
  IconFileCheck,
  IconFilePlus,
  IconUsers,
} from "@tabler/icons-react";
import Link from "next/link";
import { useState } from "react";
import { getSession } from "@/lib/authentication/session";
import ShareButton from "@/lib/sharing/ShareButton";
import ApplyDialog from "./ApplyDialog";
import { errorMessage, withdrawApplication } from "./api";

export default function JobActions({
  postId,
  companyId,
  appliedByMe,
  applicationsCount,
  showShare = false,
  title,
}: {
  postId: string;
  companyId: string;
  appliedByMe: boolean;
  applicationsCount: number;
  /** o PostCard já tem o seu botão de partilhar; a página de vagas não */
  showShare?: boolean;
  title?: string | null;
}) {
  const session = getSession();
  const myId = session?.userId;
  const role =
    typeof window === "undefined"
      ? null
      : localStorage.getItem("type");

  const [applied, setApplied] = useState(appliedByMe);
  const [busy, setBusy] = useState(false);
  const [applying, setApplying] = useState(false);
  const [justApplied, setJustApplied] = useState(false);

  async function toggle() {
    if (busy) return;

    if (!applied) {
      setApplying(true);
      return;
    }

    if (!window.confirm("Retirar a tua candidatura a esta vaga?")) return;

    setBusy(true);
    try {
      await withdrawApplication(postId);
      setApplied(false);
    } catch (err) {
      window.alert(
        errorMessage(err, "Não foi possível concluir. Tenta de novo."),
      );
    } finally {
      setBusy(false);
    }
  }

  if (!session) return null;

  return (
    <span className="inline-flex items-center gap-4">
      {companyId === myId ? (
        <Link
          href={`/applications/job/${postId}`}
          aria-label="Ver candidatos"
          title="Ver candidatos"
          className="flex items-center gap-1.5 text-primary"
        >
          <IconUsers size={20} />
          {applicationsCount}
        </Link>
      ) : role === "STUDENT" ? (
        <button
          type="button"
          onClick={toggle}
          disabled={busy}
          aria-pressed={applied}
          aria-label={applied ? "Retirar candidatura" : "Candidatar-me"}
          title={
            applied
              ? "Candidatura enviada (tocar para retirar)"
              : "Candidatar-me"
          }
          className={`flex items-center gap-1.5 text-sm disabled:opacity-40 ${
            applied ? "text-green-600" : "text-primary"
          }`}
        >
          {applied ? (
            <IconFileCheck size={20} className={justApplied ? "beat" : ""} />
          ) : (
            <IconFilePlus size={20} />
          )}
          <span className="hidden sm:inline">
            {applied ? "Candidatado" : "Candidatar"}
          </span>
        </button>
      ) : null}

      {showShare && (
        <ShareButton postId={postId} title={title} className="text-primary" />
      )}

      {applying && (
        <ApplyDialog
          postId={postId}
          onClose={() => setApplying(false)}
          onApplied={() => {
            setApplied(true);
            setJustApplied(true);
          }}
        />
      )}
    </span>
  );
}