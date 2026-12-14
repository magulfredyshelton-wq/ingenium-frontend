"use client";

import {
  IconArchive,
  IconCamera,
  IconClipboardList,
  IconDots,
  IconEye,
  IconInfoCircle,
  IconLayoutList,
  IconLogout,
  IconMessageCircle,
  IconPencil,
  IconPhotoEdit,
  IconPlus,
  IconTrash,
  IconUserCheck,
  IconUserPlus,
  IconUsersGroup,
} from "@tabler/icons-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { getSession, logout } from "@/lib/authentication/session";
import { getArchivedPosts, publicUrl } from "@/lib/feed/api";
import ActionSheet, { type SheetAction } from "@/lib/ui/ActionSheet";
import PostCard from "@/lib/feed/PostCard";
import type { FeedItem } from "@/lib/feed/types";
import AboutSection from "./AboutSection";
import Lightbox from "@/lib/ui/Lightbox";
import TagsSection from "./TagsSection";
import {
  getMyProfile,
  getProfile,
  getUserPosts,
  removeAvatar,
  setFollow,
  uploadAvatar,
  type Profile,
} from "./api";

const PAGE_SIZE = 20;

type Tab = "posts" | "about" | "archived";

/** Quanto do perfil está preenchido (só aparece no próprio perfil). */
function completeness(p: Profile): number {
  const c = p.contact;
  const checks = [
    !!p.avatarKey,
    !!p.bio?.trim(),
    p.tags.length >= 3,
    !!c.location,
    !!(c.phone || c.email),
    !!(c.linkedin || c.github || c.website),
  ];
  return Math.round((checks.filter(Boolean).length / checks.length) * 100);
}

