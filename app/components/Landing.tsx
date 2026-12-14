"use client";

import Logo from "@/lib/ui/Logo";
import {
  IconArrowRight,
  IconBell,
  IconBrandInstagram,
  IconBrandWhatsapp,
  IconBriefcase,
  IconCompass,
  IconMail,
  IconMessageCircle,
  IconSchool,
  IconUserCircle,
  IconUsers,
  IconUsersGroup,
} from "@tabler/icons-react";
import { motion } from "framer-motion";
import Link from "next/link";

type LandingProps = {
  onStart: () => void;
};

const highlights = [
  {
    icon: IconUsers,
    title: "Conecte-se",
    text: "Encontre colegas, mentores e profissionais da sua área.",
  },
  {
    icon: IconBriefcase,
    title: "Oportunidades",
    text: "Estágios, empregos e projetos feitos para o seu curso.",
  },
  {
    icon: IconSchool,
    title: "Aprenda",
    text: "Cursos e competências para crescer na sua área.",
  },
];

const features = [
  {
    icon: IconUserCircle,
    title: "Perfil profissional",
    text: "Mostre as suas competências, experiências e o curso que frequenta num perfil pensado para ser descoberto por empresas.",
  },
  {
    icon: IconBriefcase,
    title: "Estágios e empregos",
    text: "Receba oportunidades filtradas pela sua área de formação, sem perder tempo a procurar em dezenas de sítios.",
  },
  {
    icon: IconMessageCircle,
    title: "Mensagens em tempo real",
    text: "Converse diretamente com empresas, mentores e colegas. Cada conversa fica guardada e organizada.",
  },
  {
    icon: IconCompass,
    title: "Descubra competências",
    text: "Explore cursos e competências em alta na sua área e saiba o que aprender a seguir.",
  },
  {
    icon: IconBell,
    title: "Notificações",
    text: "Seja avisado quando surgir uma nova oportunidade, mensagem ou pedido de ligação.",
  },
  {
    icon: IconUsersGroup,
    title: "Comunidades",
    text: "Entre em grupos da sua área, partilhe conhecimento e aprenda com quem já está no mercado.",
  },
];

const socials = [
  { icon: IconBrandWhatsapp, label: "WhatsApp", href: "https://wa.me/258868021801" },
  { icon: IconMail, label: "Email", href: "mailto:suporte@ingenium.co.mz" },
  { icon: IconBrandInstagram, label: "Instagram", href: "#" },
];

const fadeUp = {
  initial: { opacity: 0, y: 40 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true },
};

