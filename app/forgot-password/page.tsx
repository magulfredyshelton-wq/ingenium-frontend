"use client";

import { IconLock, IconMail } from "@tabler/icons-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import {
  requestVerificationCode,
  resetPassword,
} from "@/lib/authentication/auth";
import { logout } from "@/lib/authentication/session";
import { AuthShell } from "../components/AuthShell";
import { Field } from "../components/FieldText";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [codeSending, setCodeSending] = useState(false);
  const [sending, setSending] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setTimeout(
      () => setCooldown((seconds) => Math.max(0, seconds - 1)),
      1000,
    );
    return () => clearTimeout(timer);
  }, [cooldown]);

  async function sendCode() {
    if (codeSending || cooldown > 0) return;

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError("Introduza um email válido.");
      return;
    }

    setError("");
    setNotice("");
    setCodeSending(true);

    try {
      await requestVerificationCode(email.trim(), "PASSWORD_RESET");
      setCooldown(60);
      setNotice(
        "Se existir uma conta com este email, receberá um código válido durante 10 minutos. Verifique também o spam.",
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Não foi possível pedir o código.",
      );
    } finally {
      setCodeSending(false);
    }
  }

  async function handleSubmit(
    event: React.SyntheticEvent<HTMLFormElement>,
  ) {
    event.preventDefault();
    if (sending) return;

    setError("");

    if (!/^\d{6}$/.test(code)) {
      setError("Introduza o código de 6 dígitos recebido por email.");
      return;
    }

    if (password !== confirmation) {
      setError("As palavras-passe não coincidem.");
      return;
    }

    setSending(true);

    try {
      await resetPassword(email.trim(), code, password);
      logout();
      setPassword("");
      setConfirmation("");
      setCode("");
      setDone(true);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Não foi possível alterar a palavra-passe.",
      );
    } finally {
      setSending(false);
    }
  }

  return (
    <AuthShell
      heading="Volte à"
      highlight="sua rede"
      description="Peça um código por email e escolha uma nova palavra-passe para a sua conta."
      title="Recuperar palavra-passe"
      subtitle="O código é válido durante 10 minutos"
      footer={
        <Link
          href="/login"
          className="font-semibold text-primary hover:underline"
        >
          Voltar a entrar
        </Link>
      }
    >
      {done ? (
        <div role="status" className="space-y-4">
          <p className="rounded-lg bg-green-50 p-3 text-sm text-green-700">
            Palavra-passe alterada. Entre com a nova palavra-passe.
          </p>
          <Link
            href="/login"
            className="inline-block rounded-lg bg-primary px-4 py-2 font-semibold text-white"
          >
            Entrar
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <Field
            label="Email"
            icon={<IconMail size={20} />}
            type="email"
            required
            autoComplete="email"
            placeholder="Email da sua conta"
            value={email}
            onChange={(event) => {
              setEmail(event.target.value);
              setCode("");
              setNotice("");
            }}
          />

          <button
            type="button"
            onClick={sendCode}
            disabled={codeSending || cooldown > 0 || sending}
            className="rounded-lg border border-primary px-3 py-2 text-sm font-semibold text-primary disabled:opacity-50"
          >
            {codeSending
              ? "A pedir código..."
              : cooldown > 0
                ? `Pedir novo código em ${cooldown}s`
                : "Enviar código por email"}
          </button>

          {notice && (
            <p role="status" className="text-xs text-navy/70">
              {notice}
            </p>
          )}

          <Field
            label="Código recebido"
            icon={<IconMail size={20} />}
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            required
            maxLength={6}
            pattern="[0-9]{6}"
            placeholder="6 dígitos"
            value={code}
            onChange={(event) =>
              setCode(
                event.target.value.replace(/\D/g, "").slice(0, 6),
              )
            }
          />

          <Field
            label="Nova palavra-passe"
            icon={<IconLock size={20} />}
            type="password"
            autoComplete="new-password"
            required
            minLength={8}
            placeholder="Mínimo 8 caracteres"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />

          <Field
            label="Confirmar palavra-passe"
            icon={<IconLock size={20} />}
            type="password"
            autoComplete="new-password"
            required
            minLength={8}
            value={confirmation}
            onChange={(event) => setConfirmation(event.target.value)}
          />

          {error && (
            <p
              role="alert"
              className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600"
            >
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={sending || codeSending}
            className="h-11 w-full rounded-lg border-b-4 border-primary-dark bg-primary text-sm font-semibold text-white disabled:opacity-50"
          >
            {sending ? "A guardar..." : "Guardar nova palavra-passe"}
          </button>
        </form>
      )}
    </AuthShell>
  );
}