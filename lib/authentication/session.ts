export type Session = {
  token: string;
  type: "STUDENT" | "COMPANY";
  userId: string;
};

export const SESSION_CHANGED = "ingenium:session-changed";

export function getTokenExpiresAt(token: string): number | null {
  try {
    const payload = token.split(".")[1];
    if (!payload) return null;

    const base64 = payload.replace(/-/g, "+").replace(/_/g, "/");
    const decoded = JSON.parse(
      atob(base64.padEnd(Math.ceil(base64.length / 4) * 4, "=")),
    );

    return typeof decoded.exp === "number" ? decoded.exp * 1000 : null;
  } catch {
    return null;
  }
}

export function saveSession(session: Session) {
  const expiresAt = getTokenExpiresAt(session.token);

  if (
    !session.userId ||
    !["STUDENT", "COMPANY"].includes(session.type) ||
    !expiresAt ||
    expiresAt <= Date.now()
  ) {
    throw new Error(
      "O servidor devolveu uma sessão inválida. Tente entrar novamente.",
    );
  }

  localStorage.setItem("token", session.token);
  localStorage.setItem("type", session.type);
  localStorage.setItem("userId", session.userId);
  window.dispatchEvent(new Event(SESSION_CHANGED));
}

export function getSession(): Session | null {
  if (typeof window === "undefined") return null;

  const token = localStorage.getItem("token");
  const userId = localStorage.getItem("userId");
  const type = localStorage.getItem("type");

  if (!token || !userId || (type !== "STUDENT" && type !== "COMPANY")) {
    return null;
  }

  const expiresAt = getTokenExpiresAt(token);
  if (!expiresAt || expiresAt <= Date.now()) return null;

  return { token, userId, type };
}

export function getToken(): string | null {
  return getSession()?.token ?? null;
}

export function logout() {
  if (typeof window === "undefined") return;

  localStorage.removeItem("token");
  localStorage.removeItem("type");
  localStorage.removeItem("userId");
  window.dispatchEvent(new Event(SESSION_CHANGED));
}