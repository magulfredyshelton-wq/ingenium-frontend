"use client";

import { IconSearch, IconX } from "@tabler/icons-react";
import { useEffect, useRef, useState } from "react";
import { getFeed } from "@/lib/feed/api";
import PostCard from "@/lib/feed/PostCard";
import NotificationBell from "@/lib/notifications/NotificationBell";
import type { FeedItem } from "@/lib/feed/types";
import {
  getPostsByUsername,
  normalizeUsername,
} from "@/lib/search/api";

export default function HomePage() {
  const [input, setInput] = useState("");
  const [username, setUsername] = useState("");
  const [items, setItems] = useState<FeedItem[]>([]);
  const [page, setPage] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [formError, setFormError] = useState("");
  const [reload, setReload] = useState(0);

  const requestSeq = useRef(0);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    const seq = ++requestSeq.current;
    const controller = new AbortController();
    abortRef.current = controller;

    setLoading(true);
    setError("");
    if (page === 0) setItems([]);

    const request = username
      ? getPostsByUsername(username, page, controller.signal)
      : getFeed(page);

    void request
      .then((data) => {
        if (
          controller.signal.aborted ||
          requestSeq.current !== seq
        ) {
          return;
        }

        setItems((previous) => [
          ...new Map(
            (page === 0
              ? data.items
              : [...previous, ...data.items]
            ).map((post) => [post.postId, post]),
          ).values(),
        ]);

        setHasMore(data.hasMore);
      })
      .catch(() => {
        if (
          controller.signal.aborted ||
          requestSeq.current !== seq
        ) {
          return;
        }

        setError(
          username
            ? "Não foi possível pesquisar as publicações."
            : "Não foi possível carregar o feed.",
        );
      })
      .finally(() => {
        if (
          !controller.signal.aborted &&
          requestSeq.current === seq
        ) {
          setLoading(false);
        }
      });

    return () => controller.abort();
  }, [username, page, reload]);

  function applySearch(value: string) {
    const next = normalizeUsername(value);

    if (next && !/^[a-z0-9_.]{3,30}$/.test(next)) {
      setFormError(
        "Introduza o username completo: "
        + "3 a 30 letras, números, _ ou .",
      );
      return;
    }

    abortRef.current?.abort();
    requestSeq.current++;

    setInput(next);
    setUsername(next);
    setPage(0);
    setItems([]);
    setHasMore(false);
    setLoading(true);
    setError("");
    setFormError("");
    setReload((value) => value + 1);
  }

  return (
    <div className="mx-auto max-w-2xl space-y-4 p-4 pb-24 md:pb-4">
      <div className="flex items-center gap-2">
        <h2 className="flex-1 text-lg font-semibold text-navy">
          Início
        </h2>
        <NotificationBell />
      </div>

      <form
        role="search"
        aria-label="Pesquisar publicaçõs por username"
        onSubmit={(event) => {
          event.preventDefault();
          applySearch(input);
        }}
        className="flex items-center gap-2"
      >
        <label className="flex min-w-0 flex-1 items-center gap-2 rounded-xl border bg-white px-3 py-2">
          <IconSearch
            size={20}
            aria-hidden="true"
            className="shrink-0 text-navy/50"
          />
          <span className="sr-only">
            Username completo do autor
          </span>
          <input
            type="search"
            value={input}
            onChange={(event) => setInput(event.target.value)}
            maxLength={31}
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            placeholder="Pesquise por empresas ou estudantes"
            className="min-w-0 w-full bg-transparent text-sm text-navy outline-none"
          />
        </label>

        <button
          type="submit"
          className="rounded-xl bg-primary px-3 py-2 text-sm font-semibold text-white"
        >
          Pesquisar
        </button>

        {(input || username) && (
          <button
            type="button"
            onClick={() => applySearch("")}
            aria-label="Limpar pesquisa e voltar ao feed"
            title="Voltar ao feed"
            className="rounded-xl border p-2 text-navy/60"
          >
            <IconX size={20} aria-hidden="true" />
          </button>
        )}
      </form>

      {formError && (
        <p role="alert" className="text-sm text-red-600">
          {formError}
        </p>
      )}

      {username && (
        <p className="text-sm text-navy/60">
          Publicações de @{username}
        </p>
      )}

      {items.map((post) => (
        <PostCard key={post.postId} post={post} />
      ))}

      {loading && (
        <p
          role="status"
          className="text-center text-sm text-navy/60"
        >
          A carregar...
        </p>
      )}

      {error && (
        <p
          role="alert"
          className="text-center text-sm text-red-600"
        >
          {error}{" "}
          <button
            type="button"
            className="underline"
            onClick={() => setReload((value) => value + 1)}
          >
            Tentar de novo
          </button>
        </p>
      )}

      {!loading && !error && items.length === 0 && (
        <p className="text-center text-sm text-navy/60">
          {username
            ? "Não há publicações para este username."
            : "Ainda não há publicações."}
        </p>
      )}

      {!loading && !error && hasMore && (
        <button
          type="button"
          onClick={() => {
            setLoading(true);
            setPage((value) => value + 1);
          }}
          className="mx-auto block rounded-xl bg-primary px-4 py-2 text-sm font-medium text-white"
        >
          Ver mais
        </button>
      )}
    </div>
  );
}