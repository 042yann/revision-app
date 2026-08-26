"use client";

import { useState } from "react";
import { Merge } from "lucide-react";
import { useRevisionStore } from "@/lib/store";
import { aiQuotaRemaining } from "@/lib/quota";
import { inputClass } from "@/lib/ui";
import Button from "./Button";

type Status = "idle" | "loading" | "error" | "preview" | "done";

export default function CompleteNotePanel({
  noteId,
  existingContent,
  onSaved,
}: {
  noteId: string;
  existingContent: string;
  /** Appelé après enregistrement, pour que la page parente resynchronise son état local. */
  onSaved?: (content: string) => void;
}) {
  const aiUsageLog = useRevisionStore((s) => s.aiUsageLog);
  const recordAiUsage = useRevisionStore((s) => s.recordAiUsage);
  const updateNote = useRevisionStore((s) => s.updateNote);
  const remaining = aiQuotaRemaining(aiUsageLog);

  const [newText, setNewText] = useState("");
  const [status, setStatus] = useState<Status>("idle");
  const [error, setError] = useState("");
  const [mergedContent, setMergedContent] = useState("");
  const [summary, setSummary] = useState("");
  const [saving, setSaving] = useState(false);

  async function handleGenerate() {
    if (!newText.trim() || remaining <= 0) return;
    setStatus("loading");
    setError("");
    try {
      const res = await fetch("/api/complete-note", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ existingContent, newContent: newText }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Erreur inconnue");
      recordAiUsage();
      setMergedContent(data.content);
      setSummary(data.summary);
      setStatus("preview");
    } catch (e) {
      setError((e as Error).message);
      setStatus("error");
    }
  }

  function handleConfirm() {
    if (saving) return;
    setSaving(true);
    updateNote(noteId, { content: mergedContent });
    onSaved?.(mergedContent);
    setStatus("done");
  }

  function handleRestart() {
    setStatus("idle");
    setNewText("");
    setMergedContent("");
    setSummary("");
    setError("");
    setSaving(false);
  }

  if (status === "done") {
    return (
      <div className="flex flex-col items-center gap-3 rounded-xl border border-slate-200 bg-white p-8 text-center dark:border-slate-800 dark:bg-slate-900">
        <p className="text-2xl">✅</p>
        <h3 className="text-lg font-semibold text-slate-900 dark:text-white">Fiche mise à jour</h3>
        <Button variant="secondary" onClick={handleRestart}>
          Compléter à nouveau
        </Button>
      </div>
    );
  }

  if (status === "preview") {
    return (
      <div className="flex flex-col gap-4">
        {summary && (
          <div className="rounded-xl border border-indigo-200 bg-indigo-50 p-3 text-sm text-indigo-700 dark:border-indigo-900 dark:bg-indigo-950/30 dark:text-indigo-300">
            <p className="mb-1 font-semibold">Ce qui a été ajouté :</p>
            <p className="whitespace-pre-wrap">{summary}</p>
          </div>
        )}
        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300">
            Fiche complétée (vérifie avant d&apos;enregistrer)
          </label>
          <textarea
            className={`${inputClass} h-72 font-mono text-sm`}
            value={mergedContent}
            onChange={(e) => setMergedContent(e.target.value)}
          />
        </div>
        <div className="flex gap-2">
          <Button onClick={handleConfirm} disabled={saving}>
            Enregistrer la fiche mise à jour
          </Button>
          <Button variant="secondary" onClick={handleRestart}>
            Annuler
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <textarea
        className={`${inputClass} h-56`}
        placeholder="Colle ici les nouvelles notes de cours à ajouter (un nouveau chapitre, des précisions, une suite de cours...). L'IA va compléter ta fiche existante sans effacer ce qui y est déjà."
        value={newText}
        onChange={(e) => setNewText(e.target.value)}
        maxLength={20000}
      />
      <div className="flex items-center justify-between">
        <span className="text-xs text-slate-400 dark:text-slate-500">{newText.length} / 20000 caractères</span>
        {error && <span className="text-sm text-red-600 dark:text-red-400">{error}</span>}
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <Button onClick={handleGenerate} disabled={!newText.trim() || remaining <= 0 || status === "loading"}>
          <Merge className="h-4 w-4" />
          {status === "loading" ? "Fusion en cours…" : "Compléter la fiche avec l'IA"}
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
