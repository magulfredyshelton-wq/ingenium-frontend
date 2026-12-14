"use client";

import { IconSend } from "@tabler/icons-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { addComment, getComments } from "./api";
import type { FeedComment } from "./types";

export default function Comments({
  postId,
  onAdded,
}: {
  postId: string;
  onAdded: () => void;
}) {
  const [items, setItems] = useState<FeedComment[]>([]);
  const [loading, setLoading] = useState(true);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    getComments(postId)
      .then(setItems)
      .catch(() => setError("Não foi possível carregar os comentários."))
      .finally(() => setLoading(false));
  }, [postId]);

  async function submit(e: React.SyntheticEvent<HTMLFormElement>) {
    e.preventDefault();
    const content = text.trim();
    if (!content || sending) return;
    setSending(true);
    setError("");
    try {
      const c = await addComment(postId, content);
      setItems((prev) => [...prev, c]);
      setText("");
      onAdded();
    } catch {
      setError("Não foi possível comentar.");
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="fade-in mt-3 space-y-3 border-t pt-3">
      {loading && (
        <div className="space-y-2">
          <div className="skeleton h-9 w-3/4" />
          <div className="skeleton h-9 w-1/2" />
        </div>
      )}
      {items.map((c) => (
        <div key={c.id} className="rise flex gap-2">
          <span className="grid size-7 shrink-0 place-items-center rounded-full bg-primary/10 text-xs font-semibold text-primary">
            {c.author.name[0]}
          </span>
          <div className="min-w-0 rounded-xl bg-surface px-3 py-1.5">
            <Link
              href={`/profile/${c.author.id}`}
              className="text-xs font-semibold text-navy hover:underline"
            >
              {c.author.name}
            </Link>
            <p className="whitespace-pre-wrap break-words text-sm text-navy/80">{c.content}</p>
          </div>
        </div>
      ))}
      {error && <p className="text-xs text-red-600">{error}</p>}
      <form onSubmit={submit} className="flex items-center gap-2">
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Escreva um comentário..."
          maxLength={500}
          className="h-10 min-w-0 flex-1 rounded-full bg-surface px-4 text-sm text-navy outline-none"
        />
        <button
          type="submit"
          disabled={!text.trim() || sending}
          aria-label="Enviar comentário"
          className="grid size-10 place-items-center rounded-full bg-primary text-white disabled:opacity-40"
        >
          <IconSend size={18} />
        </button>
      </form>
    </div>
  );
}