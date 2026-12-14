"use client";

import {
  IconBrandWhatsapp,
  IconCheck,
  IconDots,
  IconLink,
  IconSend,
  IconX,
} from "@tabler/icons-react";
import axios from "axios";
import { useEffect, useRef, useState } from "react";
import {
  getFollowing,
  postLink,
  shareExternal,
  sharePost,
  type SharePerson,
} from "./api";

function ExternalShare({
  postId,
  title,
}: {
  postId: string;
  title?: string | null;
}) {
  const [copied, setCopied] = useState(false);
  const [canNative, setCanNative] = useState(false);

  useEffect(() => {
    setCanNative(typeof navigator !== "undefined" && !!navigator.share);
  }, []);

  const text = title ? `${title} — vê no Ingenium` : "Vê esta publicação no Ingenium";

  async function copy() {
    try {
      await navigator.clipboard.writeText(postLink(postId));
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
      void shareExternal(postId, "LINK");
    } catch {
      window.prompt("Copia a ligação:", postLink(postId));
    }
  }

  function whatsapp() {
    const url = `https://wa.me/?text=${encodeURIComponent(`${text}: ${postLink(postId)}`)}`;
    window.open(url, "_blank", "noopener,noreferrer");
    void shareExternal(postId, "WHATSAPP");
  }

  async function native() {
    try {
      await navigator.share({ title: "Ingenium", text, url: postLink(postId) });
      void shareExternal(postId, "OTHER");
    } catch {
      /* a pessoa cancelou */
    }
  }

  const chip =
    "flex flex-1 flex-col items-center gap-1 rounded-xl bg-surface px-2 py-3 text-xs font-medium text-navy/80 hover:bg-primary/10";

  return (
    <div className="mt-4 flex gap-2">
      <button type="button" onClick={copy} className={chip}>
        {copied ? (
          <IconCheck size={20} className="beat text-green-600" />
        ) : (
          <IconLink size={20} />
        )}
        {copied ? "Copiada" : "Copiar ligação"}
      </button>
      <button type="button" onClick={whatsapp} className={chip}>
        <IconBrandWhatsapp size={20} className="text-green-600" />
        WhatsApp
      </button>
      {canNative && (
        <button type="button" onClick={native} className={chip}>
          <IconDots size={20} />
          Mais
        </button>
      )}
    </div>
  );
}

