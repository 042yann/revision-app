"use client";

import { useState } from "react";
import { Sparkles } from "lucide-react";
import { useRevisionStore } from "@/lib/store";
import { aiQuotaRemaining } from "@/lib/quota";
import Button from "./Button";

export default function SummaryBox({ content }: { content: string }) {
  const aiUsageLog = useRevisionStore((s) => s.aiUsageLog);
  const recordAiUsage = useRevisionStore((s) => s.recordAiUsage);
  const remaining = aiQuotaRemaining(aiUsageLog);

  const [summary, setSummary] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function generate() {
    if (remaining <= 0) return;
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/summary", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Erreur inconnue");
      recordAiUsage();
      setSummary(data.summary);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }

  if (summary) {
    return (
      <div className="mb-5 rounded-xl border border-indigo-200 bg-indigo-50 p-4 dark:border-indigo-900 dark:bg-indigo-950/30">
        <p className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-indigo-600 dark:text-indigo-400">
          <Sparkles className="h-3.5 w-3.5" />
          Résumé IA
        </p>
        <p className="whitespace-pre-wrap text-sm text-slate-800 dark:text-slate-200">{summary}</p>
      </div>
    );
  }

  return (
    <div className="mb-5 flex flex-wrap items-center gap-2">
      <Button variant="secondary" onClick={generate} disabled={loading || remaining <= 0}>
        <Sparkles className="h-4 w-4" />
        {loading ? "Résumé en cours…" : "Résumer avec l'IA"}
      </Button>
      {remaining <= 0 && (
        <span className="text-xs text-slate-400 dark:text-slate-500">Limite quotidienne de générations IA atteinte</span>
      )}
      {error && <span className="text-sm text-red-600 dark:text-red-400">{error}</span>}
    </div>
  );
}