/** userId vazio = o meu próprio perfil. */
export default function ProfileView({ userId }: { userId?: string }) {
  const router = useRouter();
  const fileInput = useRef<HTMLInputElement>(null);

  const [profile, setProfile] = useState<Profile | null>(null);
  const [posts, setPosts] = useState<FeedItem[]>([]);
  const [page, setPage] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [viewAvatar, setViewAvatar] = useState(false);
  const [avatarMenu, setAvatarMenu] = useState(false);
  const [moreMenu, setMoreMenu] = useState(false);
  const [tab, setTab] = useState<Tab>("posts");
  const [archived, setArchived] = useState<FeedItem[] | null>(null);
  const [editSignal, setEditSignal] = useState(0);

  const isMe = !userId;

  const load = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const p = isMe ? await getMyProfile() : await getProfile(userId!);

      if (!isMe && p.id === getSession()?.userId) {
        router.replace("/profile");
        return;
      }

      setProfile(p);

      const first = await getUserPosts(p.id, 0, PAGE_SIZE);
      setPosts(first);
      setPage(0);
      setHasMore(first.length === PAGE_SIZE);
    } catch {
      setError("Não foi possível carregar o perfil.");
    } finally {
      setLoading(false);
    }
  }, [isMe, userId, router]);

  useEffect(() => {
    if (!getSession()) {
      router.replace("/login");
      return;
    }
    load();
  }, [router, load]);

  useEffect(() => {
    if (!isMe || tab !== "archived" || archived !== null) return;
    getArchivedPosts(0, 50)
      .then(setArchived)
      .catch(() => {
        setArchived([]);
        setNotice("Não foi possível carregar as publicações arquivadas.");
      });
  }, [isMe, tab, archived]);

  async function loadMore() {
    if (!profile || loadingMore) return;
    setLoadingMore(true);
    try {
      const next = await getUserPosts(profile.id, page + 1, PAGE_SIZE);
      setPosts((prev) => [...prev, ...next]);
      setPage(page + 1);
      setHasMore(next.length === PAGE_SIZE);
    } catch {
      setNotice("Não foi possível carregar mais publicações.");
    } finally {
      setLoadingMore(false);
    }
  }

  async function toggleFollow() {
    if (!profile || busy) return;
    const next = !profile.followedByMe;

    setBusy(true);
    setProfile({
      ...profile,
      followedByMe: next,
      followersCount: profile.followersCount + (next ? 1 : -1),
    });

    try {
      await setFollow(profile.id, next);
    } catch {
      setProfile(profile);
      setNotice("Não foi possível actualizar. Tenta de novo.");
    } finally {
      setBusy(false);
    }
  }

  async function onPickAvatar(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      setNotice("A foto deve ter no máximo 5 MB.");
      return;
    }

    setBusy(true);
    setNotice("");
    try {
      await uploadAvatar(file);
      setProfile(await getMyProfile());
    } catch (err) {
      setNotice(err instanceof Error ? err.message : "Erro ao enviar a foto.");
    } finally {
      setBusy(false);
    }
  }

  async function onRemoveAvatar() {
    if (!window.confirm("Remover a foto de perfil?")) return;
    setBusy(true);
    setNotice("");
    try {
      await removeAvatar();
      setProfile(await getMyProfile());
    } catch {
      setNotice("Não foi possível remover a foto.");
    } finally {
      setBusy(false);
    }
  }

  /** arquivar tira da lista "Publicações"; desarquivar tira da lista "Arquivadas" */
  function onArchivedChange(postId: string, nowArchived: boolean) {
    if (nowArchived) {
      const moved = posts.find((p) => p.postId === postId);
      setPosts((prev) => prev.filter((p) => p.postId !== postId));
      setProfile((p) => (p ? { ...p, postsCount: Math.max(0, p.postsCount - 1) } : p));
      setArchived((list) =>
        list === null || !moved ? list : [{ ...moved, archived: true }, ...list],
      );
    } else {
      setArchived((list) => (list ?? []).filter((p) => p.postId !== postId));
      setProfile((p) => (p ? { ...p, postsCount: p.postsCount + 1 } : p));
      // volta a aparecer na lista normal
      void getUserPosts(profile!.id, 0, PAGE_SIZE).then((first) => {
        setPosts(first);
        setPage(0);
        setHasMore(first.length === PAGE_SIZE);
      });
    }
  }

  function onArchivedDeleted(postId: string) {
    setArchived((list) => (list ?? []).filter((p) => p.postId !== postId));
  }

  function onPostDeleted(postId: string) {
    setPosts((prev) => prev.filter((p) => p.postId !== postId));
    setProfile((p) =>
      p ? { ...p, postsCount: Math.max(0, p.postsCount - 1) } : p,
    );
  }

  function signOut() {
    if (!window.confirm("Sair da conta?")) return;
    logout();
    router.replace("/login");
  }

  function editProfile() {
    setTab("about");
    setEditSignal((n) => n + 1);
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-2xl pb-24">
        <div className="skeleton h-56 !rounded-none !rounded-b-[2rem]" />
        <div className="skeleton mx-4 -mt-6 h-16" />
        <div className="skeleton mx-4 mt-4 h-40" />
      </div>
    );
  }

  if (error || !profile) {
    return (
      <p className="p-6 text-center text-sm text-red-600">
        {error || "Perfil não encontrado."}{" "}
        <button className="underline" onClick={load}>
          Tentar de novo
        </button>
      </p>
    );
  }

  const isCompany = profile.type === "COMPANY";
  const percent = completeness(profile);
  const location = profile.contact.location;

  const tabs: { value: Tab; label: string; icon: React.ReactNode }[] = [
    { value: "posts", label: "Publicações", icon: <IconLayoutList size={17} /> },
    { value: "about", label: "Sobre", icon: <IconInfoCircle size={17} /> },
    ...(isMe
      ? [{ value: "archived" as const, label: "Arquivadas", icon: <IconArchive size={17} /> }]
      : []),
  ];

  const stats: { label: string; value: string | number }[] = [
    { label: "publicações", value: profile.postsCount },
    { label: "seguidores", value: profile.followersCount },
    { label: "a seguir", value: profile.followingCount },
    ...(isMe ? [{ label: "perfil", value: `${percent}%` }] : []),
  ];

  return (
    <div className="mx-auto max-w-2xl pb-24 md:pb-6">
      {/* ---------- cabeçalho escuro ---------- */}
      <header className="relative rounded-b-[2rem] bg-navy px-4 pb-12 pt-5 text-center text-white">
        {isMe && (
          <button
            type="button"
            onClick={() => setMoreMenu(true)}
            aria-label="Mais opções"
            className="absolute left-3 top-3 grid size-10 place-items-center rounded-full text-white/80 hover:bg-white/10"
          >
            <IconDots size={22} />
          </button>
        )}

        <div className="relative mx-auto w-fit">
          <button
            type="button"
            onClick={() =>
              isMe ? setAvatarMenu(true) : profile.avatarKey && setViewAvatar(true)
            }
            disabled={busy || (!isMe && !profile.avatarKey)}
            aria-label={isMe ? "Opções da foto de perfil" : "Ver foto de perfil"}
            className="group block rounded-full disabled:cursor-default"
          >
            {profile.avatarKey ? (
              <img
                src={publicUrl(profile.avatarKey)}
                alt=""
                className={`size-24 rounded-full border-4 border-primary-light/70 object-cover ${
                  busy ? "opacity-50" : "group-hover:brightness-90"
                }`}
              />
            ) : (
              <span className="grid size-24 place-items-center rounded-full border-4 border-primary-light/70 bg-primary text-3xl font-semibold">
                {profile.name[0]?.toUpperCase()}
              </span>
            )}

            {isMe && (
              <span className="absolute bottom-0 right-0 grid size-8 place-items-center rounded-full border-2 border-navy bg-primary text-white group-hover:scale-110">
                <IconCamera size={15} />
              </span>
            )}
          </button>

          {isMe && (
            <input
              ref={fileInput}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="hidden"
              onChange={onPickAvatar}
            />
          )}
        </div>

        <h1 className="mt-3 text-xl font-semibold">{profile.name}</h1>
        <p className="text-sm text-white/60">@{profile.username}</p>
        <p className="mt-0.5 text-sm text-white/75">
          {isCompany ? "Empresa" : "Estudante"}
          {profile.subtitle ? ` · ${profile.subtitle}` : ""}
          {location ? ` · ${location}` : ""}
        </p>
      </header>

      <div className="space-y-4 px-4">
        {/* ---------- números ---------- */}
        <div
          className="relative -mt-8 grid rounded-2xl border bg-white py-3 text-center shadow-sm"
          style={{ gridTemplateColumns: `repeat(${stats.length}, minmax(0, 1fr))` }}
        >
          {stats.map((s) => (
            <div key={s.label}>
              <p className="text-lg font-semibold text-navy">{s.value}</p>
              <p className="text-[11px] text-navy/55">{s.label}</p>
            </div>
          ))}
        </div>

        {/* ---------- descrição curta ---------- */}
        {profile.bio?.trim() ? (
          <button
            type="button"
            onClick={() => setTab("about")}
            className="block w-full text-left"
            title="Ver tudo em «Sobre»"
          >
            <p className="line-clamp-3 whitespace-pre-line text-sm leading-relaxed text-navy/80">
              {profile.bio}
            </p>
          </button>
        ) : (
          isMe && (
            <button
              type="button"
              onClick={editProfile}
              className="text-left text-sm italic text-navy/50 hover:underline"
            >
              Escreve uma descrição curta sobre ti para as empresas te conhecerem.
            </button>
          )
        )}

        {/* ---------- hashtags ---------- */}
        <TagsSection
          key={`t-${profile.id}`}
          profile={profile}
          isMe={isMe}
          onSaved={setProfile}
          variant="inline"
        />

        {/* ---------- botões ---------- */}
        <div className="flex gap-2">
          {isMe ? (
            <>
              <button
                type="button"
                onClick={editProfile}
                className="flex flex-1 items-center justify-center gap-2 rounded-xl border bg-white py-2.5 text-sm font-medium text-navy hover:bg-surface"
              >
                <IconPencil size={17} />
                Editar perfil
              </button>
              <Link
                href="/publish"
                className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-primary py-2.5 text-sm font-medium text-white hover:brightness-110"
              >
                <IconPlus size={17} />
                Publicar
              </Link>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={toggleFollow}
                disabled={busy}
                className={`flex flex-1 items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-medium disabled:opacity-50 ${
                  profile.followedByMe
                    ? "border bg-white text-navy hover:bg-surface"
                    : "bg-primary text-white hover:brightness-110"
                }`}
              >
                {profile.followedByMe ? <IconUserCheck size={17} /> : <IconUserPlus size={17} />}
                {profile.followedByMe ? "A seguir" : "Seguir"}
              </button>
              <Link
                href={`/chat/${profile.id}`}
                className="flex flex-1 items-center justify-center gap-2 rounded-xl border bg-white py-2.5 text-sm font-medium text-navy hover:bg-surface"
              >
                <IconMessageCircle size={17} />
                Mensagem
              </Link>
            </>
          )}
        </div>

        {notice && (
          <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">
            {notice}
          </p>
        )}

        {/* ---------- separadores ---------- */}
        <nav className="sticky top-0 z-10 -mx-4 flex border-b bg-white/95 px-2 backdrop-blur">
          {tabs.map((t) => (
            <button
              key={t.value}
              type="button"
              onClick={() => setTab(t.value)}
              aria-pressed={tab === t.value}
              className={`relative flex flex-1 items-center justify-center gap-1.5 py-3 text-sm font-medium ${
                tab === t.value ? "text-primary" : "text-navy/55 hover:text-navy"
              }`}
            >
              {t.icon}
              <span className={t.value === "archived" ? "hidden sm:inline" : ""}>{t.label}</span>
              <span
                className="absolute inset-x-3 bottom-0 h-0.5 rounded-full bg-primary"
                style={{
                  transform: `scaleX(${tab === t.value ? 1 : 0})`,
                  transition: "transform .25s cubic-bezier(.2,.8,.2,1)",
                }}
              />
            </button>
          ))}
        </nav>

        {/* ---------- conteúdo ---------- */}
        {tab === "posts" && (
          <div key="posts" className="fade-in space-y-3">
            {posts.length === 0 && (
              <p className="py-6 text-center text-sm text-navy/60">
                {isMe ? "Ainda não publicaste nada." : "Esta pessoa ainda não publicou nada."}
              </p>
            )}
            {posts.map((p) => (
              <PostCard
                key={p.postId}
                post={p}
                onDeleted={onPostDeleted}
                onArchivedChange={isMe ? onArchivedChange : undefined}
              />
            ))}
          </div>
        )}

        {tab === "about" && (
          <div key="about" className="fade-in">
            <AboutSection
              key={profile.id}
              profile={profile}
              isMe={isMe}
              onSaved={setProfile}
              editSignal={editSignal}
            />
            {!isMe && !profile.bio && profile.tags.length === 0 && (
              <p className="py-6 text-center text-sm text-navy/60">Sem informação adicional.</p>
            )}
          </div>
        )}

        {tab === "archived" && isMe && (
          <div key="archived" className="fade-in space-y-3">
            {archived === null && <div className="skeleton h-48" />}
            {archived?.length === 0 && (
              <p className="py-6 text-center text-sm text-navy/60">
                Não tens publicações arquivadas. Arquiva no menu «⋯» de uma publicação.
              </p>
            )}
            {archived?.map((p) => (
              <PostCard
                key={p.postId}
                post={p}
                onDeleted={onArchivedDeleted}
                onArchivedChange={onArchivedChange}
              />
            ))}
          </div>
        )}

        {hasMore && tab === "posts" && (
          <button
            onClick={loadMore}
            disabled={loadingMore}
            className="mx-auto block rounded-xl bg-primary px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
          >
            {loadingMore ? "A carregar..." : "Ver mais"}
          </button>
        )}
      </div>

      {/* ---------- menus e visualizador ---------- */}
      {avatarMenu && isMe && (
        <ActionSheet
          title="Foto de perfil"
          onClose={() => setAvatarMenu(false)}
          actions={[
            ...(profile.avatarKey
              ? [
                  {
                    label: "Ver foto",
                    icon: <IconEye size={20} />,
                    onSelect: () => setViewAvatar(true),
                  },
                ]
              : []),
            {
              label: profile.avatarKey ? "Alterar foto" : "Adicionar foto",
              icon: <IconPhotoEdit size={20} />,
              onSelect: () => fileInput.current?.click(),
            },
            ...(profile.avatarKey
              ? [
                  {
                    label: "Remover foto",
                    icon: <IconTrash size={20} />,
                    danger: true,
                    onSelect: onRemoveAvatar,
                  } satisfies SheetAction,
                ]
              : []),
          ]}
        />
      )}

      {moreMenu && isMe && (
        <ActionSheet
          title="O meu perfil"
          onClose={() => setMoreMenu(false)}
          actions={[
            {
              label: isCompany ? "As minhas vagas" : "As minhas candidaturas",
              icon: <IconClipboardList size={20} />,
              onSelect: () => router.push("/applications"),
            },
            {
              label: "Comunidades",
              icon: <IconUsersGroup size={20} />,
              onSelect: () => router.push("/communities"),
            },
            {
              label: "Sair da conta",
              icon: <IconLogout size={20} />,
              danger: true,
              onSelect: signOut,
            },
          ]}
        />
      )}

      {viewAvatar && profile.avatarKey && (
        <Lightbox
          src={publicUrl(profile.avatarKey)}
          author={{
            name: profile.name,
            avatarUrl: publicUrl(profile.avatarKey),
            subtitle: "Foto de perfil",
          }}
          onClose={() => setViewAvatar(false)}
        />
      )}

    </div>
  );
}