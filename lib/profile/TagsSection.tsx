"use client";

import { IconPencil, IconPlus } from "@tabler/icons-react";
import { useState } from "react";
import { getTags } from "@/lib/feed/api";
import type { TagOption } from "@/lib/feed/types";
import { updateTags, type Profile } from "./api";

const MAX = 10;

export default function TagsSection({
  profile,
  isMe,
  onSaved,
  variant = "card",
}: {
  profile: Profile;
  isMe: boolean;
  onSaved: (p: Profile) => void;
  /** "inline": só #nome em texto, usado no topo do perfil */
  variant?: "card" | "inline";
}) {
  const [editing, setEditing] = useState(false);
  const [catalog, setCatalog] = useState<TagOption[]>([]);
  const [selected, setSelected] = useState<string[]>([]);
  const [search, setSearch] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  if (!isMe && profile.tags.length === 0) return null;

  async function startEdit() {
    setSelected(profile.tags.map((t) => t.slug));
    setSearch("");
    setError("");
    setEditing(true);
    if (catalog.length === 0) {
      try {
        setCatalog(await getTags());
      } catch {
        setError("Não foi possível carregar as hashtags.");
      }
    }
  }

  function toggle(slug: string) {
    setSelected((cur) =>
      cur.includes(slug)
        ? cur.filter((s) => s !== slug)
        : cur.length >= MAX
          ? cur
          : [...cur, slug],
    );
  }

  async function save() {
    setSaving(true);
    setError("");
    try {
      onSaved(await updateTags(selected));
      setEditing(false);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Erro ao guardar.");
    } finally {
      setSaving(false);
    }
  }

  const q = search.trim().toLowerCase();
  const nameOf = (slug: string) =>
    catalog.find((t) => t.slug === slug)?.name ??
    profile.tags.find((t) => t.slug === slug)?.name ??
    slug;
  const options = catalog
    .filter((t) => !selected.includes(t.slug))
    .filter((t) => !q || t.name.toLowerCase().includes(q))
    .slice(0, 30);

  if (editing) {
    return (
      <section className="space-y-3 rounded-2xl border bg-white p-3 shadow-sm">
        <div className="flex items-center">
          <h3 className="flex-1 text-sm font-semibold text-navy">Hashtags</h3>
          <span className="text-xs text-navy/50">
            {selected.length}/{MAX}
          </span>
        </div>

        <div className="flex flex-wrap gap-2">
          {selected.map((s) => (
            <button
              key={s}
              onClick={() => toggle(s)}
              className="rounded-full bg-primary px-3 py-1 text-xs text-white"
            >
              #{nameOf(s)} ×
            </button>
          ))}
        </div>

        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Procurar hashtags"
          className="h-9 w-full rounded-lg bg-surface px-3 text-sm text-navy outline-none"
        />

        <div className="flex max-h-40 flex-wrap gap-2 overflow-y-auto">
          {options.map((t) => (
            <button
              key={t.slug}
              onClick={() => toggle(t.slug)}
              className="rounded-full bg-surface px-3 py-1 text-xs text-navy"
            >
              #{t.name}
            </button>
          ))}
        </div>

        {error && (
          <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">{error}</p>
        )}

        <div className="flex justify-end gap-2">
          <button
            onClick={() => setEditing(false)}
            disabled={saving}
            className="rounded-xl border px-4 py-2 text-sm font-medium text-navy/70 disabled:opacity-50"
          >
            Cancelar
          </button>
          <button
            onClick={save}
            disabled={saving}
            className="rounded-xl bg-primary px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
          >
            {saving ? "A guardar..." : "Guardar"}
          </button>
        </div>
      </section>
    );
  }

  if (variant === "inline") {
    return (
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        {profile.tags.map((t) => (
          <span key={t.slug} className="text-sm font-medium text-primary">
            #{t.name}
          </span>
        ))}
        {isMe && (
          <button
            type="button"
            onClick={startEdit}
            aria-label={profile.tags.length ? "Editar hashtags" : "Adicionar hashtags"}
            className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs text-navy/50 hover:bg-surface hover:text-primary"
          >
            {profile.tags.length ? <IconPencil size={14} /> : <IconPlus size={14} />}
            {profile.tags.length ? "Editar" : "Adicionar hashtags"}
          </button>
        )}
      </div>
    );
  }

  return (
    <section className="space-y-2 rounded-2xl border bg-white p-3 shadow-sm">
      <div className="flex items-center">
        <h3 className="flex-1 text-sm font-semibold text-navy">Hashtags</h3>
        {isMe && (
          <button
            onClick={startEdit}
            aria-label="Editar hashtags"
            className="grid size-8 place-items-center rounded-full border text-navy/70 hover:bg-surface"
          >
            <IconPencil size={16} />
          </button>
        )}
      </div>

      {profile.tags.length > 0 ? (
        <p className="flex flex-wrap gap-x-2 gap-y-1 text-sm text-primary">
          {profile.tags.map((t) => (
            <span key={t.slug}>#{t.name}</span>
          ))}
        </p>
      ) : (
        <button onClick={startEdit} className="text-left text-sm italic text-navy/50">
          Adiciona hashtags dos teus interesses: melhoram o teu feed.
        </button>
      )}
    </section>
  );
}