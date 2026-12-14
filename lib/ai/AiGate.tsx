"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { getSession } from "@/lib/authentication/session";
import AiBubble from "./AiBubble";

// páginas onde a bolha nunca aparece
const HIDDEN = [
  "/",
  "/login",
  "/register",
  "/register-student",
  "/register-company",
  "/forgot-password",
  "/publish",
];

export default function AiGate() {
  const pathname = usePathname();
  const [logged, setLogged] = useState(false);

  // volta a ver a sessão a cada mudança de página (login e logout)
  useEffect(() => {
    setLogged(!!getSession());
  }, [pathname]);

  const hidden = HIDDEN.includes(pathname) || pathname.startsWith("/chat/");

  if (!logged || hidden) return null;
  return <AiBubble />;
}