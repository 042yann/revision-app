import { SubjectColor } from "./types";

interface ColorStyle {
  label: string;
  dot: string; // pastille pleine
  bg: string; // fond de carte
  border: string;
  text: string;
  ring: string;
  /** Remplissage des barres de graphique : nuance -500 en clair, -600 en sombre (validé accessibilité). */
  bar: string;
}

// Classes Tailwind écrites en toutes lettres (le JIT ne détecte pas les
// classes construites dynamiquement du style `bg-${color}-500`).
export const COLOR_STYLES: Record<SubjectColor, ColorStyle> = {
  rose: {
    label: "Rose",
    dot: "bg-rose-500",
    bg: "bg-rose-50 dark:bg-rose-950/30",
    border: "border-rose-200 dark:border-rose-900",
    text: "text-rose-700 dark:text-rose-300",
    ring: "focus:ring-rose-400",
    bar: "bg-rose-500 dark:bg-rose-600",
  },
  amber: {
    label: "Ambre",
    dot: "bg-amber-500",
    bg: "bg-amber-50 dark:bg-amber-950/30",
    border: "border-amber-200 dark:border-amber-900",
    text: "text-amber-700 dark:text-amber-300",
    ring: "focus:ring-amber-400",
    bar: "bg-amber-500 dark:bg-amber-600",
  },
  emerald: {
    label: "Émeraude",
    dot: "bg-emerald-500",
    bg: "bg-emerald-50 dark:bg-emerald-950/30",
    border: "border-emerald-200 dark:border-emerald-900",
    text: "text-emerald-700 dark:text-emerald-300",
    ring: "focus:ring-emerald-400",
    bar: "bg-emerald-500 dark:bg-emerald-600",
  },
  sky: {
    label: "Ciel",
    dot: "bg-sky-500",
    bg: "bg-sky-50 dark:bg-sky-950/30",
    border: "border-sky-200 dark:border-sky-900",
    text: "text-sky-700 dark:text-sky-300",
    ring: "focus:ring-sky-400",
    bar: "bg-sky-500 dark:bg-sky-600",
  },
  violet: {
    label: "Violet",
    dot: "bg-violet-500",
    bg: "bg-violet-50 dark:bg-violet-950/30",
    border: "border-violet-200 dark:border-violet-900",
    text: "text-violet-700 dark:text-violet-300",
    ring: "focus:ring-violet-400",
    bar: "bg-violet-500 dark:bg-violet-600",
  },
  orange: {
    label: "Orange",
    dot: "bg-orange-500",
    bg: "bg-orange-50 dark:bg-orange-950/30",
    border: "border-orange-200 dark:border-orange-900",
    text: "text-orange-700 dark:text-orange-300",
    ring: "focus:ring-orange-400",
    bar: "bg-orange-500 dark:bg-orange-600",
  },
};

export const SUBJECT_COLORS = Object.keys(COLOR_STYLES) as SubjectColor[];
