"use client";

import {
  IconArchive,
  IconArchiveOff,
  IconDots,
  IconHeart,
  IconHeartFilled,
  IconMessageCircle,
  IconShieldX,
  IconTrash,
  IconUsersGroup,
} from "@tabler/icons-react";
import Link from "next/link";
import JobActions from "@/lib/applications/JobActions";
import { useState } from "react";
import { getSession } from "@/lib/authentication/session";
import { removeCommunityPost } from "@/lib/communities/api";
import ShareButton from "@/lib/sharing/ShareButton";
import ActionSheet, { type SheetAction } from "@/lib/ui/ActionSheet";
import Lightbox from "@/lib/ui/Lightbox";
import Comments from "./Comments";
import { apiError, deletePost, publicUrl, setArchived, setLike } from "./api";
import type { FeedItem } from "./types";

const TYPE_LABEL = { JOB: "Vaga", PROJECT: "Projeto", GENERAL: "Publicação" } as const;

const WORK_TYPE: Record<string, string> = {
  INTERNSHIP: "Estágio",
  JOB: "Emprego",
  BOTH: "Estágio ou emprego",
};

function timeAgo(iso: string): string {
  const s = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 60) return "agora";
  const m = Math.floor(s / 60);
  if (m < 60) return `${m} min`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h} h`;
  return `${Math.floor(h / 24)} d`;
}

export default function PostCard({
  post,
  onDeleted,
  onArchivedChange,
  canModerate = false,
  hideCommunity = false,
}: {
  post: FeedItem;
  /** apagada (ou removida pela moderação): sai da lista */
  onDeleted?: (postId: string) => void;
  /** arquivada/desarquivada: a lista decide se a mantém */
  onArchivedChange?: (postId: string, archived: boolean) => void;
  /** dono/admin da comunidade onde o post está a ser mostrado */
  canModerate?: boolean;
  /** na página da própria comunidade não é preciso mostrar o nome dela */
  hideCommunity?: boolean;
}) {
  const { author, job } = post;
  const myId = getSession()?.userId;
  const isMine = author.id === myId;

  const [liked, setLiked] = useState(post.likedByMe);
  const [likes, setLikes] = useState(post.likesCount);
  const [beat, setBeat] = useState(0);
  const [commentsCount, setCommentsCount] = useState(post.commentsCount);
  const [showComments, setShowComments] = useState(false);
  const [busy, setBusy] = useState(false);
  const [leaving, setLeaving] = useState<null | (() => void)>(null);
  const [removed, setRemoved] = useState(false);
  const [menu, setMenu] = useState(false);
  const [zoom, setZoom] = useState<number | null>(null);
  const [archived, setArchivedState] = useState(post.archived);

  const hero = post.media[0];
  const rest = post.media.slice(1);
  const heroIsVideo = hero?.contentType.startsWith("video/");
  // só as fotos entram no visualizador (os vídeos tocam no próprio cartão)
  const photos = post.media.filter((m) => !m.contentType.startsWith("video/"));
  const openPhoto = (key: string) => setZoom(Math.max(0, photos.findIndex((m) => m.key === key)));

  async function toggleLike() {
    const next = !liked;
    setLiked(next);
    setLikes((n) => n + (next ? 1 : -1));
    if (next) setBeat((b) => b + 1);
    try {
      await setLike(post.postId, next);
    } catch {
      setLiked(!next);
      setLikes((n) => n + (next ? -1 : 1));
    }
  }

  /** anima a saída do cartão e só depois o tira da lista */
  function leave(after: () => void) {
    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) after();
    else setLeaving(() => after);
  }

  async function remove() {
    if (busy || !window.confirm("Apagar esta publicação? Não dá para desfazer.")) return;
    setBusy(true);
    try {
      await deletePost(post.postId);
      leave(() => {
        setRemoved(true);
        onDeleted?.(post.postId);
      });
    } catch (err) {
      setBusy(false);
      window.alert(apiError(err, "Não foi possível apagar. Tenta de novo."));
    }
  }

  async function toggleArchive() {
    if (busy) return;
    const next = !archived;
    setBusy(true);
    try {
      await setArchived(post.postId, next);
      setArchivedState(next);
      setBusy(false);
      if (onArchivedChange) {
        leave(() => {
          setRemoved(true);
          onArchivedChange(post.postId, next);
        });
      }
    } catch (err) {
      setBusy(false);
      window.alert(apiError(err, "Não foi possível actualizar. Tenta de novo."));
    }
  }

  async function moderate() {
    if (!post.community || busy) return;
    if (!window.confirm("Remover esta publicação da comunidade?")) return;
    setBusy(true);
    try {
      await removeCommunityPost(post.community.id, post.postId);
      leave(() => {
        setRemoved(true);
        onDeleted?.(post.postId);
      });
    } catch (err) {
      setBusy(false);
      window.alert(apiError(err, "Não foi possível remover."));
    }
  }

  const actions: SheetAction[] = [];
  if (isMine) {
    actions.push({
      label: archived ? "Desarquivar" : "Arquivar",
      icon: archived ? <IconArchiveOff size={20} /> : <IconArchive size={20} />,
      onSelect: toggleArchive,
    });
    actions.push({
      label: "Apagar",
      icon: <IconTrash size={20} />,
      danger: true,
      onSelect: remove,
    });
  } else if (canModerate && post.community) {
    actions.push({
      label: "Remover da comunidade",
      icon: <IconShieldX size={20} />,
      danger: true,
      onSelect: moderate,
    });
  }

  if (removed) return null;

  return (
    <article
      onAnimationEnd={(e) => {
        if (leaving && e.target === e.currentTarget) leaving();
      }}
      className={`overflow-hidden rounded-2xl border bg-white shadow-sm hover:shadow-md ${
        leaving ? "leaving" : ""
      }`}
    >
      {archived && (
        <p className="flex items-center gap-1.5 bg-amber-50 px-4 py-1.5 text-xs font-medium text-amber-800">
          <IconArchive size={14} /> Arquivada — só tu a vês
        </p>
      )}

      {post.community && !hideCommunity && (
        <Link
          href={`/communities/${post.community.id}`}
          className="flex items-center gap-1.5 bg-primary/5 px-4 py-1.5 text-xs font-medium text-primary hover:bg-primary/10"
        >
          <IconUsersGroup size={14} /> {post.community.name}
        </Link>
      )}

      <header className="flex items-center gap-3 p-4 pb-3">
        <Link
          href={`/profile/${author.id}`}
          className="flex min-w-0 flex-1 items-center gap-3"
        >
          {author.avatarKey ? (
            <img
              src={publicUrl(author.avatarKey)}
              alt=""
              className="size-10 shrink-0 rounded-full object-cover"
            />
          ) : (
            <span className="grid size-10 shrink-0 place-items-center rounded-full bg-primary/10 font-semibold text-primary">
              {author.name[0]}
            </span>
          )}
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-navy">{author.name}</p>
            <p className="truncate text-xs text-navy/60">
              {author.subtitle ? `${author.subtitle} · ` : ""}
              {timeAgo(post.createdAt)}
            </p>
          </div>
        </Link>
        <span className="rounded-full bg-surface px-2 py-0.5 text-[11px] font-medium text-navy/70">
          {TYPE_LABEL[post.type]}
        </span>
        {actions.length > 0 && (
          <button
            type="button"
            onClick={() => setMenu(true)}
            disabled={busy}
            aria-label="Mais opções"
            className="-mr-2 grid size-8 place-items-center rounded-full text-navy/50 hover:bg-surface disabled:opacity-40"
          >
            <IconDots size={18} />
          </button>
        )}
      </header>

      {/* foto: cerca de 60% do cartão */}
      {hero &&
        (heroIsVideo ? (
          <video
            src={publicUrl(hero.key)}
            controls
            className="h-[60svh] max-h-[34rem] w-full bg-black object-contain"
          />
        ) : (
          <button
            type="button"
            onClick={() => openPhoto(hero.key)}
            aria-label="Ver foto"
            className="block w-full overflow-hidden active:!scale-100"
          >
            <img
              src={publicUrl(hero.key)}
              alt={post.title ?? ""}
              loading="lazy"
              className="h-[60svh] max-h-[34rem] w-full object-cover hover:scale-[1.02]"
            />
          </button>
        ))}

      <div className="p-4 pt-3">
        {post.title && <h3 className="font-semibold text-navy">{post.title}</h3>}
        {post.content && (
          <p className="mt-1 whitespace-pre-wrap break-words text-sm text-navy/80">
            {post.content}
          </p>
        )}

        {job && (
          <p className="mt-2 text-xs text-navy/60">
            {job.workType ? (WORK_TYPE[job.workType] ?? job.workType) : ""}
            {job.daysLeft != null ? ` · faltam ${job.daysLeft} dias` : ""}
          </p>
        )}

        {rest.length > 0 && (
          <div className="mt-3 grid gap-2">
            {rest.map((m) =>
              m.contentType.startsWith("video/") ? (
                <video key={m.key} src={publicUrl(m.key)} controls className="w-full rounded-xl" />
              ) : (
                <img
                  key={m.key}
                  src={publicUrl(m.key)}
                  alt=""
                  loading="lazy"
                  onClick={() => openPhoto(m.key)}
                  className="w-full cursor-zoom-in rounded-xl object-cover"
                />
              ),
            )}
          </div>
        )}

        {post.tags.length > 0 && (
          <p className="mt-3 flex flex-wrap gap-x-2 text-xs text-primary">
            {post.tags.map((t) => (
              <span key={t}>#{t}</span>
            ))}
          </p>
        )}

        <footer className="mt-3 flex items-center gap-5 border-t pt-2 text-sm text-navy/60">
          <button
            onClick={toggleLike}
            aria-pressed={liked}
            aria-label="Gostar"
            className={`flex items-center gap-1.5 ${liked ? "text-red-500" : "hover:text-red-400"}`}
          >
            <span key={beat} className={beat ? "beat inline-flex" : "inline-flex"}>
              {liked ? <IconHeartFilled size={20} /> : <IconHeart size={20} />}
            </span>
            {likes}
          </button>

          <button
            onClick={() => setShowComments((v) => !v)}
            aria-label="Comentários"
            aria-expanded={showComments}
            className={`flex items-center gap-1.5 ${showComments ? "text-primary" : "hover:text-primary"}`}
          >
            <IconMessageCircle size={20} />
            {commentsCount}
          </button>

          {!archived && (
            <ShareButton
              postId={post.postId}
              title={post.title}
              className="flex items-center gap-1.5 hover:text-primary"
            />
          )}

          {job && (
            <span className="ml-auto">
              <JobActions
                postId={post.postId}
                companyId={author.id}
                appliedByMe={job.appliedByMe}
                applicationsCount={job.applicationsCount}
              />
            </span>
          )}
        </footer>

        {showComments && (
          <Comments postId={post.postId} onAdded={() => setCommentsCount((n) => n + 1)} />
        )}
      </div>

      {menu && (
        <ActionSheet
          title={TYPE_LABEL[post.type]}
          actions={actions}
          onClose={() => setMenu(false)}
        />
      )}

      {zoom !== null && photos.length > 0 && (
        <Lightbox
          images={photos.map((m) => publicUrl(m.key))}
          startIndex={zoom}
          author={{
            name: author.name,
            avatarUrl: author.avatarKey ? publicUrl(author.avatarKey) : null,
            subtitle: timeAgo(post.createdAt),
          }}
          caption={[post.title, post.content].filter(Boolean).join("\n\n")}
          onClose={() => setZoom(null)}
          footer={
            <>
              <button
                type="button"
                onClick={toggleLike}
                aria-pressed={liked}
                aria-label="Gostar"
                className={`flex items-center gap-1.5 text-sm ${liked ? "text-red-400" : ""}`}
              >
                <span key={beat} className={beat ? "beat inline-flex" : "inline-flex"}>
                  {liked ? <IconHeartFilled size={24} /> : <IconHeart size={24} />}
                </span>
                {likes}
              </button>
              <button
                type="button"
                onClick={() => {
                  setZoom(null);
                  setShowComments(true);
                }}
                aria-label="Comentários"
                className="flex items-center gap-1.5 text-sm"
              >
                <IconMessageCircle size={24} />
                {commentsCount}
              </button>
              {!archived && (
                <ShareButton
                  postId={post.postId}
                  title={post.title}
                  className="flex items-center gap-1.5 text-sm"
                />
              )}
            </>
          }
        />
      )}
    </article>
  );
}