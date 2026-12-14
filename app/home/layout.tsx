"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { getSession } from "@/lib/authentication/session";

export default function HomeLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!getSession()) router.replace("/login");
    else setReady(true);
  }, [router]);

  if (!ready) return null;

  return <main>{children}</main>;
}