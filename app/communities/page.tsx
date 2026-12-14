"use client";

import { IconPlus, IconSearch, IconUsersGroup } from "@tabler/icons-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { getSession } from "@/lib/authentication/session";
import CommunityForm from "@/lib/communities/CommunityForm";
import {
  listCommunities,
  ROLE_LABEL,
  setMembership,
  type CommunitySummary,
} from "@/lib/communities/api";
import { apiError } from "@/lib/feed/api";
import NotificationBell from "@/lib/notifications/NotificationBell";

type Tab = "discover" | "mine";

export default function CommunitiesPage() {
  const router = useRouter();
  const [tab, setTab] = useState<Tab>("discover");
  const [input, setInput] = useState("");
  const [query, setQuery] = useState("");
  const [items, setItems] = useState<CommunitySummary[]>([]);
  const [page, setPage] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [creating, setCreating] = useState(false);
  const [joining, setJoining] = useState<string | null>(null);

  useEffect(() => {
    if (!getSession()) {
      router.replace("/login");
      return;
    }
    let active = true;
    setLoading(true);
    setError("");
    if (page === 0) setItems([]);

    listCommunities(tab, query, page)
      .then((res) => {
        if (!active) return;
        setItems((prev) => (page === 0 ? res.items : [...prev, ...res.items]));
        setHasMore(res.hasMore);
      })
      .catch(() => active && setError("Não foi possível carregar as comunidades."))
      .finally(() => active && setLoading(false));

    return () => {
      active = false;
    };
  }, [tab, query, page, router]);

  async function join(c: CommunitySummary) {
    setJoining(c.id);
    try {
      await setMembership(c.id, true);
      setItems((list) =>
        list.map((x) =>
          x.id === c.id ? { ...x, myRole: "MEMBER", membersCount: x.membersCount + 1 } : x,
        ),
      );
    } catch (err) {
      window.alert(apiError(err, "Não foi possível entrar."));
    } finally {
      setJoining(null);
    }
  }

  const tabBtn = (value: Tab, label: string) => (
    <button
      type="button"
      onClick={() => {
        setTab(value);
        setPage(0);
      }}
      aria-pressed={tab === value}
      className={`flex-1 rounded-full py-2 text-sm font-medium ${
        tab === value ? "bg-white text-navy shadow-sm" : "text-navy/60"
      }`}
    >
      {label}
    </button>
  );

  return (
    <main className="mx-auto max-w-2xl space-y-4 p-4 pb-24 md:pb-4">
      <div className="flex items-center gap-2">
        <h1 className="flex-1 text-lg font-semibold text-navy">Comunidades</h1>
        <button
          type="button"
          onClick={() => setCreating(true)}
          className="flex items-center gap-1 rounded-full bg-primary px-3 py-2 text-sm font-semibold text-white"
        >
          <IconPlus size={16} /> Criar
        </button>
        <NotificationBell />
      </div>

      <div className="flex rounded-full bg-surface p-1">
        {tabBtn("discover", "Descobrir")}
        {tabBtn("mine", "As minhas")}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          setQuery(input.trim());
          setPage(0);
        }}
        className="flex items-center gap-2 rounded-full bg-surface px-4"
      >
        <IconSearch size={18} className="text-navy/40" />
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Pesquisar por nome, tema ou tag"
          maxLength={100}
          className="h-10 min-w-0 flex-1 bg-transparent text-sm text-navy outline-none focus:!shadow-none"
        />
      </form>

      {error && (
        <p role="alert" className="text-sm text-red-600">
          {error}
        </p>
      )}

      <div className="stagger space-y-3">
        {items.map((c) => (
          <div
            key={c.id}
            className="flex items-start gap-3 rounded-2xl border bg-white p-4 shadow-sm hover:-translate-y-0.5 hover:shadow-md"
            style={{ transition: "transform .2s ease, box-shadow .2s ease" }}
          >
            <Link href={`/communities/${c.id}`} className="flex min-w-0 flex-1 gap-3">
              <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-primary to-primary-light text-lg font-bold text-white">
                {c.name[0]?.toUpperCase()}
              </span>
              <span className="min-w-0">
                <span className="block truncate font-semibold text-navy">{c.name}</span>
                <span className="block text-xs text-navy/60">
                  {c.membersCount} membro{c.membersCount === 1 ? "" : "s"} · {c.postsCount} publ.
                  {c.matchingTags > 0 && tab === "discover" && (
                    <span className="text-primary"> · {c.matchingTags} tag(s) em comum</span>
                  )}
                </span>
                {c.description && (
                  <span className="mt-1 line-clamp-2 block text-sm text-navy/70">
                    {c.description}
                  </span>
                )}
                {c.tags.length > 0 && (
                  <span className="mt-1 flex flex-wrap gap-x-2 text-xs text-primary">
                    {c.tags.map((t) => (
                      <span key={t.slug}>#{t.name}</span>
                    ))}
                  </span>
                )}
              </span>
            </Link>

            {c.myRole ? (
              <span className="shrink-0 rounded-full bg-surface px-2.5 py-1 text-xs font-medium text-navy/70">
                {ROLE_LABEL[c.myRole]}
              </span>
            ) : (
              <button
                type="button"
                onClick={() => join(c)}
                disabled={joining === c.id}
                className="shrink-0 rounded-full bg-primary/10 px-3 py-1.5 text-xs font-semibold text-primary hover:bg-primary hover:text-white disabled:opacity-40"
              >
                {joining === c.id ? "..." : "Entrar"}
              </button>
            )}
          </div>
        ))}
      </div>

      {loading && (
        <div className="space-y-3">
          <div className="skeleton h-24" />
          <div className="skeleton h-24" />
          <div className="skeleton h-24" />
        </div>
      )}

      {!loading && !error && items.length === 0 && (
        <div className="fade-in flex flex-col items-center gap-2 py-10 text-center text-sm text-navy/60">
          <IconUsersGroup size={40} className="text-navy/30" />
          {tab === "mine"
            ? "Ainda não entraste em nenhuma comunidade."
            : query
              ? "Nenhuma comunidade encontrada."
              : "Ainda não há comunidades. Cria a primeira!"}
        </div>
      )}

      {!loading && hasMore && (
        <button
          type="button"
          onClick={() => setPage((p) => p + 1)}
          className="mx-auto block rounded-xl border px-4 py-2 text-sm"
        >
          Ver mais
        </button>
      )}

      {creating && (
        <CommunityForm
          onClose={() => setCreating(false)}
          onSaved={(c) => router.push(`/communities/${c.id}`)}
        />
      )}
    </main>
  );
}