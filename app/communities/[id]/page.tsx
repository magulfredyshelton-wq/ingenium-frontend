"use client";

import {
  IconArrowLeft,
  IconCrown,
  IconDots,
  IconLogout,
  IconPencil,
  IconPlus,
  IconShield,
  IconShieldOff,
  IconTrash,
  IconUserMinus,
} from "@tabler/icons-react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { getSession } from "@/lib/authentication/session";
import CommunityForm from "@/lib/communities/CommunityForm";
import {
  deleteCommunity,
  getCommunity,
  getCommunityPosts,
  getMembers,
  removeMember,
  ROLE_LABEL,
  setMemberRole,
  setMembership,
  transferCommunity,
  type Community,
  type CommunityMember,
} from "@/lib/communities/api";
import { apiError, publicUrl } from "@/lib/feed/api";
import PostCard from "@/lib/feed/PostCard";
import type { FeedItem } from "@/lib/feed/types";
import ActionSheet, { type SheetAction } from "@/lib/ui/ActionSheet";

type Tab = "posts" | "members";

export default function CommunityPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const myId = getSession()?.userId;

  const [community, setCommunity] = useState<Community | null>(null);
  const [error, setError] = useState("");
  const [tab, setTab] = useState<Tab>("posts");
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState(false);
  const [menu, setMenu] = useState(false);
  const [showRules, setShowRules] = useState(false);

  const [posts, setPosts] = useState<FeedItem[]>([]);
  const [postsPage, setPostsPage] = useState(0);
  const [postsMore, setPostsMore] = useState(false);
  const [postsLoading, setPostsLoading] = useState(true);

  const [members, setMembers] = useState<CommunityMember[]>([]);
  const [membersPage, setMembersPage] = useState(0);
  const [membersMore, setMembersMore] = useState(false);
  const [membersLoading, setMembersLoading] = useState(false);
  const [memberMenu, setMemberMenu] = useState<CommunityMember | null>(null);

  const role = community?.myRole ?? null;
  const isOwner = role === "OWNER";
  const isAdmin = role === "OWNER" || role === "ADMIN";

  const reload = useCallback(async () => {
    try {
      setCommunity(await getCommunity(id));
    } catch (err) {
      setError(apiError(err, "Comunidade não encontrada."));
    }
  }, [id]);

  useEffect(() => {
    if (!getSession()) {
      router.replace("/login");
      return;
    }
    void reload();
  }, [reload, router]);

  // publicações
  useEffect(() => {
    let active = true;
    setPostsLoading(true);
    getCommunityPosts(id, postsPage)
      .then((res) => {
        if (!active) return;
        setPosts((prev) => (postsPage === 0 ? res.items : [...prev, ...res.items]));
        setPostsMore(res.hasMore);
      })
      .catch(() => {})
      .finally(() => active && setPostsLoading(false));
    return () => {
      active = false;
    };
  }, [id, postsPage]);

  // membros (só quando o separador é aberto)
  useEffect(() => {
    if (tab !== "members") return;
    let active = true;
    setMembersLoading(true);
    getMembers(id, "", membersPage)
      .then((res) => {
        if (!active) return;
        setMembers((prev) => (membersPage === 0 ? res.items : [...prev, ...res.items]));
        setMembersMore(res.hasMore);
      })
      .catch(() => {})
      .finally(() => active && setMembersLoading(false));
    return () => {
      active = false;
    };
  }, [id, tab, membersPage]);

  function refreshMembers() {
    setMembersPage(0);
    getMembers(id, "", 0)
      .then((res) => {
        setMembers(res.items);
        setMembersMore(res.hasMore);
      })
      .catch(() => {});
  }

  async function toggleMembership() {
    if (!community || busy) return;
    const join = !community.myRole;
    if (!join && !window.confirm(`Sair de «${community.name}»?`)) return;
    setBusy(true);
    try {
      await setMembership(community.id, join);
      await reload();
      if (tab === "members") refreshMembers();
    } catch (err) {
      window.alert(apiError(err, "Não foi possível concluir."));
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    if (!community) return;
    if (!window.confirm(`Apagar «${community.name}»? As publicações deixam de aparecer.`)) return;
    try {
      await deleteCommunity(community.id);
      router.replace("/communities");
    } catch (err) {
      window.alert(apiError(err, "Não foi possível apagar."));
    }
  }

  async function memberAction(fn: () => Promise<void>, confirmText?: string) {
    if (confirmText && !window.confirm(confirmText)) return;
    try {
      await fn();
      refreshMembers();
      await reload();
    } catch (err) {
      window.alert(apiError(err, "Não foi possível concluir."));
    }
  }

  function memberActions(m: CommunityMember): SheetAction[] {
    if (!community || m.userId === myId || m.role === "OWNER") return [];
    const list: SheetAction[] = [];
    if (isOwner) {
      list.push(
        m.role === "ADMIN"
          ? {
              label: "Tornar membro normal",
              icon: <IconShieldOff size={20} />,
              onSelect: () => memberAction(() => setMemberRole(community.id, m.userId, "MEMBER")),
            }
          : {
              label: "Tornar administrador",
              icon: <IconShield size={20} />,
              onSelect: () => memberAction(() => setMemberRole(community.id, m.userId, "ADMIN")),
            },
        {
          label: "Transferir a comunidade",
          icon: <IconCrown size={20} />,
          onSelect: () =>
            memberAction(
              () => transferCommunity(community.id, m.userId),
              `${m.name} passa a ser o dono e tu ficas administrador. Continuar?`,
            ),
        },
      );
    }
    if (isOwner || (role === "ADMIN" && m.role === "MEMBER")) {
      list.push({
        label: "Remover da comunidade",
        icon: <IconUserMinus size={20} />,
        danger: true,
        onSelect: () =>
          memberAction(
            () => removeMember(community.id, m.userId),
            `Remover ${m.name} da comunidade?`,
          ),
      });
    }
    return list;
  }

  if (error) {
    return (
      <main className="mx-auto max-w-2xl p-4">
        <p role="alert" className="text-sm text-red-600">
          {error}
        </p>
        <Link href="/communities" className="mt-2 inline-block text-sm text-primary underline">
          Ver comunidades
        </Link>
      </main>
    );
  }

  if (!community) {
    return (
      <main className="mx-auto max-w-2xl space-y-3 p-4">
        <div className="skeleton h-40" />
        <div className="skeleton h-10" />
        <div className="skeleton h-64" />
      </main>
    );
  }

  const adminMenu: SheetAction[] = [
    {
      label: "Editar comunidade",
      icon: <IconPencil size={20} />,
      onSelect: () => setEditing(true),
    },
    ...(isOwner
      ? [
          {
            label: "Apagar comunidade",
            icon: <IconTrash size={20} />,
            danger: true,
            onSelect: remove,
          },
        ]
      : []),
  ];

  const tabBtn = (value: Tab, label: string) => (
    <button
      type="button"
      onClick={() => setTab(value)}
      aria-pressed={tab === value}
      className={`relative flex-1 pb-2 text-sm font-medium ${
        tab === value ? "text-primary" : "text-navy/50"
      }`}
    >
      {label}
      <span
        className={`absolute inset-x-6 -bottom-px h-0.5 rounded-full bg-primary transition-transform duration-300 ${
          tab === value ? "scale-x-100" : "scale-x-0"
        }`}
      />
    </button>
  );

  return (
    <main className="mx-auto max-w-2xl space-y-3 p-4 pb-24 md:pb-4">
      <button
        onClick={() => router.back()}
        className="flex items-center gap-1 text-sm text-navy/60 hover:text-navy"
      >
        <IconArrowLeft size={18} /> Voltar
      </button>

      <section className="overflow-hidden rounded-2xl border bg-white shadow-sm">
        <div className="h-20 bg-gradient-to-r from-primary to-primary-light" />
        <div className="-mt-8 px-4 pb-4">
          <div className="flex items-end gap-3">
            <span className="grid size-16 place-items-center rounded-2xl border-4 border-white bg-navy text-2xl font-bold text-white">
              {community.name[0]?.toUpperCase()}
            </span>
            <div className="ml-auto flex items-center gap-2 pb-1">
              {community.myRole && (
                <Link
                  href={`/publish?community=${community.id}&name=${encodeURIComponent(community.name)}`}
                  className="flex items-center gap-1 rounded-full bg-primary px-3 py-1.5 text-sm font-semibold text-white"
                >
                  <IconPlus size={16} /> Publicar
                </Link>
              )}
              {!isOwner && (
                <button
                  type="button"
                  onClick={toggleMembership}
                  disabled={busy}
                  className={`flex items-center gap-1 rounded-full px-3 py-1.5 text-sm font-semibold disabled:opacity-40 ${
                    community.myRole
                      ? "border text-navy/70 hover:border-red-200 hover:text-red-600"
                      : "bg-primary text-white"
                  }`}
                >
                  {community.myRole ? (
                    <>
                      <IconLogout size={16} /> Sair
                    </>
                  ) : (
                    "Entrar"
                  )}
                </button>
              )}
              {isAdmin && (
                <button
                  type="button"
                  onClick={() => setMenu(true)}
                  aria-label="Gerir comunidade"
                  className="grid size-9 place-items-center rounded-full border text-navy/70 hover:bg-surface"
                >
                  <IconDots size={18} />
                </button>
              )}
            </div>
          </div>

          <h1 className="mt-2 text-lg font-semibold text-navy">{community.name}</h1>
          <p className="text-xs text-navy/60">
            {community.membersCount} membro{community.membersCount === 1 ? "" : "s"} ·{" "}
            {community.postsCount} publ. · criada por{" "}
            <Link href={`/profile/${community.ownerId}`} className="hover:underline">
              {community.ownerName}
            </Link>
            {role && (
              <span className="ml-1 rounded-full bg-surface px-2 py-0.5 text-[11px] font-medium">
                {ROLE_LABEL[role]}
              </span>
            )}
          </p>

          {community.description && (
            <p className="mt-2 whitespace-pre-wrap text-sm text-navy/80">
              {community.description}
            </p>
          )}

          {community.tags.length > 0 && (
            <p className="mt-2 flex flex-wrap gap-x-2 text-xs text-primary">
              {community.tags.map((t) => (
                <span key={t.slug}>#{t.name}</span>
              ))}
            </p>
          )}

          {community.rules && (
            <div className="mt-3 rounded-xl bg-surface p-3">
              <button
                type="button"
                onClick={() => setShowRules((v) => !v)}
                aria-expanded={showRules}
                className="w-full text-left text-sm font-medium text-navy"
              >
                Regras {showRules ? "▴" : "▾"}
              </button>
              <div
                className={`grid transition-[grid-template-rows] duration-300 ease-out ${
                  showRules ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
                }`}
              >
                <p className="overflow-hidden whitespace-pre-wrap text-sm text-navy/70">
                  <span className="block pt-2">{community.rules}</span>
                </p>
              </div>
            </div>
          )}
        </div>
      </section>

      <div className="flex border-b">
        {tabBtn("posts", "Publicações")}
        {tabBtn("members", "Membros")}
      </div>

      {tab === "posts" && (
        <div key="posts" className="fade-in space-y-3">
          {posts.map((p) => (
            <PostCard
              key={p.postId}
              post={p}
              canModerate={isAdmin}
              hideCommunity
              onDeleted={(postId) => setPosts((list) => list.filter((x) => x.postId !== postId))}
              onArchivedChange={(postId) =>
                setPosts((list) => list.filter((x) => x.postId !== postId))
              }
            />
          ))}

          {postsLoading && <div className="skeleton h-48" />}

          {!postsLoading && posts.length === 0 && (
            <p className="py-8 text-center text-sm text-navy/60">
              {community.myRole
                ? "Ainda não há publicações. Sê o primeiro!"
                : "Ainda não há publicações. Entra e começa a conversa."}
            </p>
          )}

          {!postsLoading && postsMore && (
            <button
              type="button"
              onClick={() => setPostsPage((p) => p + 1)}
              className="mx-auto block rounded-xl border px-4 py-2 text-sm"
            >
              Ver mais
            </button>
          )}
        </div>
      )}

      {tab === "members" && (
        <div key="members" className="fade-in rounded-2xl border bg-white p-2 shadow-sm">
          <ul className="stagger">
            {members.map((m) => {
              const actions = memberActions(m);
              return (
                <li key={m.userId} className="flex items-center gap-3 rounded-xl p-2 hover:bg-surface">
                  <Link href={`/profile/${m.userId}`} className="flex min-w-0 flex-1 items-center gap-3">
                    {m.avatarKey ? (
                      <img
                        src={publicUrl(m.avatarKey)}
                        alt=""
                        className="size-10 rounded-full object-cover"
                      />
                    ) : (
                      <span className="grid size-10 place-items-center rounded-full bg-primary/10 font-semibold text-primary">
                        {m.name[0]}
                      </span>
                    )}
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-medium text-navy">{m.name}</span>
                      <span className="block truncate text-xs text-navy/50">@{m.username}</span>
                    </span>
                  </Link>
                  {m.role !== "MEMBER" && (
                    <span
                      className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                        m.role === "OWNER" ? "bg-amber-100 text-amber-800" : "bg-primary/10 text-primary"
                      }`}
                    >
                      {ROLE_LABEL[m.role]}
                    </span>
                  )}
                  {actions.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setMemberMenu(m)}
                      aria-label={`Gerir ${m.name}`}
                      className="grid size-8 place-items-center rounded-full text-navy/50 hover:bg-white"
                    >
                      <IconDots size={18} />
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
          {membersLoading && <div className="skeleton m-2 h-14" />}
          {!membersLoading && membersMore && (
            <button
              type="button"
              onClick={() => setMembersPage((p) => p + 1)}
              className="mx-auto my-2 block rounded-xl border px-4 py-2 text-sm"
            >
              Ver mais
            </button>
          )}
        </div>
      )}

      {menu && (
        <ActionSheet title={community.name} actions={adminMenu} onClose={() => setMenu(false)} />
      )}

      {memberMenu && (
        <ActionSheet
          title={memberMenu.name}
          actions={memberActions(memberMenu)}
          onClose={() => setMemberMenu(null)}
        />
      )}

      {editing && (
        <CommunityForm
          community={community}
          onClose={() => setEditing(false)}
          onSaved={setCommunity}
        />
      )}
    </main>
  );
}