export function Landing({ onStart }: LandingProps) {
  return (
    <>
      <main className="bg-white">
        {/* 1. Hero */}
        <section className="flex min-h-screen flex-col items-center justify-center bg-surface">
          <div className="h-[90%] w-[90%] rounded-2xl bg-white px-7 py-20 shadow-2xl">
            <Logo className="mx-auto mb-8 size-20 md:size-28" />
            <h1 className="text-center text-4xl font-bold text-navy md:text-7xl">
              A <span className="text-primary">rede profissional</span>
              <br /> para estudantes vocacionais
            </h1>

            <p className="mx-auto mt-7 mb-10 max-w-2xl text-center text-gray-500 md:text-lg">
              O Ingenium liga estudantes, empresas e mentores num só lugar.
              <br />
              Mostre o que sabe fazer, encontre estágios e empregos, e aprenda
              com quem já está no mercado.
            </p>

            <div className="flex justify-center gap-3">
              <button
                type="button"
                onClick={onStart}
                className="flex items-center gap-2 rounded-xl border-t border-white/30 bg-linear-to-b from-primary to-[#2B3FBF] px-6 py-3 text-sm font-medium text-white shadow-md shadow-primary/30 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg active:translate-y-0 md:text-base lg:text-lg"
              >
                Começar
                <IconArrowRight size={20} />
              </button>

              <Link
                href="/login"
                className="rounded-xl border border-gray-200 bg-white px-6 py-3 text-sm font-medium text-navy shadow-sm transition-colors hover:bg-surface md:text-base lg:text-lg"
              >
                Já tenho conta
              </Link>
            </div>

            <div className="mx-auto mt-16 grid max-w-5xl grid-cols-1 gap-10 md:grid-cols-3">
              {highlights.map((h) => (
                <motion.div
                  key={h.title}
                  {...fadeUp}
                  transition={{ duration: 0.6 }}
                  className="flex flex-col items-center rounded-lg bg-white px-4 py-12 text-center shadow-xl"
                >
                  <h.icon size={32} className="text-primary" />
                  <h3 className="mt-3 mb-2 text-xl font-bold text-navy">{h.title}</h3>
                  <p className="text-gray-400">{h.text}</p>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        {/* 2. Funcionalidades */}
        <section id="funcionalidades" className="bg-surface py-40 md:py-72">
          <motion.h2
            {...fadeUp}
            transition={{ duration: 0.8 }}
            className="px-4 pb-10 text-center text-4xl font-bold text-navy md:text-6xl"
          >
            Tudo o que precisa numa{" "}
            <span className="text-primary">só plataforma</span>
          </motion.h2>

          <div className="mx-auto grid max-w-7xl grid-cols-1 gap-5 px-4 md:grid-cols-3">
            {features.map((f, i) => (
              <motion.article
                key={f.title}
                {...fadeUp}
                transition={{ duration: 0.4, delay: i * 0.1 }}
                className="rounded-2xl border border-gray-100 bg-white px-6 py-10 text-left shadow-sm transition-[transform,box-shadow] duration-300 hover:-translate-y-1 hover:shadow-md md:py-16"
              >
                <f.icon size={32} className="text-primary" />
                <h3 className="mt-3 mb-2 text-xl font-semibold text-navy">{f.title}</h3>
                <p className="text-gray-400">{f.text}</p>
              </motion.article>
            ))}
          </div>
        </section>
      </main>

      {/* 3. Footer */}
      <footer className="bg-navy px-6 pt-16 text-gray-300 md:px-16">
        <div className="mx-auto grid max-w-6xl grid-cols-1 gap-10 md:grid-cols-4">
          <div>
            <p className="text-4xl font-bold text-white">
              <span className="text-primary-light">In</span>genium
            </p>
            <p className="mt-3 text-sm md:text-base">
              A rede profissional para estudantes vocacionais.
            </p>
          </div>

          <div>
            <h4 className="mb-4 font-semibold text-white">Plataforma</h4>
            <ul className="space-y-2 text-sm">
              <li>
                <a href="#funcionalidades" className="hover:text-primary-light">
                  Funcionalidades
                </a>
              </li>
              <li>
                <Link href="/login" className="hover:text-primary-light">
                  Entrar
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="mb-4 font-semibold text-white">Legal</h4>
            <ul className="space-y-2 text-sm">
              <li>
                <Link href="/termos" className="hover:text-primary-light">
                  Termos de uso
                </Link>
              </li>
              <li>
                <Link href="/privacidade" className="hover:text-primary-light">
                  Política de privacidade
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="mb-4 font-semibold text-white">Contactos</h4>
            <ul className="flex items-center gap-4">
              {socials.map((s) => (
                <li key={s.label}>
                  <a
                    href={s.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={s.label}
                    className="grid h-10 w-10 place-items-center rounded-full border border-white/30 transition-colors duration-300 hover:border-primary hover:bg-primary"
                  >
                    <s.icon size={20} />
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="mx-auto mt-12 flex max-w-6xl flex-col justify-between gap-2 border-t border-white/10 py-6 text-sm text-gray-400 md:flex-row">
          <p>© 2026 Ingenium. Todos os direitos reservados.</p>
          <p>Maputo, Moçambique</p>
        </div>
      </footer>
    </>
  );
}