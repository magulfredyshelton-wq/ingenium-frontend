"use client";

import {
  registerCompany,
  requestVerificationCode,
  loginWithGoogleCompany,
} from "@/lib/authentication/auth";
import { getActivityAreas, type Option } from "@/lib/authentication/catalog";
import { saveSession } from "@/lib/authentication/session";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Field } from "../components/FieldText";
import { AuthShell } from "../components/AuthShell";
import { UsernameField, useUsername } from "../components/UsernameField";
import { VerifyCodeStep, useCooldown } from "../components/VerifyCodeStep";
import { IconBuilding, IconLock, IconMail } from "@tabler/icons-react";
import { GoogleButton } from "../components/GoogleComponent";

const SHELL = {
  heading: "Encontre",
  highlight: "os melhores talentos",
  description:
    "Publique vagas e estágios e receba candidaturas de estudantes de todo o país.",
};

export default function RegisterCompany() {
  const router = useRouter();

  const [step, setStep] = useState<"data" | "code">("data");
  const [companyName, setCompanyName] = useState("");
  const [corporateName, setCorporateName] = useState("");
  const [areaId, setAreaId] = useState("");
  const [areas, setAreas] = useState<Option[]>([]);
  const username = useUsername();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [cooldown, setCooldown] = useCooldown();

  useEffect(() => {
    getActivityAreas()
      .then(setAreas)
      .catch(() => setAreas([]));
  }, []);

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

    if (!areaId) {
      setError("Escolha o sector de actividade.");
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
    setLoading(true);
    try {
      const session = await registerCompany(
        email,
        password,
        username.value,
        companyName,
        corporateName,
        areaId,
        code,
      );
      saveSession(session);
      router.push("/home");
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
      title="Criar conta de empresa"
      subtitle="Preencha os dados da sua empresa para começar"
      footer={footer}
    >
      <form onSubmit={handleData} className="space-y-4">
        <Field
          label="Nome da empresa"
          icon={<IconBuilding size={20} />}
          type="text"
          placeholder="Como é conhecida"
          required
          value={companyName}
          onChange={(event) => setCompanyName(event.target.value)}
        />
        <Field
          label="Razão social"
          icon={<IconBuilding size={20} />}
          type="text"
          placeholder="Nome legal (Lda, SA...)"
          required
          value={corporateName}
          onChange={(event) => setCorporateName(event.target.value)}
        />

        <label className="block">
          <span className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Sector de actividade
          </span>
          <select
            required
            value={areaId}
            onChange={(event) => setAreaId(event.target.value)}
            className="h-11 w-full rounded-lg border border-slate-200 bg-white px-3.5 text-sm text-navy outline-none focus:border-primary focus:ring-4 focus:ring-primary/15"
          >
            <option value="">Escolha...</option>
            {areas.map((area) => (
              <option key={area.id} value={area.id}>
                {area.name}
              </option>
            ))}
          </select>
        </label>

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
            if (!companyName.trim() || !corporateName.trim() || !areaId) {
              setError("Preencha o nome, a razão social e o sector primeiro.");
              return;
            }
            try {
              const session = await loginWithGoogleCompany(
                credential,
                companyName,
                corporateName,
                areaId,
              );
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
