"use client";

import { use, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Download, Plus, Sparkles, Trash2, Wand2 } from "lucide-react";
import { useRevisionStore } from "@/lib/store";
import { getDueCards } from "@/lib/srs";
import { COLOR_STYLES } from "@/lib/colors";
import { buildSubjectBundle, downloadBundle } from "@/lib/share";
import Button from "@/components/Button";
import NewCardForm from "@/components/NewCardForm";

export default function SubjectPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();

  const subject = useRevisionStore((s) => s.subjects.find((sub) => sub.id === id));
  // On sélectionne les tableaux complets (référence stable) et on filtre
  // ensuite dans le corps du composant : filtrer *dans* le sélecteur Zustand
  // renvoie un nouveau tableau à chaque rendu, ce qui casse la comparaison de
  // référence de useSyncExternalStore et provoque une boucle de rendu infinie.
  const allNotes = useRevisionStore((s) => s.notes);
  const allCards = useRevisionStore((s) => s.cards);
  const notes = allNotes.filter((n) => n.subjectId === id);
  const cards = allCards.filter((c) => c.subjectId === id);
  const deleteSubject = useRevisionStore((s) => s.deleteSubject);
  const deleteNote = useRevisionStore((s) => s.deleteNote);
  const deleteCard = useRevisionStore((s) => s.deleteCard);

  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  if (mounted && !subject) {
    return (
      <div className="rounded-xl border border-dashed border-slate-300 p-8 text-center text-sm text-slate-500 dark:border-slate-700 dark:text-slate-400">
        Cette matière n'existe plus.{" "}
        <Link href="/" className="text-indigo-600 underline">
          Retour au tableau de bord
        </Link>
      </div>
    );
  }
  if (!subject) return null;

  const style = COLOR_STYLES[subject.color];
  const dueCount = mounted ? getDueCards(cards).length : 0;

  function handleDeleteSubject() {
    if (!subject) return;
    if (confirm(`Supprimer la matière "${subject.name}" et tout son contenu ?`)) {
      deleteSubject(subject.id);
      router.push("/");
    }
  }

  function handleExport() {
    if (!subject) return;
    const bundle = buildSubjectBundle(subject, notes, cards);
    downloadBundle(bundle, subject.name.toLowerCase().replace(/[^a-z0-9]+/g, "-"));
  }

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className={`h-3 w-3 rounded-full ${style.dot}`} />
          <h1 className="text-xl font-semibold text-slate-900 dark:text-white">{subject.name}</h1>
        </div>
        <div className="flex gap-2">
          <Link href={`/review?subject=${subject.id}`}>
            <Button disabled={dueCount === 0}>
              <Sparkles className="h-4 w-4" />
              Réviser {dueCount > 0 ? `(${dueCount})` : ""}
            </Button>
          </Link>
          <Button variant="secondary" onClick={handleExport} disabled={notes.length === 0 && cards.length === 0}>
            <Download className="h-4 w-4" />
            Exporter
          </Button>
          <Button variant="danger" onClick={handleDeleteSubject}>
            <Trash2 className="h-4 w-4" />
            Supprimer
          </Button>
        </div>
      </div>

      <section className="flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-slate-900 dark:text-white">Fiches</h2>
          <div className="flex gap-2">
            <Link href={`/subjects/${subject.id}/notes/import-ai`}>
              <Button variant="secondary">
                <Wand2 className="h-4 w-4" />
                Importer avec l&apos;IA
              </Button>
            </Link>
            <Link href={`/subjects/${subject.id}/notes/new`}>
              <Button variant="secondary">
                <Plus className="h-4 w-4" />
                Nouvelle fiche
              </Button>
            </Link>
          </div>
        </div>
        {notes.length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400">Aucune fiche pour l'instant.</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {notes.map((note) => (
              <li
                key={note.id}
                className="flex items-center justify-between rounded-lg border border-slate-200 bg-white px-4 py-3 dark:border-slate-800 dark:bg-slate-900"
              >
                <Link href={`/subjects/${subject.id}/notes/${note.id}`} className="font-medium hover:underline">
                  {note.title}
                </Link>
                <button
                  onClick={() => {
                    if (confirm(`Supprimer la fiche "${note.title}" ?`)) deleteNote(note.id);
                  }}
                  className="text-slate-400 hover:text-red-600"
                  aria-label="Supprimer la fiche"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-semibold text-slate-900 dark:text-white">Flashcards</h2>
        <NewCardForm subjectId={subject.id} />
        {cards.length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400">Aucune flashcard pour l'instant.</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {cards.map((card) => {
              const isDue = mounted && card.dueDate <= new Date().toISOString().slice(0, 10);
              return (
                <li
                  key={card.id}
                  className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white px-4 py-3 dark:border-slate-800 dark:bg-slate-900"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium text-slate-900 dark:text-white">{card.question}</p>
                    <p className="truncate text-sm text-slate-500 dark:text-slate-400">{card.answer}</p>
                  </div>
                  {isDue && (
                    <span className="shrink-0 rounded-full bg-indigo-100 px-2 py-0.5 text-xs font-medium text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
                      à réviser
                    </span>
                  )}
                  <button
                    onClick={() => {
                      if (confirm("Supprimer cette flashcard ?")) deleteCard(card.id);
                    }}
                    className="shrink-0 text-slate-400 hover:text-red-600"
                    aria-label="Supprimer la carte"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
