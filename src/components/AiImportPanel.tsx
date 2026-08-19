"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Wand2, X } from "lucide-react";
import { useRevisionStore } from "@/lib/store";
import { aiQuotaRemaining } from "@/lib/quota";
import { inputClass } from "@/lib/ui";
import Button from "./Button";

interface GeneratedFlashcard {
  question: string;
  answer: string;
}

interface GeneratedNote {
  title: string;
  content: string;
  flashcards: GeneratedFlashcard[];
}

type Status = "idle" | "loading" | "error" | "preview";

export default function AiImportPanel({ subjectId }: { subjectId: string }) {
  const router = useRouter();
  const aiUsageLog = useRevisionStore((s) => s.aiUsageLog);
  const recordAiUsage = useRevisionStore((s) => s.recordAiUsage);
  const addNote = useRevisionStore((s) => s.addNote);
  const addCard = useRevisionStore((s) => s.addCard);
  const remaining = aiQuotaRemaining(aiUsageLog);

  const [rawText, setRawText] = useState("");
  const [status, setStatus] = useState<Status>("idle");
  const [error, setError] = useState("");
  const [generated, setGenerated] = useState<GeneratedNote | null>(null);
  const [includeFlashcards, setIncludeFlashcards] = useState(true);
  const [saving, setSaving] = useState(false);

  async function handleGenerate() {
    if (!rawText.trim() || remaining <= 0) return;
    setStatus("loading");
    setError("");
    try {
      const res = await fetch("/api/import-note", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: rawText }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Erreur inconnue");
      recordAiUsage();
      setGenerated(data);
      setStatus("preview");
    } catch (e) {
      setError((e as Error).message);
      setStatus("error");
    }
  }

  function updateFlashcard(index: number, patch: Partial<GeneratedFlashcard>) {
    if (!generated) return;
    setGenerated({
      ...generated,
      flashcards: generated.flashcards.map((f, i) => (i === index ? { ...f, ...patch } : f)),
    });
  }

  function removeFlashcard(index: number) {
    if (!generated) return;
    setGenerated({ ...generated, flashcards: generated.flashcards.filter((_, i) => i !== index) });
  }

  function handleConfirm() {
    if (!generated || saving) return;
    setSaving(true);
    const note = addNote(subjectId, generated.title.trim() || "Sans titre", generated.content);
    if (includeFlashcards) {
      generated.flashcards
        .filter((f) => f.question.trim() && f.answer.trim())
        .forEach((f) => addCard(subjectId, f.question.trim(), f.answer.trim(), note.id));
    }
    router.push(`/subjects/${subjectId}/notes/${note.id}`);
  }

  function handleRestart() {
    setStatus("idle");
    setGenerated(null);
    setError("");
  }

  if (status === "preview" && generated) {
    return (
      <div className="flex flex-col gap-4">
        <div className="rounded-xl border border-indigo-200 bg-indigo-50 p-3 text-sm text-indigo-700 dark:border-indigo-900 dark:bg-indigo-950/30 dark:text-indigo-300">
          Vérifie et corrige si besoin avant d&apos;ajouter à tes fiches — l&apos;IA peut se tromper.
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300">Titre</label>
          <input
            className={inputClass}
            value={generated.title}
            onChange={(e) => setGenerated({ ...generated, title: e.target.value })}
          />
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300">
            Contenu de la fiche
          </label>
          <textarea
            className={`${inputClass} h-64 font-mono text-sm`}
            value={generated.content}
            onChange={(e) => setGenerated({ ...generated, content: e.target.value })}
          />
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Astuce : entoure un passage de{" "}
            <code className="rounded bg-slate-100 px-1 dark:bg-slate-800">{"{{ }}"}</code> pour le masquer en mode
            révision.
          </p>
        </div>

        {generated.flashcards.length > 0 && (
          <div className="flex flex-col gap-2">
            <label className="flex items-center gap-2 text-sm font-medium text-slate-700 dark:text-slate-300">
              <input
                type="checkbox"
                checked={includeFlashcards}
                onChange={(e) => setIncludeFlashcards(e.target.checked)}
              />
              Créer aussi {generated.flashcards.length} flashcard{generated.flashcards.length > 1 ? "s" : ""}
            </label>
            {includeFlashcards && (
              <ul className="flex flex-col gap-2">
                {generated.flashcards.map((f, i) => (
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
            )}
          </div>
        )}

        <div className="flex gap-2">
          <Button onClick={handleConfirm} disabled={saving}>
            Ajouter à mes fiches
          </Button>
          <Button variant="secondary" onClick={handleRestart}>
            Recommencer
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <textarea
        className={`${inputClass} h-64`}
        placeholder="Colle ici tes notes de cours brutes (copiées d'un PDF, d'un Word, de diapos...). L'IA va les transformer en fiche structurée, avec des trous à réviser et des flashcards."
        value={rawText}
        onChange={(e) => setRawText(e.target.value)}
        maxLength={20000}
      />
      <div className="flex items-center justify-between">
        <span className="text-xs text-slate-400 dark:text-slate-500">{rawText.length} / 20000 caractères</span>
        {error && <span className="text-sm text-red-600 dark:text-red-400">{error}</span>}
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <Button onClick={handleGenerate} disabled={!rawText.trim() || remaining <= 0 || status === "loading"}>
          <Wand2 className="h-4 w-4" />
          {status === "loading" ? "Génération en cours…" : "Générer la fiche avec l'IA"}
        </Button>
        <span className="text-xs text-slate-400 dark:text-slate-500">
          {remaining > 0
            ? `${remaining} génération${remaining > 1 ? "s" : ""} IA restante${remaining > 1 ? "s" : ""} aujourd'hui`
            : "Limite quotidienne de générations IA atteinte."}
        </span>
      </div>
    </div>
  );
}
