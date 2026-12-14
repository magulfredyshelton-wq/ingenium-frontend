"use client";

import { IconUsers, IconX } from "@tabler/icons-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  STATUS,
  getMyApplications,
  getMyJobs,
  withdrawApplication,
  type MyApplication,
  type MyJob,
} from "@/lib/applications/api";
import { getSession } from "@/lib/authentication/session";
import NotificationBell from "@/lib/notifications/NotificationBell";
import { timeAgo } from "@/lib/time";

const WORK_TYPE = {
  INTERNSHIP: "Estágio",
  JOB: "Emprego",
  BOTH: "Estágio ou emprego",
} as const;

export default function ApplicationsPage() {
  const router = useRouter();

  const [role, setRole] = useState<"STUDENT" | "COMPANY" | null>(null);
  const [apps, setApps] = useState<MyApplication[]>([]);
  const [jobs, setJobs] = useState<MyJob[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!getSession()) {
      router.replace("/login");
      return;
    }

    const r = localStorage.getItem("type") === "COMPANY" ? "COMPANY" : "STUDENT";
    setRole(r);

    (r === "COMPANY"
      ? getMyJobs().then(setJobs)
      : getMyApplications().then(setApps)
    )
      .catch(() => setError("Não foi possível carregar."))
      .finally(() => setLoading(false));
  }, [router]);

  async function withdraw(a: MyApplication) {
    if (!window.confirm("Retirar esta candidatura?")) return;
    try {
      await withdrawApplication(a.postId);
      setApps((prev) => prev.filter((x) => x.id !== a.id));
    } catch {
      window.alert("Não foi possível retirar. Tenta de novo.");
    }
  }

  return (
    <div className="mx-auto max-w-2xl space-y-3 p-4 pb-24 md:pb-4">
      <div className="flex items-center gap-2">
        <h1 className="flex-1 text-base font-semibold text-navy">
          {role === "COMPANY" ? "As minhas vagas" : "As minhas candidaturas"}
        </h1>
        <NotificationBell />
      </div>

      {loading && <p className="text-sm text-navy/60">A carregar...</p>}
      {error && <p className="text-sm text-red-600">{error}</p>}

      {/* estudante */}
      {role === "STUDENT" && !loading && apps.length === 0 && !error && (
        <p className="py-8 text-center text-sm text-navy/60">
          Ainda não te candidataste a nenhuma vaga.
        </p>
      )}

      {role === "STUDENT" &&
        apps.map((a) => (
          <article key={a.id} className="rounded-2xl border bg-white p-4 shadow-sm">
            <div className="flex items-start gap-3">
              <div className="min-w-0 flex-1">
                <Link
                  href={`/post/${a.postId}`}
                  className="block truncate font-semibold text-navy hover:underline"
                >
                  {a.jobTitle}
                </Link>
                <p className="truncate text-sm text-navy/60">
                  <Link href={`/profile/${a.companyId}`} className="hover:underline">
                    {a.companyName}
                  </Link>{" "}
                  · {WORK_TYPE[a.workType]}
                </p>
                <p className="mt-1 text-xs text-navy/50">
                  Enviada há {timeAgo(a.createdAt)}
                  {a.jobOpen ? "" : " · vaga encerrada"}
                </p>
              </div>

              <span
                className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-medium ${STATUS[a.status].className}`}
              >
                {STATUS[a.status].label}
              </span>

              <button
                onClick={() => withdraw(a)}
                aria-label="Retirar candidatura"
                title="Retirar candidatura"
                className="grid size-8 shrink-0 place-items-center rounded-full text-navy/40 hover:bg-surface hover:text-red-500"
              >
                <IconX size={18} />
              </button>
            </div>
          </article>
        ))}

      {/* empresa */}
      {role === "COMPANY" && !loading && jobs.length === 0 && !error && (
        <p className="py-8 text-center text-sm text-navy/60">
          Ainda não publicaste nenhuma vaga.
        </p>
      )}

      {role === "COMPANY" &&
        jobs.map((j) => (
          <Link
            key={j.postId}
            href={`/applications/job/${j.postId}`}
            className="flex items-center gap-3 rounded-2xl border bg-white p-4 shadow-sm"
          >
            <div className="min-w-0 flex-1">
              <p className="truncate font-semibold text-navy">{j.title}</p>
              <p className="text-xs text-navy/60">
                {WORK_TYPE[j.workType]} ·{" "}
                {j.open ? `candidaturas até ${j.applicationEnd}` : "encerrada"}
              </p>
            </div>

            {j.newCount > 0 && (
              <span className="rounded-full bg-red-500 px-2 py-0.5 text-[11px] font-bold text-white">
                {j.newCount} nova{j.newCount > 1 ? "s" : ""}
              </span>
            )}

            <span className="flex items-center gap-1.5 text-primary">
              <IconUsers size={20} />
              {j.applicationsCount}
            </span>
          </Link>
        ))}
    </div>
  );
}