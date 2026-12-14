"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect } from "react";

/**
 * /register só decide para onde ir:
 *   ?role=COMPANY  -> /register-company
 *   qualquer outro -> /register-student
 * Os restantes parâmetros (ex.: courseId) são mantidos.
 */
function RegisterRedirect() {
  const router = useRouter();
  const params = useSearchParams();

  useEffect(() => {
    const target =
      params.get("role") === "COMPANY"
        ? "/register-company"
        : "/register-student";
    const query = params.toString();
    router.replace(query ? `${target}?${query}` : target);
  }, [params, router]);

  return null;
}

export default function Register() {
  return (
    <Suspense fallback={null}>
      <RegisterRedirect />
    </Suspense>
  );
}