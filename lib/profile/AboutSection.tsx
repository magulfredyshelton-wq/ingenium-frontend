"use client";

import {
  IconBrandGithub,
  IconBrandLinkedin,
  IconMail,
  IconMapPin,
  IconPencil,
  IconPhone,
  IconWorld,
} from "@tabler/icons-react";
import { useEffect, useState } from "react";
import { updateProfile, type Profile, type UpdateProfileInput } from "./api";

const BIO_MAX = 500;

const inputCls =
  "mt-1 w-full rounded-lg border px-3 py-2 text-sm text-navy outline-none focus:border-primary";

function formFrom(p: Profile): UpdateProfileInput {
  return {
    bio: p.bio ?? "",
    phone: p.contact.phone ?? "",
    contactEmail: p.contact.email ?? "",
    website: p.contact.website ?? "",
    linkedin: p.contact.linkedin ?? "",
    github: p.contact.github ?? "",
    location: p.contact.location ?? "",
  };
}

function shortUrl(url: string) {
  return url.replace(/^https?:\/\//i, "").replace(/\/$/, "");
}

function ContactRow({
  icon,
  text,
  href,
}: {
  icon: React.ReactNode;
  text: string;
  href?: string;
}) {
  const body = (
    <>
      <span className="shrink-0 text-navy/50">{icon}</span>
      <span className="truncate">{text}</span>
    </>
  );

  if (!href) {
    return <li className="flex items-center gap-2 text-sm text-navy/80">{body}</li>;
  }

  return (
    <li>
      <a
        href={href}
        target={href.startsWith("http") ? "_blank" : undefined}
        rel="noopener noreferrer"
        className="flex items-center gap-2 text-sm text-primary hover:underline"
      >
        {body}
      </a>
    </li>
  );
}

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block text-xs font-medium text-navy/70">
      {label}
      {children}
    </label>
  );
}

export default function AboutSection({
  profile,
  isMe,
  onSaved,
  editSignal = 0,
}: {
  profile: Profile;
  isMe: boolean;
  onSaved: (p: Profile) => void;
  /** muda de valor (ex.: contador) para abrir a edição a partir de fora ("Editar perfil") */
  editSignal?: number;
}) {
  const isCompany = profile.type === "COMPANY";
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState<UpdateProfileInput>(() => formFrom(profile));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!isMe || editSignal === 0) return;
    setForm(formFrom(profile));
    setError("");
    setEditing(true);
    // só reage ao pedido de edição, não a cada mudança do perfil
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editSignal, isMe]);

  const c = profile.contact;
  const hasContact = !!(
    c.phone ||
    c.email ||
    c.website ||
    c.linkedin ||
    c.github ||
    c.location
  );

  // no perfil de outra pessoa, sem nada para mostrar, não aparece
  if (!isMe && !profile.bio && !hasContact) return null;

  const title = isCompany
    ? "Sobre a empresa"
    : isMe
      ? "Sobre mim"
      : "Sobre";

  function set<K extends keyof UpdateProfileInput>(
    key: K,
    value: UpdateProfileInput[K],
  ) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  function startEdit() {
    setForm(formFrom(profile));
    setError("");
    setEditing(true);
  }

  async function save() {
    setSaving(true);
    setError("");
    try {
      const updated = await updateProfile(form);
      onSaved(updated);
      setEditing(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Não foi possível guardar.");
    } finally {
      setSaving(false);
    }
  }

  if (editing) {
    return (
      <section className="space-y-3 rounded-2xl border bg-white p-3 shadow-sm">
        <h3 className="text-sm font-semibold text-navy">{title}</h3>

        <Field label="Texto de apresentação">
          <textarea
            value={form.bio}
            onChange={(e) => set("bio", e.target.value.slice(0, BIO_MAX))}
            rows={4}
            placeholder={
              isCompany
                ? "O que faz a tua empresa, que áreas e que tipo de talento procura."
                : "Quem és, o que estudas e o que procuras (estágio, emprego, projetos)."
            }
            className={`${inputCls} resize-none`}
          />
          <span className="mt-0.5 block text-right text-[11px] text-navy/50">
            {form.bio.length}/{BIO_MAX}
          </span>
        </Field>

        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Telefone">
            <input
              value={form.phone}
              onChange={(e) => set("phone", e.target.value)}
              placeholder="+258 84 000 0000"
              inputMode="tel"
              className={inputCls}
            />
          </Field>
          <Field label="Email de contacto">
            <input
              value={form.contactEmail}
              onChange={(e) => set("contactEmail", e.target.value)}
              placeholder="contacto@exemplo.com"
              inputMode="email"
              className={inputCls}
            />
          </Field>
          <Field label="Localização">
            <input
              value={form.location}
              onChange={(e) => set("location", e.target.value)}
              placeholder="Maputo, Moçambique"
              className={inputCls}
            />
          </Field>
          <Field label="Site">
            <input
              value={form.website}
              onChange={(e) => set("website", e.target.value)}
              placeholder="exemplo.co.mz"
              className={inputCls}
            />
          </Field>
          <Field label="LinkedIn">
            <input
              value={form.linkedin}
              onChange={(e) => set("linkedin", e.target.value)}
              placeholder="linkedin.com/in/o-teu-nome"
              className={inputCls}
            />
          </Field>
          {!isCompany && (
            <Field label="GitHub">
              <input
                value={form.github}
                onChange={(e) => set("github", e.target.value)}
                placeholder="github.com/o-teu-utilizador"
                className={inputCls}
              />
            </Field>
          )}
        </div>

        {error && (
          <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">
            {error}
          </p>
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

  return (
    <section className="space-y-3 rounded-2xl border bg-white p-3 shadow-sm">
      <div className="flex items-center">
        <h3 className="flex-1 text-sm font-semibold text-navy">{title}</h3>
        {isMe && (
          <button
            onClick={startEdit}
            aria-label="Editar"
            title="Editar"
            className="grid size-8 place-items-center rounded-full border text-navy/70 hover:bg-surface"
          >
            <IconPencil size={16} />
          </button>
        )}
      </div>

      {profile.bio ? (
        <p className="whitespace-pre-line text-sm text-navy/80">{profile.bio}</p>
      ) : (
        isMe && (
          <button
            onClick={startEdit}
            className="text-left text-sm italic text-navy/50 underline-offset-2 hover:underline"
          >
            Escreve algo sobre ti para as pessoas e as empresas te conhecerem.
          </button>
        )
      )}

      {hasContact && (
        <ul className="space-y-1.5">
          {c.location && (
            <ContactRow icon={<IconMapPin size={16} />} text={c.location} />
          )}
          {c.phone && (
            <ContactRow
              icon={<IconPhone size={16} />}
              text={c.phone}
              href={`tel:${c.phone.replace(/[^+\d]/g, "")}`}
            />
          )}
          {c.email && (
            <ContactRow
              icon={<IconMail size={16} />}
              text={c.email}
              href={`mailto:${c.email}`}
            />
          )}
          {c.website && (
            <ContactRow
              icon={<IconWorld size={16} />}
              text={shortUrl(c.website)}
              href={c.website}
            />
          )}
          {c.linkedin && (
            <ContactRow
              icon={<IconBrandLinkedin size={16} />}
              text={shortUrl(c.linkedin)}
              href={c.linkedin}
            />
          )}
          {c.github && (
            <ContactRow
              icon={<IconBrandGithub size={16} />}
              text={shortUrl(c.github)}
              href={c.github}
            />
          )}
        </ul>
      )}
    </section>
  );
}