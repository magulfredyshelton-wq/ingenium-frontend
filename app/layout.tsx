import type { Metadata, Viewport } from "next";
import "@fontsource-variable/plus-jakarta-sans";
import "@fontsource-variable/bricolage-grotesque"
import "./globals.css";
import AppFrame from "@/lib/ai/nav/AppFrame";
import AiGate from "@/lib/ai/AiGate";

export const metadata: Metadata = {
  title: { default: "Ingenium", template: "%s · Ingenium" },
  description: "Ingenium liga estudantes, empresas e mentores num só lugar.",
  applicationName: "Ingenium",
  // o ícone do separador vem de app/icon.svg (o Next liga-o sozinho)
};

export const viewport: Viewport = {
  themeColor: "#0F1633",
  // Android: o teclado encolhe a página (o cabeçalho do chat não sai do ecrã)
  interactiveWidget: "resizes-content",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt" suppressHydrationWarning>
      <body className="font-sans antialiased">
        <AppFrame>{children}</AppFrame>
        <AiGate />
      </body>
    </html>
  );
}