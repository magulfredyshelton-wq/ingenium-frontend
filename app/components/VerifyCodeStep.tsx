"use client";

import { IconKey } from "@tabler/icons-react";
import { useEffect, useState, type ComponentProps, type ReactNode } from "react";
import { AuthShell } from "./AuthShell";
import { Field } from "./FieldText";

/** Contagem decrescente (segundos) para o botão de reenviar o código. */
export function useCooldown() {
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setTimeout(
      () => setCooldown((seconds) => Math.max(0, seconds - 1)),
      1000,
    );
    return () => clearTimeout(timer);
  }, [cooldown]);

  return [cooldown, setCooldown] as const;
}

type Props = {
  email: string;
  /** heading, highlight, description do AuthShell (lado esquerdo) */
  shell: Pick<
    ComponentProps<typeof AuthShell>,
    "heading" | "highlight" | "description"
  >;
  footer: ReactNode;
  loading: boolean;
  error: string;
  cooldown: number;
  onSubmit: (code: string) => void;
  onResend: () => void;
  onChangeEmail: () => void;
};

export function VerifyCodeStep({
  email,
  shell,
  footer,
  loading,
  error,
  cooldown,
  onSubmit,
  onResend,
  onChangeEmail,
}: Props) {
  const [code, setCode] = useState("");

  return (
    <AuthShell
      {...shell}
      title="Confirme o seu email"
      subtitle={`Enviámos um código de 6 dígitos para ${email}`}
      footer={footer}
    >
      <form
        onSubmit={(event) => {
          event.preventDefault();
          onSubmit(code);
        }}
        className="space-y-4"
      >
        <Field
          label="Código de verificação"
          icon={<IconKey size={20} />}
          type="text"
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={6}
          placeholder="000000"
          required
          value={code}
          onChange={(event) =>
            setCode(event.target.value.replace(/\D/g, "").slice(0, 6))
          }
        />

        {error && (
          <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={loading || code.length !== 6}
          className="mt-4 h-11 w-full rounded-lg border-b-4 border-primary-dark bg-primary text-sm font-semibold text-white transition hover:brightness-110 active:translate-y-0.5 active:border-b-2 disabled:opacity-60"
        >
          {loading ? "A confirmar..." : "Confirmar e criar conta"}
        </button>

        <div className="flex items-center justify-between text-sm">
          <button
            type="button"
            onClick={onChangeEmail}
            className="text-gray-500 hover:underline"
          >
            Mudar email
          </button>
          <button
            type="button"
            onClick={onResend}
            disabled={cooldown > 0}
            className="font-semibold text-primary hover:underline disabled:text-gray-400 disabled:no-underline"
          >
            {cooldown > 0
              ? `Reenviar código (${cooldown}s)`
              : "Reenviar código"}
          </button>
        </div>
      </form>
    </AuthShell>
  );
}