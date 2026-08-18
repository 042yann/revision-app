"use client";

import { useMemo, useState } from "react";

interface Token {
  type: "text" | "cloze";
  value: string;
}

/** Découpe le texte en segments normaux / segments {{à masquer}}. */
function tokenize(content: string): Token[] {
  const tokens: Token[] = [];
  const regex = /\{\{(.+?)\}\}/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(content)) !== null) {
    if (match.index > lastIndex) {
      tokens.push({ type: "text", value: content.slice(lastIndex, match.index) });
    }
    tokens.push({ type: "cloze", value: match[1] });
    lastIndex = regex.lastIndex;
  }
  if (lastIndex < content.length) {
    tokens.push({ type: "text", value: content.slice(lastIndex) });
  }
  return tokens;
}

export function countClozes(content: string): number {
  return (content.match(/\{\{(.+?)\}\}/g) ?? []).length;
}

interface ClozeTextProps {
  content: string;
  /** Si vrai, tous les trous sont révélés (ignore l'état local). */
  revealAll?: boolean;
}

/**
 * Affiche un texte en masquant les passages `{{comme ceci}}` derrière un
 * bandeau cliquable, pour réviser façon "trous à compléter".
 */
export default function ClozeText({ content, revealAll = false }: ClozeTextProps) {
  const tokens = useMemo(() => tokenize(content), [content]);
  const [revealed, setRevealed] = useState<Set<number>>(new Set());

  function toggle(index: number) {
    setRevealed((prev) => {
      const next = new Set(prev);
      if (next.has(index)) next.delete(index);
      else next.add(index);
      return next;
    });
  }

  return (
    <p className="whitespace-pre-wrap text-base leading-relaxed text-slate-800 dark:text-slate-200">
      {tokens.map((token, i) => {
        if (token.type === "text") return <span key={i}>{token.value}</span>;
        const isRevealed = revealAll || revealed.has(i);
        return (
          <button
            key={i}
            type="button"
            onClick={() => toggle(i)}
            title={isRevealed ? "Cliquer pour masquer" : "Cliquer pour révéler"}
            className={
              isRevealed
                ? "mx-0.5 rounded bg-emerald-100 px-1.5 font-medium text-emerald-800 transition-colors dark:bg-emerald-900/50 dark:text-emerald-300"
                : "mx-0.5 rounded bg-indigo-100 px-2 font-medium text-transparent transition-colors hover:bg-indigo-200 dark:bg-indigo-900/60 dark:hover:bg-indigo-800"
            }
          >
            {token.value}
          </button>
        );
      })}
    </p>
  );
}
