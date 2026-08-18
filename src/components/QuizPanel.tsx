"use client";

import { useState } from "react";
import { RotateCcw, Sparkles } from "lucide-react";
import { useRevisionStore } from "@/lib/store";
import { aiQuotaRemaining } from "@/lib/quota";
import { QuizQuestion } from "@/lib/types";
import Button from "./Button";

type Status = "idle" | "loading" | "error" | "ready" | "done";

export default function QuizPanel({ content }: { content: string }) {
  const aiUsageLog = useRevisionStore((s) => s.aiUsageLog);
  const recordAiUsage = useRevisionStore((s) => s.recordAiUsage);
  const remaining = aiQuotaRemaining(aiUsageLog);

  const [status, setStatus] = useState<Status>("idle");
  const [error, setError] = useState("");
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [score, setScore] = useState(0);

  async function generate() {
    if (remaining <= 0) return;
    setStatus("loading");
    setError("");
    try {
      const res = await fetch("/api/quiz", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content, count: 5 }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Erreur inconnue");
      recordAiUsage();
      setQuestions(data.questions);
      setIndex(0);
      setSelected(null);
      setScore(0);
      setStatus("ready");
    } catch (e) {
      setError((e as Error).message);
      setStatus("error");
    }
  }

  function handleAnswer(optionIndex: number) {
    if (selected !== null) return;
    setSelected(optionIndex);
    if (optionIndex === questions[index].correctIndex) {
      setScore((s) => s + 1);
    }
  }

  function next() {
    if (index + 1 >= questions.length) {
      setStatus("done");
      return;
    }
    setIndex((i) => i + 1);
    setSelected(null);
  }

  if (status === "idle" || status === "error") {
    return (
      <div className="flex flex-col items-center gap-3 rounded-xl border border-slate-200 bg-white p-8 text-center dark:border-slate-800 dark:bg-slate-900">
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Génère un quiz de 5 questions à partir de cette fiche grâce à l&apos;IA.
        </p>
        {error && <p className="text-sm text-red-600 dark:text-red-400">{error}</p>}
        <Button onClick={generate} disabled={remaining <= 0}>
          <Sparkles className="h-4 w-4" />
          Générer un quiz
        </Button>
        <p className="text-xs text-slate-400 dark:text-slate-500">
          {remaining > 0
            ? `${remaining} génération${remaining > 1 ? "s" : ""} IA restante${remaining > 1 ? "s" : ""} aujourd'hui`
            : "Limite quotidienne de générations IA atteinte. Réessaie demain."}
        </p>
      </div>
    );
  }

  if (status === "loading") {
    return (
      <div className="flex flex-col items-center gap-3 rounded-xl border border-slate-200 bg-white p-8 text-center dark:border-slate-800 dark:bg-slate-900">
        <Sparkles className="h-6 w-6 animate-pulse text-indigo-500" />
        <p className="text-sm text-slate-500 dark:text-slate-400">Génération du quiz en cours…</p>
      </div>
    );
  }

  if (status === "done") {
    return (
      <div className="flex flex-col items-center gap-3 rounded-xl border border-slate-200 bg-white p-8 text-center dark:border-slate-800 dark:bg-slate-900">
        <p className="text-2xl">{score === questions.length ? "🎉" : "✅"}</p>
        <h3 className="text-lg font-semibold text-slate-900 dark:text-white">
          Score : {score} / {questions.length}
        </h3>
        <Button onClick={generate} disabled={remaining <= 0}>
          <RotateCcw className="h-4 w-4" />
          Nouveau quiz
        </Button>
      </div>
    );
  }

  const question = questions[index];

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between text-sm text-slate-500 dark:text-slate-400">
        <span>
          Question {index + 1} / {questions.length}
        </span>
        <span>Score : {score}</span>
      </div>
      <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
        <p className="mb-4 font-medium text-slate-900 dark:text-white">{question.question}</p>
        <div className="flex flex-col gap-2">
          {question.options.map((option, i) => {
            const isCorrect = i === question.correctIndex;
            const isSelected = i === selected;
            let stateClass =
              "border-slate-200 hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800";
            if (selected !== null) {
              if (isCorrect)
                stateClass =
                  "border-emerald-400 bg-emerald-50 dark:border-emerald-700 dark:bg-emerald-950/40";
              else if (isSelected)
                stateClass = "border-red-400 bg-red-50 dark:border-red-800 dark:bg-red-950/40";
            }
            return (
              <button
                key={i}
                onClick={() => handleAnswer(i)}
                disabled={selected !== null}
                className={`rounded-lg border px-4 py-2 text-left text-sm transition-colors disabled:cursor-default ${stateClass}`}
              >
                {option}
              </button>
            );
          })}
        </div>
      </div>
      {selected !== null && (
        <Button onClick={next}>{index + 1 >= questions.length ? "Voir le score" : "Question suivante"}</Button>
      )}
    </div>
  );
}
