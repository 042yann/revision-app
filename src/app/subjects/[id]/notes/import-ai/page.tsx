"use client";

import { use } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import AiImportPanel from "@/components/AiImportPanel";

export default function ImportAiPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-4">
      <div>
        <Link
          href={`/subjects/${id}`}
          className="mb-2 inline-flex items-center gap-1 text-sm text-indigo-600 hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          Retour à la matière
        </Link>
        <h1 className="text-xl font-semibold text-slate-900 dark:text-white">Importer une fiche avec l&apos;IA</h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Colle tes notes de cours brutes, l&apos;IA les transforme en fiche structurée et propose des flashcards.
        </p>
      </div>
      <AiImportPanel subjectId={id} />
    </div>
  );
}
