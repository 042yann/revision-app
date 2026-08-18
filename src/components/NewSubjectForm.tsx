"use client";

import { useState } from "react";
import { useRevisionStore } from "@/lib/store";
import { COLOR_STYLES, SUBJECT_COLORS } from "@/lib/colors";
import { SubjectColor } from "@/lib/types";
import { inputClass } from "@/lib/ui";
import Button from "./Button";

export default function NewSubjectForm({ onDone }: { onDone: () => void }) {
  const addSubject = useRevisionStore((s) => s.addSubject);
  const [name, setName] = useState("");
  const [color, setColor] = useState<SubjectColor>(SUBJECT_COLORS[0]);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;
    addSubject(trimmed, color);
    setName("");
    onDone();
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
    >
      <div>
        <label htmlFor="subject-name" className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300">
          Nom de la matière
        </label>
        <input
          id="subject-name"
          autoFocus
          className={inputClass}
          placeholder="ex. Mathématiques"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
      </div>
      <div>
        <span className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300">Couleur</span>
        <div className="flex gap-2">
          {SUBJECT_COLORS.map((c) => (
            <button
              key={c}
              type="button"
              aria-label={COLOR_STYLES[c].label}
              onClick={() => setColor(c)}
              className={`h-7 w-7 rounded-full ${COLOR_STYLES[c].dot} ${
                color === c ? "ring-2 ring-offset-2 ring-slate-400 dark:ring-offset-slate-900" : ""
              }`}
            />
          ))}
        </div>
      </div>
      <div className="flex gap-2 pt-1">
        <Button type="submit">Créer la matière</Button>
        <Button type="button" variant="secondary" onClick={onDone}>
          Annuler
        </Button>
      </div>
    </form>
  );
}
