"use client";

import { use, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Bot, Eye, HelpCircle, Layers, Merge, Pencil, Sparkles, Trash2 } from "lucide-react";
import { useRevisionStore } from "@/lib/store";
import ClozeText from "@/components/ClozeText";
import Button from "@/components/Button";
import SummaryBox from "@/components/SummaryBox";
import QuizPanel from "@/components/QuizPanel";
import ChatPanel from "@/components/ChatPanel";
import FlashcardGenPanel from "@/components/FlashcardGenPanel";
import CompleteNotePanel from "@/components/CompleteNotePanel";
import ShareNoteButton from "@/components/ShareNoteButton";
import { inputClass } from "@/lib/ui";

type Mode = "preview" | "edit" | "review" | "quiz" | "flashcards" | "complete" | "assistant";

export default function NotePage({
  params,
}: {
  params: Promise<{ id: string; noteId: string }>;
}) {
  const { id, noteId } = use(params);
  const router = useRouter();

  const note = useRevisionStore((s) => s.notes.find((n) => n.id === noteId));
  const subject = useRevisionStore((s) => s.subjects.find((sub) => sub.id === id));
  // Tableau complet (référence stable) filtré dans le corps du composant —
  // voir le commentaire équivalent dans subjects/[id]/page.tsx.
  const allCards = useRevisionStore((s) => s.cards);
  const noteCards = allCards.filter((c) => c.noteId === noteId);
  const updateNote = useRevisionStore((s) => s.updateNote);
  const deleteNote = useRevisionStore((s) => s.deleteNote);

  const [mode, setMode] = useState<Mode>("preview");
  const [title, setTitle] = useState(note?.title ?? "");
  const [content, setContent] = useState(note?.content ?? "");
  const [revealAll, setRevealAll] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);
  useEffect(() => {
    if (note) {
      setTitle(note.title);
      setContent(note.content);
    }
  }, [note?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  if (mounted && !note) {
    return (
      <div className="rounded-xl border border-dashed border-slate-300 p-8 text-center text-sm text-slate-500 dark:border-slate-700 dark:text-slate-400">
        Cette fiche n'existe plus.{" "}
        <Link href={`/subjects/${id}`} className="text-indigo-600 underline">
          Retour à la matière
        </Link>
      </div>
    );
  }
  if (!note) return null;

  function handleSave() {
    updateNote(noteId, { title: title.trim() || "Sans titre", content });
    setMode("preview");
  }

  function handleDelete() {
    if (confirm(`Supprimer la fiche "${note!.title}" ?`)) {
      deleteNote(noteId);
      router.push(`/subjects/${id}`);
    }
  }

  // Pour l'aperçu Markdown, on retire la syntaxe {{ }} pour afficher un texte normal.
  const previewContent = content.replace(/\{\{(.+?)\}\}/g, "$1");

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl font-semibold text-slate-900 dark:text-white">{note.title}</h1>
        <div className="flex gap-2">
          {subject && <ShareNoteButton subject={subject} note={note} cards={noteCards} />}
          <Button variant="danger" onClick={handleDelete}>
            <Trash2 className="h-4 w-4" />
            Supprimer
          </Button>
        </div>
      </div>

      <div className="flex flex-wrap gap-1 rounded-lg border border-slate-200 bg-white p-1 dark:border-slate-800 dark:bg-slate-900">
        {(
          [
            { key: "preview", label: "Aperçu", icon: Eye },
            { key: "edit", label: "Éditer", icon: Pencil },
            { key: "review", label: "Réviser", icon: Sparkles },
            { key: "quiz", label: "Quiz", icon: HelpCircle },
            { key: "flashcards", label: "Flashcards IA", icon: Layers },
            { key: "complete", label: "Compléter (IA)", icon: Merge },
            { key: "assistant", label: "Assistant", icon: Bot },
          ] as const
        ).map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            onClick={() => setMode(key)}
            className={`flex flex-1 items-center justify-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
              mode === key
                ? "bg-indigo-600 text-white"
                : "text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
            }`}
          >
            <Icon className="h-4 w-4" />
            {label}
          </button>
        ))}
      </div>

      {mode === "preview" && (
        <div>
          {previewContent.trim() && <SummaryBox content={content} />}
          <div className="prose prose-slate max-w-none rounded-xl border border-slate-200 bg-white p-5 dark:prose-invert dark:border-slate-800 dark:bg-slate-900">
            {previewContent.trim() ? (
              <ReactMarkdown remarkPlugins={[remarkGfm]}>{previewContent}</ReactMarkdown>
            ) : (
              <p className="text-slate-400">Cette fiche est vide. Passe en mode "Éditer" pour écrire du contenu.</p>
            )}
          </div>
        </div>
      )}

      {mode === "quiz" && (
        content.trim() ? (
          <QuizPanel content={content} />
        ) : (
          <p className="text-sm text-slate-400 dark:text-slate-500">
            Ajoute du contenu à cette fiche avant de générer un quiz.
          </p>
        )
      )}

      {mode === "flashcards" && (
        content.trim() ? (
          <FlashcardGenPanel subjectId={id} noteId={noteId} content={content} />
        ) : (
          <p className="text-sm text-slate-400 dark:text-slate-500">
            Ajoute du contenu à cette fiche avant de générer des flashcards.
          </p>
        )
      )}

      {mode === "complete" && (
        <CompleteNotePanel noteId={noteId} existingContent={content} onSaved={(newContent) => setContent(newContent)} />
      )}

      {mode === "assistant" && (
        content.trim() ? (
          <ChatPanel content={content} />
        ) : (
          <p className="text-sm text-slate-400 dark:text-slate-500">
            Ajoute du contenu à cette fiche avant de discuter avec l&apos;assistant.
          </p>
        )
      )}

      {mode === "edit" && (
        <div className="flex flex-col gap-3">
          <input className={inputClass} value={title} onChange={(e) => setTitle(e.target.value)} />
          <textarea
            className={`${inputClass} h-72 font-mono text-sm`}
            value={content}
            onChange={(e) => setContent(e.target.value)}
          />
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Astuce : entoure un passage de <code className="rounded bg-slate-100 px-1 dark:bg-slate-800">{"{{ }}"}</code>{" "}
            pour le masquer en mode révision.
          </p>
          <div>
            <Button onClick={handleSave}>Enregistrer</Button>
          </div>
        </div>
      )}

      {mode === "review" && (
        <div className="flex flex-col gap-4">
          <div className="flex justify-end">
            <Button variant="secondary" onClick={() => setRevealAll((v) => !v)}>
              {revealAll ? "Masquer tout" : "Révéler tout"}
            </Button>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            {content.includes("{{") ? (
              <ClozeText content={content} revealAll={revealAll} />
            ) : (
              <p className="text-slate-400">
                Aucun trou à réviser dans cette fiche. Ajoute des passages <code>{"{{comme ceci}}"}</code> en mode
                édition.
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
