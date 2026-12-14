"use client";

import { IconX } from "@tabler/icons-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { apiError, getTags } from "@/lib/feed/api";
import type { TagOption } from "@/lib/feed/types";
import { createCommunity, updateCommunity, type Community } from "./api";

/** Criar (sem `community`) ou editar uma comunidade. */
export default function CommunityForm({
  community,
  onClose,
  onSaved,
}: {
  community?: Community;
  onClose: () => void;
  onSaved: (c: Community) => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [name, setName] = useState(community?.name ?? "");
  const [description, setDescription] = useState(community?.description ?? "");
  const [rules, setRules] = useState(community?.rules ?? "");
  const [tags, setTags] = useState<string[]>(community?.tags.map((t) => t.slug) ?? []);
  const [allTags, setAllTags] = useState<TagOption[]>([]);
  const [tagSearch, setTagSearch] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const el = dialog.current;
    if (el && !el.open) el.showModal();
    getTags().then(setAllTags).catch(() => setAllTags([]));
  }, []);

  const options = useMemo(
    () =>
      allTags
        .filter(
          (t) =>
            !tags.includes(t.slug) &&
            t.name.toLowerCase().includes(tagSearch.toLowerCase()),
        )
        .slice(0, 10),
    [allTags, tags, tagSearch],
  );

  const nameOf = (slug: string) =>
    allTags.find((t) => t.slug === slug)?.name ??
    community?.tags.find((t) => t.slug === slug)?.name ??
    slug;

  async function save() {
    if (saving) return;
    const clean = name.trim();
    if (clean.length < 3) {
      setError("O nome deve ter pelo menos 3 caracteres.");
      return;
    }
    setSaving(true);
    setError("");
    const input = {
      name: clean,
      description: description.trim() || undefined,
      rules: rules.trim() || undefined,
      tags,
    };
    try {
      const saved = community
        ? await updateCommunity(community.id, input)
        : await createCommunity(input);
      onSaved(saved);
      dialog.current?.close();
    } catch (err) {
      setError(apiError(err, "Não foi possível guardar."));
      setSaving(false);
    }
  }

  const field = "w-full rounded-xl bg-surface px-3 py-2.5 text-sm text-navy outline-none";

  return (
    <dialog
      ref={dialog}
      onClose={onClose}
      onCancel={(e) => saving && e.preventDefault()}
      className="m-auto w-[calc(100%_-_2rem)] max-w-md rounded-2xl bg-white p-5 text-navy shadow-xl backdrop:bg-black/40"
    >
      <div className="flex items-center justify-between">
        <h2 className="font-semibold">{community ? "Editar comunidade" : "Nova comunidade"}</h2>
        <button
          type="button"
          onClick={() => dialog.current?.close()}
          disabled={saving}
          aria-label="Fechar"
          className="rounded-full p-2 hover:bg-surface"
        >
          <IconX size={20} />
        </button>
      </div>

      <div className="mt-4 space-y-3">
        <input
          autoFocus
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={80}
          placeholder="Nome (ex.: Programadores de Maputo)"
          className={`${field} font-semibold`}
        />
        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          maxLength={1000}
          rows={3}
          placeholder="Sobre o que é esta comunidade?"
          className={`${field} resize-none`}
        />
        <textarea
          value={rules}
          onChange={(e) => setRules(e.target.value)}
          maxLength={2000}
          rows={3}
          placeholder="Regras (opcional)"
          className={`${field} resize-none`}
        />

        <div>
          <p className="text-xs font-medium text-navy/60">
            Tags ({tags.length}/5) — ajudam a sugerir a comunidade a quem tem estas competências
          </p>
          {tags.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-1.5">
              {tags.map((slug) => (
                <button
                  key={slug}
                  type="button"
                  onClick={() => setTags((t) => t.filter((x) => x !== slug))}
                  className="fade-in flex items-center gap-1 rounded-full bg-primary px-2.5 py-1 text-xs font-medium text-white"
                >
                  #{nameOf(slug)} <IconX size={12} />
                </button>
              ))}
            </div>
          )}
          {tags.length < 5 && (
            <>
              <input
                value={tagSearch}
                onChange={(e) => setTagSearch(e.target.value)}
                placeholder="Procurar tag"
                className={`${field} mt-2`}
              />
              <div className="mt-2 flex flex-wrap gap-1.5">
                {options.map((t) => (
                  <button
                    key={t.slug}
                    type="button"
                    onClick={() => setTags((cur) => [...cur, t.slug].slice(0, 5))}
                    className="rounded-full bg-surface px-2.5 py-1 text-xs text-navy/70 hover:bg-primary/10 hover:text-primary"
                  >
                    #{t.name}
                  </button>
                ))}
              </div>
            </>
          )}
        </div>

        {error && (
          <p role="alert" className="text-sm text-red-600">
            {error}
          </p>
        )}

        <button
          type="button"
          onClick={save}
          disabled={saving}
          className="w-full rounded-xl bg-primary py-3 text-sm font-semibold text-white disabled:opacity-40"
        >
          {saving ? "A guardar..." : community ? "Guardar" : "Criar comunidade"}
        </button>
      </div>
    </dialog>
  );
}