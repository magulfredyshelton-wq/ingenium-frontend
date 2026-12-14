"use client";

import { useState } from "react";
import { IconMail, IconLock } from "@tabler/icons-react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Field } from "../components/FieldText";
import { AuthShell } from "../components/AuthShell";
import { GoogleButton } from "../components/GoogleComponent";
import {
  login,
  loginWithGoogle,
} from "@/lib/authentication/auth";
import { saveSession } from "@/lib/authentication/session";

export default function Login() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  async function handleSubmit(
    event: React.SyntheticEvent<HTMLFormElement>,
  ) {
    event.preventDefault();
    setError("");

    try {
      const session = await login(email, password);
      saveSession(session);
      router.push("/home");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao entrar");
    }
  }

  return (
    <AuthShell
      heading="De volta"
      highlight="ao jogo!"
      description="As suas conversas e as novas vagas para o seu curso já estão à sua espera."
      title="Entrar"
      subtitle="Use as suas credenciais para continuar"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <Field
          label="Email"
          icon={<IconMail size={20} />}
          type="email"
          placeholder="exemplo@mail.com"
          required
          value={email}
          onChange={(event) => setEmail(event.target.value)}
        />
        <Field
          label="Senha"
          icon={<IconLock size={20} />}
          type="password"
          placeholder="••••••••"
          required
          value={password}
          onChange={(event) => setPassword(event.target.value)}
        />

        {error && (
          <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">
            {error}
          </p>
        )}

        <button
          type="submit"
          className="mt-4 h-11 w-full rounded-lg border-b-4 border-primary-dark bg-primary text-sm font-semibold text-white transition hover:brightness-110 active:translate-y-0.5 active:border-b-2"
        >
          Entrar
        </button>

        <div className="my-6 flex items-center gap-3">
          <div className="h-px flex-1 bg-gray-200" />
          <span className="text-xs font-semibold uppercase text-gray-400">
            ou
          </span>
          <div className="h-px flex-1 bg-gray-200" />
        </div>

        <GoogleButton
          onError={() => setError("Não foi possível entrar com Google")}
          onCredential={async (credential) => {
            try {
              const session = await loginWithGoogle(credential);
              saveSession(session);
              router.push("/home");
            } catch (err) {
              setError(
                err instanceof Error
                  ? err.message
                  : "Erro ao entrar com Google",
              );
            }
          }}
        />
      </form>
    </AuthShell>
  );
}