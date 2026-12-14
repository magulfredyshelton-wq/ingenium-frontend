"use client";

import { IconArrowLeft } from "@tabler/icons-react";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { getSession } from "@/lib/authentication/session";
import { getPost } from "@/lib/feed/api";
import PostCard from "@/lib/feed/PostCard";
import type { FeedItem } from "@/lib/feed/types";

export default function PostPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();

  const [post, setPost] = useState<FeedItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    if (!getSession()) {
      router.replace("/login");
      return;
    }

    getPost(id)
      .then(setPost)
      .catch(() => setError(true))
      .finally(() => setLoading(false));
  }, [id, router]);

  return (
    <div className="mx-auto max-w-2xl space-y-4 p-4 pb-24 md:pb-4">
      <button
        onClick={() => router.back()}
        className="flex items-center gap-1 text-sm text-navy/60"
      >
        <IconArrowLeft size={18} />
        Voltar
      </button>

      {loading && <p className="text-sm text-navy/60">A carregar...</p>}

      {error && (
        <p className="text-sm text-red-600">
          Esta publicação não existe ou foi apagada.
        </p>
      )}

      {post && (
  <PostCard post={post} onDeleted={() => router.replace("/profile")} />
)}
    </div>
  );
}
