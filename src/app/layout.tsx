// src/app/layout.tsx
import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { Toaster } from "react-hot-toast";
import { Providers } from "./providers"; // ✅ Клиентский провайдер
import ThemeInit from "./ThemeInit";
import ThemeToggle from "@/components/ThemeToggle";
const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Мини-СРМ | Канбан",
  description:
    "Система управления проектами с канбан-доской, материалами и пользователями",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ru" suppressHydrationWarning>
      <body className={inter.className}>
        <ThemeInit />
        <ThemeToggle />
        {/* ✅ Провайдер прав - автоматически получает userId из localStorage */}
        <Providers>{children}</Providers>
        <Toaster position="bottom-right" />
      </body>
    </html>
  );
}
