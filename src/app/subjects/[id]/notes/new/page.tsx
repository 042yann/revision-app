"use client";

import { use, useState } from "react";
import { useRouter } from "next/navigation";
import { useRevisionStore } from "@/lib/store";
import { inputClass } from "@/lib/ui";
import Button from "@/components/Button";

export default function NewNotePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const addNote = useRevisionStore((s) => s.addNote);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    const note = addNote(id, title.trim(), content);
    router.push(`/subjects/${id}/notes/${note.id}`);
  }

  return (
    <form onSubmit={handleSubmit} className="mx-auto flex max-w-2xl flex-col gap-4">
      <h1 className="text-xl font-semibold text-slate-900 dark:text-white">Nouvelle fiche</h1>

      <div>
        <label className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300">Titre</label>
        <input
          autoFocus
          className={inputClass}
          placeholder="ex. La Révolution française"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
      </div>

      <div>
        <label className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300">Contenu (Markdown)</label>
        <textarea
          className={`${inputClass} h-64 font-mono text-sm`}
          placeholder={"Écris ton cours ici.\nEntoure un mot ou une phrase avec {{ }} pour en faire un trou à retrouver en mode révision.\nEx : La Révolution française commence en {{1789}}."}
          value={content}
          onChange={(e) => setContent(e.target.value)}
        />
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          Astuce : entoure un passage de <code className="rounded bg-slate-100 px-1 dark:bg-slate-800">{"{{ }}"}</code>{" "}
          pour le masquer en mode révision.
        </p>
      </div>

      <div className="flex gap-2">
        <Button type="submit">Créer la fiche</Button>
        <Button type="button" variant="secondary" onClick={() => router.back()}>
          Annuler
        </Button>
      </div>
    </form>
  );
}
