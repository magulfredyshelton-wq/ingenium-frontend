"use client";

import Link from "next/link";
import type { RichContent } from "./types";

const percent = (n: number) => `${Math.round(n * 100)}%`;

function Skills({ label, items }: { label: string; items: string[] }) {
  if (items.length === 0) return null;
  return (
    <p className="mt-1 text-xs text-navy/60">
      <span className="font-medium">{label}:</span> {items.join(", ")}
    </p>
  );
}

function List({ title, items }: { title: string; items: string[] }) {
  if (items.length === 0) return null;
  return (
    <div className="mt-3">
      <p className="text-xs font-semibold uppercase text-navy/50">{title}</p>
      <ul className="mt-1 list-disc space-y-0.5 pl-4 text-sm text-navy/80">
        {items.map((i) => (
          <li key={i}>{i}</li>
        ))}
      </ul>
    </div>
  );
}

function Badge({ value }: { value: number }) {
  return (
    <span className="shrink-0 rounded-full bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary">
      {percent(value)}
    </span>
  );
}

export default function RichMessage({
  rich,
  onNavigate,
}: {
  rich: RichContent;
  onNavigate: () => void;
}) {
  if (rich.kind === "jobs") {
    return (
      <div className="mt-2 space-y-2">
        {rich.items.map((j) => (
          <article key={j.vagaId} className="rounded-xl bg-surface p-3">
            <div className="flex items-start justify-between gap-2">
              <h3 className="text-sm font-semibold text-navy">{j.titulo}</h3>
              <Badge value={j.pontuacao} />
            </div>
            {j.explicacao && (
              <p className="mt-1 text-xs text-navy/80">{j.explicacao}</p>
            )}
            <Skills label="Já tem" items={j.competenciasEmComum} />
            <Skills label="Em falta" items={j.competenciasEmFalta} />
          </article>
        ))}
      </div>
    );
  }

  if (rich.kind === "partners") {
    return (
      <div className="mt-2 space-y-2">
        {rich.items.map((p) => (
          <article key={p.utilizadorId} className="rounded-xl bg-surface p-3">
            <div className="flex items-start justify-between gap-2">
              <h3 className="text-sm font-semibold text-navy">{p.nome}</h3>
              <Badge value={p.pontuacao} />
            </div>
            {p.explicacao && (
              <p className="mt-1 text-xs text-navy/80">{p.explicacao}</p>
            )}
            <Skills label="Em comum" items={p.competenciasEmComum} />
            <Skills label="Complementa" items={p.competenciasComplementares} />
            <Link
              href={`/chat/${p.utilizadorId}`}
              onClick={onNavigate}
              className="mt-2 inline-block text-xs font-medium text-primary hover:underline"
            >
              Enviar mensagem
            </Link>
          </article>
        ))}
      </div>
    );
  }

  const d = rich.data;
  return (
    <div className="mt-2 rounded-xl bg-surface p-3">
      <p className="text-2xl font-bold text-primary">
        {d.pontuacao}
        <span className="text-sm font-medium text-navy/50"> / 100</span>
      </p>
      <p className="mt-1 text-sm text-navy/80">{d.resumo}</p>
      <List title="Pontos fortes" items={d.pontosFortes} />
      <List title="Melhorias" items={d.melhorias} />
      <List title="Competências sugeridas" items={d.competenciasSugeridas} />
      {d.sobreSugerido && (
        <div className="mt-3 rounded-lg bg-white p-3">
          <p className="text-xs font-semibold uppercase text-navy/50">
            Sugestão para o "Sobre mim"
          </p>
          <p className="mt-1 whitespace-pre-wrap text-sm text-navy/80">
            {d.sobreSugerido}
          </p>
        </div>
      )}
    </div>
  );
}