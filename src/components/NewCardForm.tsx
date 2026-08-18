"use client";

import { useState } from "react";
import { useRevisionStore } from "@/lib/store";
import { inputClass } from "@/lib/ui";
import Button from "./Button";

export default function NewCardForm({ subjectId }: { subjectId: string }) {
  const addCard = useRevisionStore((s) => s.addCard);
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!question.trim() || !answer.trim()) return;
    addCard(subjectId, question.trim(), answer.trim());
    setQuestion("");
    setAnswer("");
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900 sm:flex-row sm:items-end"
    >
      <div className="flex-1">
        <label className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300">Question</label>
        <input
          className={inputClass}
          placeholder="ex. Quelle est la capitale de la France ?"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
        />
      </div>
      <div className="flex-1">
        <label className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300">Réponse</label>
        <input
          className={inputClass}
          placeholder="ex. Paris"
          value={answer}
          onChange={(e) => setAnswer(e.target.value)}
        />
      </div>
      <Button type="submit">Ajouter</Button>
    </form>
  );
}
