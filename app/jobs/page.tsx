"use client";
import JobActions from "@/lib/applications/JobActions";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { getSession } from "@/lib/authentication/session";
import { getJobs, type Job } from "@/lib/jobs/api";
import NotificationBell from "@/lib/notifications/NotificationBell";

const WORK_TYPE: Record<Job["workType"], string> = {
  INTERNSHIP: "Estágio",
  JOB: "Emprego",
  BOTH: "Estágio ou emprego",
};

export default function JobsPage() {
  const router = useRouter();

  const [jobs, setJobs] = useState<Job[]>([]);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [onlyFit, setOnlyFit] = useState(true);
  const [isStudent, setIsStudent] = useState(false);

  async function load(search = query, strict = onlyFit) {
    setLoading(true);
    setError("");

    try {
      setJobs(await getJobs(search, strict ? 40 : 0));
    } catch {
      setError("Não foi possível carregar as vagas.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (!getSession()) {
      router.replace("/login");
      return;
    }

    setIsStudent(localStorage.getItem("type") === "STUDENT");
    load("");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [router]);

  return (
    <main className="mx-auto max-w-2xl space-y-4 p-4 pb-24 md:pb-4">
      <div className="flex items-center gap-2">
        <h1 className="flex-1 text-lg font-semibold text-navy">Vagas</h1>

        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") load();
          }}
          placeholder="Pesquisar"
          className="h-10 w-36 rounded-full bg-surface px-4 text-sm text-navy outline-none"
        />

        <NotificationBell />
      </div>

      {isStudent && (
        <label className="flex cursor-pointer items-center justify-between gap-3 rounded-2xl bg-surface px-4 py-3 text-sm text-navy">
          <span>
            <b className="block font-medium">Só vagas compatíveis comigo</b>
            <span className="text-xs text-navy/60">
              Compatibilidade de 40% ou mais com as tags do teu perfil e curso
            </span>
          </span>
          <span className="relative inline-flex">
            <input
              type="checkbox"
              checked={onlyFit}
              onChange={(e) => {
                setOnlyFit(e.target.checked);
                load(query, e.target.checked);
              }}
              className="peer sr-only"
            />
            <span className="h-6 w-11 rounded-full bg-navy/20 transition-colors peer-checked:bg-primary" />
            <span className="absolute left-0.5 top-0.5 size-5 rounded-full bg-white shadow transition-transform duration-200 peer-checked:translate-x-5" />
          </span>
        </label>
      )}

      {loading && (
        <div className="space-y-3">
          <div className="skeleton h-40" />
          <div className="skeleton h-40" />
        </div>
      )}

      {error && <p className="text-sm text-red-600">{error}</p>}

      {!loading && !error && jobs.length === 0 && (
        <p className="fade-in text-sm text-navy/60">
          {isStudent && onlyFit
            ? "Nenhuma vaga compatível com o teu perfil agora. Acrescenta tags ao perfil ou desliga o filtro."
            : "Nenhuma vaga encontrada."}
        </p>
      )}

      <div className={`stagger space-y-3 ${loading ? "hidden" : ""}`}>
        {jobs.map((job) => (
          <article
            key={job.postId}
            className="rounded-2xl border bg-white p-4 shadow-sm hover:shadow-md"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h2 className="font-semibold text-navy">{job.title}</h2>

                <p className="text-sm text-navy/60">
                  <Link
                    href={`/profile/${job.companyId}`}
                    className="hover:underline"
                  >
                    {job.companyName}
                  </Link>{" "}
                  · {WORK_TYPE[job.workType]}
                </p>
              </div>

              <span className="flex shrink-0 flex-col items-end gap-1">
                <span className="rounded-full bg-primary/10 px-2 py-1 text-xs font-medium text-primary">
                  {job.daysLeft === 0 ? "Termina hoje" : `${job.daysLeft} dias`}
                </span>
                {job.fit != null && (
                  <span
                    title="Compatibilidade com o teu perfil"
                    className={`rounded-full px-2 py-1 text-xs font-semibold ${
                      job.fit >= 70
                        ? "bg-green-100 text-green-700"
                        : job.fit >= 40
                          ? "bg-amber-100 text-amber-800"
                          : "bg-red-50 text-red-600"
                    }`}
                  >
                    {job.fit}% compatível
                  </span>
                )}
              </span>
            </div>

            <p className="mt-3 whitespace-pre-wrap text-sm text-navy/80">
              {job.description}
            </p>

            {job.tags.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-2">
                {job.tags.map((tag) => (
                  <span key={tag} className="text-xs text-primary">
                    #{tag}
                  </span>
                ))}
              </div>
            )}

            <div className="mt-3 flex items-center">
              <JobActions
                postId={job.postId}
                companyId={job.companyId}
                appliedByMe={job.appliedByMe}
                applicationsCount={0}
                showShare
                title={job.title}
              />
            </div>
          </article>
        ))}
      </div>
    </main>
  );
}