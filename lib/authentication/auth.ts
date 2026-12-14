import axios from "axios";
import { api } from "./api";
import type { Session } from "./session";
import { code } from "framer-motion/client";

export type VerificationPurpose = "REGISTER" | "PASSWORD_RESET";

function authError(error: unknown, fallback: string): Error {
  if (axios.isAxiosError(error)) {
    return new Error(error.response?.data?.error ?? fallback);
  }

  return error instanceof Error
    ? error
    : new Error("Erro de ligação ao servidor");
}

export async function login(
  email: string,
  password: string,
): Promise<Session> {
  try {
    const response = await api.post<Session>("/auth/login", {
      email,
      password,
    });
    return response.data;
  } catch (error) {
    throw authError(error, "Erro ao entrar");
  }
}

export async function checkUsername(
  username: string,
): Promise<{ available: boolean; message: string | null }> {
  const response = await api.get("/auth/username-available", {
    params: { username },
  });
  return response.data;
}

export async function requestVerificationCode(
  email: string,
  purpose: VerificationPurpose,
): Promise<void> {
  try {
    await api.post("/auth/send-code", { email, purpose });
  } catch (error) {
    throw authError(
      error,
      "Não foi possível pedir o código. Tente novamente.",
    );
  }
}

export async function registerStudent(
  email: string,
  password: string,
  username: string,
  fullName: string,
  birthDate: string,
  courseId: string,
  verificationCode: string,
): Promise<Session> {
  try {
    const response = await api.post<Session>("/auth/register/student", {
      email,
      password,
      username,
      fullName,
      birthDate,
      courseId,
      verificationCode
    });
    return response.data;
  } catch (error) {
    throw authError(error, "Erro ao registar");
  }
}

export async function registerCompany(
  email: string,
  password: string,
  username: string,
  companyName: string,
  corporateName: string,
  activityAreaId: string,
  verificationCode: string,
): Promise<Session> {
  try {
    const response = await api.post<Session>("/auth/register/company", {
      email,
      password,
      username,
      companyName,
      corporateName,
      activityAreaId,
      verificationCode
    });
    return response.data;
  } catch (error) {
    throw authError(error, "Erro ao registar");
  }
}

export async function loginWithGoogle(
  credential: string,
  courseId?: string | null,
): Promise<Session> {
  try {
    const response = await api.post<Session>("/auth/auth/google", {
      credential,
      courseId,
    });
    return response.data;
  } catch (error) {
    throw authError(error, "Erro ao entrar com Google");
  }
}

export async function resetPassword(
  email: string,
  code: string,
  newPassword: string,
): Promise<void> {
  try {
    await api.post("/auth/password/reset", { email, code, newPassword });
  } catch (error) {
    throw authError(error, "Não foi possível alterar a palavra-passe.");
  }
}

export async function loginWithGoogleCompany(
  credential: string,
  companyName: string,
  corporateName: string,
  activityAreaId: string,
): Promise<Session> {
  try {
    const response = await api.post<Session>("/auth/auth/google", {
      credential,
      role: "COMPANY",
      companyName,
      corporateName,
      activityAreaId,
    });
    return response.data;
  } catch (error) {
    throw authError(error, "Erro ao entrar com Google");
  }
}