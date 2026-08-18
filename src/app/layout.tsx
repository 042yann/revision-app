import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import Nav from "@/components/Nav";
import AppGate from "@/components/AppGate";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Révision — révise tes cours",
  description: "Fiches, flashcards et répétition espacée pour réviser tes cours.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="fr"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
        <Nav />
        <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col px-4 py-8">
          <AppGate>{children}</AppGate>
        </main>
      </body>
    </html>
  );
}
