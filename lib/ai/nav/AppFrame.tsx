"use client";

import {
  IconBell,
  IconBriefcase,
  IconClipboardList,
  IconHome,
  IconSearch,
  IconUserCircle,
  IconUsersGroup,
} from "@tabler/icons-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import NotificationToast from "@/lib/notifications/NotificationToast";
import { ChatProvider } from "@/lib/chat/chatProvider";
import PublishFab from "@/lib/ui/PublishFab";
import ChatNavMenu from "@/lib/ui/ChatNavMenu";
import Logo from "@/lib/ui/Logo";
import {
  getSession,
  getTokenExpiresAt,
  logout,
  SESSION_CHANGED,
  type Session,
} from "@/lib/authentication/session";
import {
  NotificationsProvider,
  useNotifications,
} from "@/lib/notifications/NotificationsProvider";

const NO_NAV = [
  "/",
  "/login",
  "/register",
  "/register-student",
  "/register-company",
  "/forgot-password",
  "/publish",
];

const PUBLIC_PAGES = [
  "/",
  "/login",
  "/register",
  "/register-student",
  "/register-company",
  "/forgot-password",
];

function hideBar(path: string) {
  return NO_NAV.includes(path) || path.startsWith("/chat/");
}

function isActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}

function Frame({
  children,
  logged,
}: {
  children: React.ReactNode;
  logged: boolean;
}) {
  const pathname = usePathname();
  const { unread, unreadChats } = useNotifications();

  const showBar = logged && !hideBar(pathname);
  const showRail = logged && !NO_NAV.includes(pathname);

  const bottomItem = (
    href: string,
    label: string,
    icon: React.ReactNode,
    badge = 0,
  ) => (
    <Link
      href={href}
      aria-label={label}
      aria-current={isActive(pathname, href) ? "page" : undefined}
      className={`relative flex min-w-0 flex-1 flex-col items-center gap-0.5 text-[10px] font-medium ${
        isActive(pathname, href) ? "text-primary" : "text-navy/50"
      }`}
    >
      <span
        className={`inline-flex ${isActive(pathname, href) ? "-translate-y-0.5" : ""}`}
        style={{ transition: "transform .2s ease" }}
      >
        {icon}
      </span>
      <span className="max-w-full truncate">{label}</span>

      {badge > 0 && (
        <span className="absolute left-1/2 top-0 ml-2 grid min-w-[16px] place-items-center rounded-full bg-red-500 px-1 text-[9px] font-bold leading-4 text-white">
          {badge > 99 ? "99+" : badge}
        </span>
      )}
    </Link>
  );

  const railItem = (
    href: string,
    label: string,
    icon: React.ReactNode,
    badge = 0,
  ) => (
    <Link
      href={href}
      aria-label={label}
      aria-current={isActive(pathname, href) ? "page" : undefined}
      className={`relative flex w-16 flex-col items-center gap-0.5 rounded-xl py-2 text-[10px] font-medium ${
        isActive(pathname, href)
          ? "bg-primary/10 text-primary"
          : "text-navy/60 hover:bg-surface"
      }`}
    >
      {icon}
      {label}

      {badge > 0 && (
        <span className="absolute right-2 top-1 grid min-w-[16px] place-items-center rounded-full bg-red-500 px-1 text-[9px] font-bold leading-4 text-white">
          {badge > 99 ? "99+" : badge}
        </span>
      )}
    </Link>
  );

  const topIcon = (
    href: string,
    label: string,
    icon: React.ReactNode,
    badge = 0,
  ) => (
    <Link
      href={href}
      aria-label={label}
      className={`relative grid size-10 place-items-center rounded-full shadow-sm ring-1 ring-black/5 ${
        isActive(pathname, href)
          ? "bg-primary/10 text-primary"
          : "bg-surface text-navy/70 hover:bg-primary/10"
      }`}
    >
      {icon}
      {badge > 0 && (
        <span className="absolute -right-0.5 -top-0.5 grid min-w-[16px] place-items-center rounded-full bg-red-500 px-1 text-[9px] font-bold leading-4 text-white">
          {badge > 99 ? "99+" : badge}
        </span>
      )}
    </Link>
  );

  return (
    <>
      <div className={showRail ? "md:pl-20" : ""}>{children}</div>

      {logged && <NotificationToast />}

      {showBar && (
        <div className="fixed right-4 top-4 z-30 flex items-center gap-2 md:hidden">
          {topIcon("/search", "Pesquisar", <IconSearch size={21} />)}
          {topIcon("/notifications", "Avisos", <IconBell size={22} />, unread)}
          {topIcon("/profile", "Perfil", <IconUserCircle size={26} />)}
        </div>
      )}

      {showRail && (
        <aside className="fixed inset-y-0 left-0 z-30 hidden w-20 flex-col items-center gap-1 border-r bg-white py-4 md:flex">
          <Link href="/home" aria-label="Ingenium — início" className="mb-3">
            <Logo className="size-11" />
          </Link>

          <PublishFab variant="rail" />

          {railItem("/home", "Início", <IconHome size={22} />)}
          {railItem("/jobs", "Vagas", <IconBriefcase size={22} />)}
          {railItem(
            "/communities",
            "Comunidades",
            <IconUsersGroup size={22} />,
          )}
          {railItem("/search", "Pesquisar", <IconSearch size={22} />)}
          {railItem(
            "/applications",
            "Candidaturas",
            <IconClipboardList size={22} />,
          )}
          {railItem(
            "/notifications",
            "Avisos",
            <IconBell size={22} />,
            unread,
          )}
          <ChatNavMenu variant="rail" badge={unreadChats.length} />
          {railItem("/profile", "Perfil", <IconUserCircle size={22} />)}
        </aside>
      )}

      {showBar && (
        <nav className="fixed inset-x-0 bottom-0 z-30 flex h-16 items-center border-t bg-white md:hidden">
          {/* 2 itens | publicar | 2 itens -> o botão de publicar fica ao centro */}
          {bottomItem("/home", "Início", <IconHome size={22} />)}
          {bottomItem("/jobs", "Vagas", <IconBriefcase size={22} />)}
          <PublishFab variant="bar" />
          {bottomItem(
            "/communities",
            "Comunidades",
            <IconUsersGroup size={22} />,
          )}
          <ChatNavMenu variant="bar" badge={unreadChats.length} />
        </nav>
      )}
    </>
  );
}

export default function AppFrame({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [session, setSession] = useState<Session | null>(null);

  useEffect(() => {
    const syncSession = () => {
      const current = getSession();
      setSession(current);

      if (!current && !PUBLIC_PAGES.includes(pathname)) {
        router.replace("/login");
      }
    };

    syncSession();
    window.addEventListener(SESSION_CHANGED, syncSession);
    window.addEventListener("storage", syncSession);

    return () => {
      window.removeEventListener(SESSION_CHANGED, syncSession);
      window.removeEventListener("storage", syncSession);
    };
  }, [pathname, router]);

  useEffect(() => {
    if (!session) return;

    const expiresAt = getTokenExpiresAt(session.token);
    if (!expiresAt) return;

    const timer = setTimeout(
      () => {
        if (!getSession()) logout();
      },
      Math.min(Math.max(expiresAt - Date.now(), 0) + 50, 2_147_483_647),
    );

    return () => clearTimeout(timer);
  }, [session]);

  return (
    <NotificationsProvider enabled={!!session}>
      {/* chat + chamadas ligados em toda a app (fica inactivo sem sessão) */}
      <ChatProvider>
        <Frame logged={!!session}>{children}</Frame>
      </ChatProvider>
    </NotificationsProvider>
  );
}