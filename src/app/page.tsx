"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Plus, Sparkles, BookOpen, Layers, Upload } from "lucide-react";
import { useRevisionStore } from "@/lib/store";
import { getDueCards } from "@/lib/srs";
import { COLOR_STYLES } from "@/lib/colors";
import Button from "@/components/Button";
import NewSubjectForm from "@/components/NewSubjectForm";

export default function DashboardPage() {
  const subjects = useRevisionStore((s) => s.subjects);
  const notes = useRevisionStore((s) => s.notes);
  const cards = useRevisionStore((s) => s.cards);
  const [showForm, setShowForm] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

  const totalDue = mounted ? getDueCards(cards).length : 0;

  return (
    <div className="flex flex-col gap-8">
      <section className="flex flex-col justify-between gap-4 rounded-2xl border border-indigo-100 bg-gradient-to-br from-indigo-50 to-white p-6 dark:border-indigo-950 dark:from-indigo-950/40 dark:to-slate-900 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-xl font-semibold text-slate-900 dark:text-white">
            {totalDue > 0
              ? `${totalDue} carte${totalDue > 1 ? "s" : ""} à réviser aujourd'hui`
              : "Tu es à jour sur tes révisions 🎉"}
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            {totalDue > 0
              ? "La répétition espacée fonctionne mieux si tu révises un peu chaque jour."
              : "Ajoute des fiches et des flashcards pour préparer les prochaines révisions."}
          </p>
        </div>
        <Link href="/review">
          <Button disabled={totalDue === 0} className="whitespace-nowrap">
            <Sparkles className="h-4 w-4" />
            Réviser maintenant
          </Button>
        </Link>
      </section>

      <section className="flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-slate-900 dark:text-white">Mes matières</h2>
          <div className="flex gap-2">
            <Link href="/import">
              <Button variant="secondary">
                <Upload className="h-4 w-4" />
                Importer
              </Button>
            </Link>
            {!showForm && (
              <Button variant="secondary" onClick={() => setShowForm(true)}>
                <Plus className="h-4 w-4" />
                Nouvelle matière
              </Button>
            )}
          </div>
        </div>

        {showForm && <NewSubjectForm onDone={() => setShowForm(false)} />}

        {subjects.length === 0 && !showForm && (
          <div className="rounded-xl border border-dashed border-slate-300 p-8 text-center text-sm text-slate-500 dark:border-slate-700 dark:text-slate-400">
            Aucune matière pour l'instant. Crée ta première matière pour commencer à ajouter des fiches et des
            flashcards.
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {subjects.map((subject) => {
            const style = COLOR_STYLES[subject.color];
            const noteCount = notes.filter((n) => n.subjectId === subject.id).length;
            const cardCount = cards.filter((c) => c.subjectId === subject.id).length;
            const dueCount = mounted ? getDueCards(cards, subject.id).length : 0;

            return (
              <Link
                key={subject.id}
                href={`/subjects/${subject.id}`}
                className={`flex flex-col gap-3 rounded-xl border p-4 transition-shadow hover:shadow-md ${style.bg} ${style.border}`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className={`h-2.5 w-2.5 rounded-full ${style.dot}`} />
                    <h3 className={`font-semibold ${style.text}`}>{subject.name}</h3>
                  </div>
                  {dueCount > 0 && (
                    <span className="rounded-full bg-indigo-600 px-2 py-0.5 text-xs font-semibold text-white">
                      {dueCount} à réviser
                    </span>
                  )}
                </div>
                <div className="flex gap-4 text-xs text-slate-600 dark:text-slate-400">
                  <span className="flex items-center gap-1">
                    <BookOpen className="h-3.5 w-3.5" />
                    {noteCount} fiche{noteCount > 1 ? "s" : ""}
                  </span>
                  <span className="flex items-center gap-1">
                    <Layers className="h-3.5 w-3.5" />
                    {cardCount} carte{cardCount > 1 ? "s" : ""}
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      </section>
    </div>
  );
}
