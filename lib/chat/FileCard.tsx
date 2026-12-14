"use client";

import { IconDownload, IconFileText } from "@tabler/icons-react";

const KINDS: Record<string, { label: string; color: string }> = {
  pdf: { label: "PDF", color: "bg-red-500" },
  doc: { label: "DOC", color: "bg-blue-600" },
  docx: { label: "DOCX", color: "bg-blue-600" },
  xls: { label: "XLS", color: "bg-green-600" },
  xlsx: { label: "XLSX", color: "bg-green-600" },
  ppt: { label: "PPT", color: "bg-orange-500" },
  pptx: { label: "PPTX", color: "bg-orange-500" },
  txt: { label: "TXT", color: "bg-slate-500" },
};

export function extensionOf(name: string): string {
  const dot = name.lastIndexOf(".");
  return dot >= 0 ? name.slice(dot + 1).toLowerCase() : "";
}

export function kindOf(name: string) {
  const ext = extensionOf(name);
  return KINDS[ext] ?? { label: ext.toUpperCase() || "FICH", color: "bg-navy/60" };
}

export function formatSize(bytes: number) {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/** Cartão de documento ao estilo WhatsApp (ícone colorido + nome + tamanho + tipo). */
export default function FileCard({
  name,
  sizeBytes,
  href,
  mine = false,
}: {
  name: string;
  sizeBytes: number;
  href?: string;
  mine?: boolean;
}) {
  const kind = kindOf(name);

  const body = (
    <span
      className={`flex w-64 max-w-full items-center gap-3 rounded-xl p-2 ${
        mine ? "bg-white/15" : "bg-surface"
      }`}
    >
      <span
        className={`relative grid h-12 w-10 shrink-0 place-items-center rounded-md text-[9px] font-bold text-white ${kind.color}`}
      >
        <IconFileText size={18} className="opacity-90" />
        <span className="absolute bottom-0.5">{kind.label}</span>
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-medium">{name}</span>
        <span className={`block text-xs ${mine ? "text-white/75" : "text-navy/55"}`}>
          {formatSize(sizeBytes)} · {kind.label}
        </span>
      </span>
      {href && <IconDownload size={18} className="shrink-0 opacity-70" />}
    </span>
  );

  return href ? (
    <a href={href} target="_blank" rel="noreferrer" download={name} className="block">
      {body}
    </a>
  ) : (
    body
  );
}