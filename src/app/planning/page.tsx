"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Trash2 } from "lucide-react";
import { useRevisionStore } from "@/lib/store";
import { daysUntil, getFocusSuggestions } from "@/lib/planning";
import { COLOR_STYLES } from "@/lib/colors";
import Button from "@/components/Button";
import NewExamForm from "@/components/NewExamForm";

export default function PlanningPage() {
  const subjects = useRevisionStore((s) => s.subjects);
  const cards = useRevisionStore((s) => s.cards);
  const exams = useRevisionStore((s) => s.exams);
  const deleteExam = useRevisionStore((s) => s.deleteExam);

  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const suggestions = mounted ? getFocusSuggestions(subjects, cards, exams).slice(0, 3) : [];
  const upcomingExams = mounted
    ? exams.filter((e) => daysUntil(e.date) >= 0).sort((a, b) => a.date.localeCompare(b.date))
    : [];

  return (
    <div className="flex flex-col gap-8">
      <section className="flex flex-col gap-3">
        <h1 className="text-xl font-semibold text-slate-900 dark:text-white">Plan du jour</h1>
        {suggestions.length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Rien d'urgent aujourd'hui. Ajoute un examen ou des flashcards pour obtenir des suggestions.
          </p>
        ) : (
          <ul className="flex flex-col gap-2">
            {suggestions.map(({ subject, reason }) => {
              const style = COLOR_STYLES[subject.color];
              return (
                <li
                  key={subject.id}
                  className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border p-4 ${style.bg} ${style.border}`}
                >
                  <div>
                    <p className={`font-semibold ${style.text}`}>{subject.name}</p>
                    <p className="text-sm text-slate-600 dark:text-slate-400">{reason}</p>
                  </div>
                  <Link href={`/subjects/${subject.id}`}>
                    <Button variant="secondary">Ouvrir</Button>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-semibold text-slate-900 dark:text-white">Examens à venir</h2>

        {subjects.length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400">Crée d'abord une matière pour ajouter un examen.</p>
        ) : (
          <NewExamForm />
        )}

        {upcomingExams.length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400">Aucun examen programmé.</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {upcomingExams.map((exam) => {
              const subject = subjects.find((s) => s.id === exam.subjectId);
              const style = subject ? COLOR_STYLES[subject.color] : undefined;
              const days = daysUntil(exam.date);
              const label = days === 0 ? "Aujourd'hui" : days === 1 ? "Demain" : `Dans ${days}j`;

              return (
                <li
                  key={exam.id}
                  className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white px-4 py-3 dark:border-slate-800 dark:bg-slate-900"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    {style && <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${style.dot}`} />}
                    <div className="min-w-0">
                      <p className="truncate font-medium text-slate-900 dark:text-white">
                        {exam.title}
                        {subject ? ` — ${subject.name}` : ""}
                      </p>
                      <p className="text-sm text-slate-500 dark:text-slate-400">
                        {new Date(`${exam.date}T00:00:00`).toLocaleDateString("fr-FR", {
                          weekday: "long",
                          day: "numeric",
                          month: "long",
                        })}
                      </p>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-3">
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                        days <= 3
                          ? "bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300"
                          : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                      }`}
                    >
                      {label}
                    </span>
                    <button
                      onClick={() => {
                        if (confirm(`Supprimer l'examen "${exam.title}" ?`)) deleteExam(exam.id);
                      }}
                      className="text-slate-400 hover:text-red-600"
                      aria-label="Supprimer l'examen"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
