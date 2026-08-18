"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BarChart3, CalendarClock, GraduationCap, LayoutDashboard, Sparkles, Timer } from "lucide-react";
import { useEffect, useState } from "react";
import { useRevisionStore } from "@/lib/store";
import { getDueCards } from "@/lib/srs";
import UserMenu from "./UserMenu";

const LINKS = [
  { href: "/", label: "Tableau de bord", icon: LayoutDashboard },
  { href: "/planning", label: "Planning", icon: CalendarClock },
  { href: "/pomodoro", label: "Pomodoro", icon: Timer },
  { href: "/stats", label: "Stats", icon: BarChart3 },
] as const;

export default function Nav() {
  const pathname = usePathname();
  const cards = useRevisionStore((s) => s.cards);
  const [mounted, setMounted] = useState(false);

  // Évite un flash d'hydratation : on n'affiche le compteur qu'une fois
  // le store réhydraté depuis Supabase côté client (voir AppGate).
  useEffect(() => setMounted(true), []);
  const dueCount = mounted ? getDueCards(cards).length : 0;

  return (
    <header className="sticky top-0 z-10 border-b border-slate-200 bg-white/80 backdrop-blur dark:border-slate-800 dark:bg-slate-950/80">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-2 px-4 py-3">
        <Link href="/" className="flex items-center gap-2 font-semibold text-slate-900 dark:text-white">
          <GraduationCap className="h-6 w-6 text-indigo-600" />
          Révision
        </Link>
        <nav className="flex flex-wrap items-center gap-1">
          {LINKS.map(({ href, label, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              className={`flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                pathname === href
                  ? "bg-indigo-50 text-indigo-700 dark:bg-indigo-950/50 dark:text-indigo-300"
                  : "text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
              }`}
            >
              <Icon className="h-4 w-4" />
              {label}
            </Link>
          ))}
          <Link
            href="/review"
            className={`flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
              pathname === "/review"
                ? "bg-indigo-50 text-indigo-700 dark:bg-indigo-950/50 dark:text-indigo-300"
                : "text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
            }`}
          >
            <Sparkles className="h-4 w-4" />
            Réviser
            {dueCount > 0 && (
              <span className="ml-1 rounded-full bg-indigo-600 px-1.5 py-0.5 text-xs font-semibold text-white">
                {dueCount}
              </span>
            )}
          </Link>
          <UserMenu />
        </nav>
      </div>
    </header>
  );
}
