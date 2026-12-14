import type { ReactNode } from "react";

type Props = {
  // texto do aside (lado esquerdo)
  heading: string;      // 1.ª linha, a branco
  highlight: string;    // 2.ª linha, a destacar
  description: string;  // frase pequena por baixo
  // cartão (lado direito)
  title: string;
  subtitle: string;
  children: ReactNode;
  footer?: ReactNode;
};

function Logo({ className = "" }: { className?: string }) {
  return (
    <span className={`font-display font-extrabold tracking-tight ${className}`}>
      <span className="text-primary-light">Ingen</span>ium
    </span>
  );
}

export function AuthShell({
  heading, highlight, description, title, subtitle, children, footer,
}: Props) {
  return (
    <div className="min-h-screen md:grid md:grid-cols-2">
      <aside className="relative hidden overflow-hidden bg-linear-to-b from-[#1A2A6C] via-navy to-[#080C1F] p-12 text-white md:flex md:flex-col md:justify-between">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(60%_45%_at_15%_0%,rgba(79,107,255,0.35),transparent)]" />
        <Logo className="relative text-2xl text-white" />
        <div className="relative">
          <h1 className="font-display text-5xl font-extrabold leading-[1.05] tracking-tight xl:text-6xl">
            {heading}
            <br />
            <span className="text-primary-light">{highlight}</span>
          </h1>
          <p className="mt-3 max-w-xs text-sm text-white/70">{description}</p>
        </div>
      </aside>

      <main className="flex min-h-screen flex-col items-center justify-center bg-surface px-6 py-10">
        <Logo className="mb-6 text-2xl text-navy md:hidden" />
        <div className="w-full max-w-sm rounded-xl border-t-4 border-primary bg-white p-8 shadow-sm ring-1 ring-black/5">
          <h2 className="font-display text-2xl font-extrabold text-navy">{title}</h2>
          <p className="mt-1 text-sm text-slate-500">{subtitle}</p>
          <div className="mt-6">{children}</div>
        </div>
        {footer && <div className="mt-5 text-sm text-slate-500">{footer}</div>}
      </main>
    </div>
  );
}