function ShareDialog({
  postId,
  title,
  onClose,
}: {
  postId: string;
  title?: string | null;
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [input, setInput] = useState("");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(0);
  const [people, setPeople] = useState<SharePerson[]>([]);
  const [hasMore, setHasMore] = useState(false);
  const [selected, setSelected] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    const element = dialog.current;
    if (element && !element.open) element.showModal();
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    if (page === 0) setPeople([]);

    getFollowing(query, page)
      .then((result) => {
        if (!active) return;

        setPeople((previous) => [
          ...new Map(
            (page === 0 ? result.items : [...previous, ...result.items]).map(
              (person) => [person.id, person],
            ),
          ).values(),
        ]);
        setHasMore(result.hasMore);
      })
      .catch(() => {
        if (active) {
          setError("Não foi possível carregar as pessoas que segues.");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [query, page]);

  function toggle(id: string) {
    setSelected((ids) =>
      ids.includes(id)
        ? ids.filter((value) => value !== id)
        : ids.length < 20
          ? [...ids, id]
          : ids,
    );
  }

  async function send() {
    if (sending || selected.length === 0) return;

    setSending(true);
    setError("");

    try {
      const result = await sharePost(postId, selected);
      setSuccess(`Publicação partilhada com ${result.sent} pessoa(s).`);
    } catch (failure) {
      setError(
        axios.isAxiosError(failure)
          ? (failure.response?.data?.error ?? "Não foi possível partilhar.")
          : "Não foi possível partilhar.",
      );
    } finally {
      setSending(false);
    }
  }

  return (
    <dialog
      ref={dialog}
      aria-labelledby="share-title"
      onCancel={(event) => {
        if (sending) event.preventDefault();
      }}
      onClose={onClose}
      className="m-auto w-[calc(100%_-_2rem)] max-w-md rounded-2xl bg-white p-5 text-navy shadow-xl backdrop:bg-black/40"
    >
      <div className="flex items-center justify-between gap-3">
        <h2 id="share-title" className="font-semibold">
          Partilhar
        </h2>
        <button
          type="button"
          disabled={sending}
          onClick={onClose}
          aria-label="Fechar"
          className="rounded-full p-2 hover:bg-surface disabled:opacity-40"
        >
          <IconX size={20} />
        </button>
      </div>

      <ExternalShare postId={postId} title={title} />

      <p className="mt-4 text-sm text-navy/60">
        Ou envia dentro do Ingenium a até 20 pessoas que segues. Recebem um
        aviso com a ligação.
      </p>

      {success ? (
        <div className="mt-4 space-y-4">
          <p role="status" className="text-sm text-green-700">
            {success}
          </p>
          <button
            type="button"
            onClick={onClose}
            className="w-full rounded-xl bg-primary py-3 font-semibold text-white"
          >
            Concluir
          </button>
        </div>
      ) : (
        <>
          <form
            className="mt-4 flex gap-2"
            onSubmit={(event) => {
              event.preventDefault();
              setQuery(input.trim());
              setPage(0);
            }}
          >
            <input
              autoFocus
              value={input}
              maxLength={100}
              disabled={sending}
              onChange={(event) => setInput(event.target.value)}
              aria-label="Pesquisar pessoas que segues"
              placeholder="Nome ou utilizador"
              className="min-w-0 flex-1 rounded-xl bg-surface px-3 py-2 text-sm"
            />
            <button
              type="submit"
              disabled={sending}
              className="rounded-xl border px-3 text-sm"
            >
              Pesquisar
            </button>
          </form>

          <div className="stagger mt-3 max-h-[40vh] space-y-1 overflow-y-auto">
            {people.map((person) => (
              <label
                key={person.id}
                className="flex cursor-pointer items-center gap-3 rounded-xl p-2 hover:bg-surface"
              >
                <input
                  type="checkbox"
                  checked={selected.includes(person.id)}
                  disabled={
                    sending ||
                    (!selected.includes(person.id) && selected.length >= 20)
                  }
                  onChange={() => toggle(person.id)}
                />

                {person.avatarUrl ? (
                  <img
                    src={person.avatarUrl}
                    alt=""
                    className="size-9 rounded-full object-cover"
                  />
                ) : (
                  <span className="grid size-9 place-items-center rounded-full bg-primary/10 text-primary">
                    {person.name.charAt(0)}
                  </span>
                )}

                <span className="min-w-0">
                  <span className="block truncate text-sm font-medium">
                    {person.name}
                  </span>
                  <span className="block truncate text-xs text-navy/60">
                    @{person.username}
                  </span>
                </span>
              </label>
            ))}

            {loading && <div className="skeleton h-12" />}

            {!loading && !error && people.length === 0 && (
              <p className="p-2 text-sm text-navy/60">
                {query
                  ? "Nenhuma pessoa encontrada."
                  : "Segue uma pessoa no perfil dela para partilhares publicações."}
              </p>
            )}

            {!loading && hasMore && (
              <button
                type="button"
                disabled={sending}
                onClick={() => setPage((value) => value + 1)}
                className="w-full rounded-xl border p-2 text-sm"
              >
                Carregar mais
              </button>
            )}
          </div>

          {error && (
            <p role="alert" className="mt-3 text-sm text-red-600">
              {error}
            </p>
          )}

          <button
            type="button"
            onClick={send}
            disabled={sending || selected.length === 0}
            className="mt-4 w-full rounded-xl bg-primary py-3 text-sm font-semibold text-white disabled:opacity-40"
          >
            {sending ? "A partilhar..." : `Partilhar (${selected.length}/20)`}
          </button>
        </>
      )}
    </dialog>
  );
}

export default function ShareButton({
  postId,
  title,
  className = "flex items-center gap-1.5",
}: {
  postId: string;
  title?: string | null;
  className?: string;
}) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Partilhar"
        title="Partilhar"
        className={className}
      >
        <IconSend size={20} />
      </button>

      {open && (
        <ShareDialog postId={postId} title={title} onClose={() => setOpen(false)} />
      )}
    </>
  );
}