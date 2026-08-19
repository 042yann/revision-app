"use client";

import { useState } from "react";
import { Check, Sparkles, X } from "lucide-react";
import { useRevisionStore } from "@/lib/store";
import { aiQuotaRemaining } from "@/lib/quota";
import { inputClass } from "@/lib/ui";
import Button from "./Button";

interface GeneratedFlashcard {
  question: string;
  answer: string;
}

type Status = "idle" | "loading" | "error" | "preview" | "done";

export default function FlashcardGenPanel({
  subjectId,
  noteId,
  content,
}: {
  subjectId: string;
  noteId: string;
  content: string;
}) {
  const aiUsageLog = useRevisionStore((s) => s.aiUsageLog);
  const recordAiUsage = useRevisionStore((s) => s.recordAiUsage);
  const addCard = useRevisionStore((s) => s.addCard);
  const remaining = aiQuotaRemaining(aiUsageLog);

  const [status, setStatus] = useState<Status>("idle");
  const [error, setError] = useState("");
  const [flashcards, setFlashcards] = useState<GeneratedFlashcard[]>([]);
  const [addedCount, setAddedCount] = useState(0);

  async function handleGenerate() {
    if (remaining <= 0) return;
    setStatus("loading");
    setError("");
    try {
      const res = await fetch("/api/flashcards", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content, count: 8 }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Erreur inconnue");
      recordAiUsage();
      setFlashcards(data.flashcards);
      setStatus("preview");
    } catch (e) {
      setError((e as Error).message);
      setStatus("error");
    }
  }

  function updateFlashcard(index: number, patch: Partial<GeneratedFlashcard>) {
    setFlashcards((prev) => prev.map((f, i) => (i === index ? { ...f, ...patch } : f)));
  }

  function removeFlashcard(index: number) {
    setFlashcards((prev) => prev.filter((_, i) => i !== index));
  }

  function handleAddAll() {
    const valid = flashcards.filter((f) => f.question.trim() && f.answer.trim());
    valid.forEach((f) => addCard(subjectId, f.question.trim(), f.answer.trim(), noteId));
    setAddedCount(valid.length);
    setStatus("done");
  }

  if (status === "done") {
    return (
      <div className="flex flex-col items-center gap-3 rounded-xl border border-slate-200 bg-white p-8 text-center dark:border-slate-800 dark:bg-slate-900">
        <p className="text-2xl">✅</p>
        <h3 className="text-lg font-semibold text-slate-900 dark:text-white">
          {addedCount} flashcard{addedCount > 1 ? "s" : ""} ajoutée{addedCount > 1 ? "s" : ""} à cette matière
        </h3>
        <Button
          variant="secondary"
          onClick={() => {
            setFlashcards([]);
            setStatus("idle");
          }}
        >
          Générer d&apos;autres flashcards
        </Button>
      </div>
    );
  }

  if (status === "preview") {
    return (
      <div className="flex flex-col gap-4">
        <div className="rounded-xl border border-indigo-200 bg-indigo-50 p-3 text-sm text-indigo-700 dark:border-indigo-900 dark:bg-indigo-950/30 dark:text-indigo-300">
          Vérifie et corrige si besoin, puis ajoute-les à tes flashcards.
        </div>
        <ul className="flex flex-col gap-2">
          {flashcards.map((f, i) => (
            <li
              key={i}
              className="flex items-start gap-2 rounded-lg border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="grid flex-1 gap-2 sm:grid-cols-2">
                <input
                  className={inputClass}
                  value={f.question}
                  onChange={(e) => updateFlashcard(i, { question: e.target.value })}
                  placeholder="Question"
                />
                <input
                  className={inputClass}
                  value={f.answer}
                  onChange={(e) => updateFlashcard(i, { answer: e.target.value })}
                  placeholder="Réponse"
                />
              </div>
              <button
                onClick={() => removeFlashcard(i)}
                className="mt-2 shrink-0 text-slate-400 hover:text-red-600"
                aria-label="Supprimer cette carte"
              >
                <X className="h-4 w-4" />
              </button>
            </li>
          ))}
        </ul>
        {flashcards.length === 0 ? (
          <p className="text-sm text-slate-400 dark:text-slate-500">
            Plus aucune carte à ajouter — génère-en de nouvelles si besoin.
          </p>
        ) : (
          <div className="flex gap-2">
            <Button onClick={handleAddAll}>
              <Check className="h-4 w-4" />
              Ajouter {flashcards.length} flashcard{flashcards.length > 1 ? "s" : ""}
            </Button>
            <Button variant="secondary" onClick={() => setStatus("idle")}>
              Annuler
            </Button>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center gap-3 rounded-xl border border-slate-200 bg-white p-8 text-center dark:border-slate-800 dark:bg-slate-900">
      <p className="text-sm text-slate-500 dark:text-slate-400">
        Génère automatiquement des flashcards à partir du contenu de cette fiche.
      </p>
      {error && <p className="text-sm text-red-600 dark:text-red-400">{error}</p>}
      <Button onClick={handleGenerate} disabled={remaining <= 0 || status === "loading"}>
        <Sparkles className="h-4 w-4" />
        {status === "loading" ? "Génération en cours…" : "Générer des flashcards"}
      </Button>
      <p className="text-xs text-slate-400 dark:text-slate-500">
        {remaining > 0
          ? `${remaining} génération${remaining > 1 ? "s" : ""} IA restante${remaining > 1 ? "s" : ""} aujourd'hui`
          : "Limite quotidienne de générations IA atteinte. Réessaie demain."}
      </p>
    </div>
  );
}
