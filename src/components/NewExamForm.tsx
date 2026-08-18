"use client";

import { useState } from "react";
import { useRevisionStore } from "@/lib/store";
import { todayKey } from "@/lib/srs";
import { inputClass } from "@/lib/ui";
import Button from "./Button";

export default function NewExamForm() {
  const subjects = useRevisionStore((s) => s.subjects);
  const addExam = useRevisionStore((s) => s.addExam);
  const [subjectId, setSubjectId] = useState(subjects[0]?.id ?? "");
  const [title, setTitle] = useState("");
  const [date, setDate] = useState("");

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const chosenSubject = subjectId || subjects[0]?.id;
    if (!chosenSubject || !date) return;
    addExam(chosenSubject, title.trim() || "Examen", date);
    setTitle("");
    setDate("");
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900 sm:flex-row sm:items-end"
    >
      <div className="flex-1">
        <label className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300">Matière</label>
        <select value={subjectId} onChange={(e) => setSubjectId(e.target.value)} className={inputClass}>
          {subjects.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
      </div>
      <div className="flex-1">
        <label className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300">
          Intitulé (optionnel)
        </label>
        <input
          className={inputClass}
          placeholder="ex. Contrôle chapitre 3"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
      </div>
      <div>
        <label className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300">Date</label>
        <input
          type="date"
          className={inputClass}
          value={date}
          min={todayKey()}
          onChange={(e) => setDate(e.target.value)}
        />
      </div>
      <Button type="submit">Ajouter</Button>
    </form>
  );
}
