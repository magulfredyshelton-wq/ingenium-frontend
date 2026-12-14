"use client";

import {
  loginWithGoogle,
  registerStudent,
  requestVerificationCode,
} from "@/lib/authentication/auth";
import { saveSession } from "@/lib/authentication/session";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { Suspense, useState } from "react";
import { Field } from "../components/FieldText";
import { AuthShell } from "../components/AuthShell";
import { GoogleButton } from "../components/GoogleComponent";
import { UsernameField, useUsername } from "../components/UsernameField";
import { VerifyCodeStep, useCooldown } from "../components/VerifyCodeStep";
import {
  IconCalendar,
  IconLock,
  IconMail,
  IconUser,
} from "@tabler/icons-react";

const SHELL = {
  heading: "A sua rede",
  highlight: "começa aqui",
  description:
    "Dê o primeiro passo para expandir a sua rede e ser descoberto por empresas de todo o país.",
};

function RegisterStudentContent() {
  const router = useRouter();
  const params = useSearchParams();
  const courseId = params.get("courseId");

  const [step, setStep] = useState<"data" | "code">("data");
  const [fullName, setFullName] = useState("");
  const username = useUsername();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [birthDate, setBirthDate] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [cooldown, setCooldown] = useCooldown();

  const footer = (
    <>
      Já tem conta?{" "}
      <Link
        href="/login"
        className="font-semibold text-primary hover:underline"
      >
        Entrar
      </Link>
    </>
  );

  async function requestCode() {
    await requestVerificationCode(email.trim(), "REGISTER");
    setCooldown(60);
  }

  async function handleData(event: React.SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    if (!courseId) {
      setError("Escolha primeiro o seu curso.");
      return;
    }
    if (username.state !== "ok") {
      setError("Escolha um nome de utilizador disponível.");
      return;
    }

    setLoading(true);
    try {
      await requestCode();
      setStep("code");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao enviar o código");
    } finally {
      setLoading(false);
    }
  }

  async function handleCode(code: string) {
    setError("");
    if (!courseId) {
      setError("Escolha primeiro o seu curso.");
      return;
    }

    setLoading(true);
    try {
      const session = await registerStudent(
        email,
        password,
        username.value,
        fullName,
        birthDate,
        courseId,
        code,
      );
      saveSession(session);
      router.push("/chat");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao registar");
    } finally {
      setLoading(false);
    }
  }

  async function handleResend() {
    setError("");
    try {
      await requestCode();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao enviar o código");
    }
  }

  if (step === "code") {
    return (
      <VerifyCodeStep
        email={email}
        shell={SHELL}
        footer={footer}
        loading={loading}
        error={error}
        cooldown={cooldown}
        onSubmit={handleCode}
        onResend={handleResend}
        onChangeEmail={() => {
          setStep("data");
          setError("");
        }}
      />
    );
  }

  return (
    <AuthShell
      {...SHELL}
      title="Criar conta de estudante"
      subtitle="Preencha os seus dados para começar"
      footer={footer}
    >
      <form onSubmit={handleData} className="space-y-4">
        <Field
          label="Nome completo"
          icon={<IconUser size={20} />}
          type="text"
          placeholder="Digite o seu nome"
          required
          value={fullName}
          onChange={(event) => setFullName(event.target.value)}
        />

        <UsernameField username={username} />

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
          placeholder="Mínimo 8 caracteres"
          required
          minLength={8}
          value={password}
          onChange={(event) => setPassword(event.target.value)}
        />
        <Field
          label="Data de nascimento"
          icon={<IconCalendar size={20} />}
          type="date"
          required
          max={new Date().toISOString().split("T")[0]}
          value={birthDate}
          onChange={(event) => setBirthDate(event.target.value)}
          onClick={(event) => event.currentTarget.showPicker?.()}
        />

        {error && (
          <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={loading}
          className="mt-4 h-11 w-full rounded-lg border-b-4 border-primary-dark bg-primary text-sm font-semibold text-white transition hover:brightness-110 active:translate-y-0.5 active:border-b-2 disabled:opacity-60"
        >
          {loading ? "A enviar código..." : "Continuar"}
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
            if (!courseId) {
              setError("Escolha primeiro o curso.");
              return;
            }
            try {
              const session = await loginWithGoogle(credential, courseId);
              saveSession(session);
              router.push("/chat");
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

export default function RegisterStudent() {
  return (
    <Suspense
      fallback={
        <p className="p-4 text-center text-navy/60">A carregar registo...</p>
      }
    >
      <RegisterStudentContent />
    </Suspense>
  );
}
