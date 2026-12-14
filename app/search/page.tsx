"use client";

import { IconSearch, IconX } from "@tabler/icons-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  normalizeUsername,
  searchAccounts,
  type SearchAccount,
} from "@/lib/search/api";

function AccountAvatar({
  account,
}: {
  account: SearchAccount;
}) {
  const [failed, setFailed] = useState(false);

  return (
    <span className="grid size-11 shrink-0 place-items-center overflow-hidden rounded-full bg-primary/10 font-semibold text-primary">
      {account.avatarUrl && !failed ? (
        <img
          src={account.avatarUrl}
          alt=""
          loading="lazy"
          className="size-full object-cover"
          onError={() => setFailed(true)}
        />
      ) : (
        account.name.charAt(0).toUpperCase() || "?"
      )}
    </span>
  );
}

export default function SearchPage() {
  const [input, setInput] = useState("");
  const [username, setUsername] = useState("");
  const [items, setItems] = useState<SearchAccount[]>([]);
  const [page, setPage] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [formError, setFormError] = useState("");
  const [reload, setReload] = useState(0);

  const requestSeq = useRef(0);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    if (!username) return;

    const seq = ++requestSeq.current;
    const controller = new AbortController();
    abortRef.current = controller;

    setLoading(true);
    setError("");
    if (page === 0) setItems([]);

    void searchAccounts(username, page, controller.signal)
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
            ).map((account) => [account.id, account]),
          ).values(),
        ]);

        setHasMore(data.hasMore);
      })
      .catch(() => {
        if (
          !controller.signal.aborted &&
          requestSeq.current === seq
        ) {
          setError("Não foi possível pesquisar contas.");
        }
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

    if (next && !/^[a-z0-9_.]{1,30}$/.test(next)) {
      setFormError(
        "Pesquise por username: letras, números, _ ou .",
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
    setLoading(!!next);
    setError("");
    setFormError("");
    setReload((value) => value + 1);
  }

  return (
    <main className="mx-auto max-w-2xl space-y-4 p-4 pb-24 md:pb-4">
      <h1 className="text-lg font-semibold text-navy">
        Pesquisar contas
      </h1>

      <form
        role="search"
        aria-label="Pesquisar contas por username"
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
          <span className="sr-only">Username</span>
          <input
            type="search"
            value={input}
            onChange={(event) => setInput(event.target.value)}
            maxLength={31}
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            placeholder="@username"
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
            aria-label="Limpar pesquisa"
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

      {!username && (
        <p className="text-sm text-navy/60">
          Introduza um username, completo ou parcial,
          para encontrar contas.
        </p>
      )}

      {items.length > 0 && (
        <ul className="divide-y overflow-hidden rounded-2xl border bg-white">
          {items.map((account) => (
            <li key={account.id}>
              <Link
                href={`/profile/${account.id}`}
                className="flex items-center gap-3 p-4 hover:bg-surface"
              >
                <AccountAvatar account={account} />

                <span className="min-w-0">
                  <span className="block truncate text-sm font-semibold text-navy">
                    {account.name}
                  </span>
                  <span className="block truncate text-sm text-navy/60">
                    @{account.username}
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}

      {loading && (
        <p role="status" className="text-sm text-navy/60">
          A pesquisar...
        </p>
      )}

      {error && (
        <p role="alert" className="text-sm text-red-600">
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

      {username &&
        !loading &&
        !error &&
        items.length === 0 && (
          <p className="text-sm text-navy/60">
            Nenhuma conta encontrada para @{username}.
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
    </main>
  );
}