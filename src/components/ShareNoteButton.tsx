"use client";

import { useState } from "react";
import { Check, Link2 } from "lucide-react";
import { buildNoteBundle, buildShareUrl } from "@/lib/share";
import { Flashcard, Note, Subject } from "@/lib/types";
import Button from "./Button";

interface ShareNoteButtonProps {
  subject: Subject;
  note: Note;
  cards: Flashcard[];
}

export default function ShareNoteButton({ subject, note, cards }: ShareNoteButtonProps) {
  const [copied, setCopied] = useState(false);

  async function handleShare() {
    const bundle = buildNoteBundle(subject, note, cards);
    const url = buildShareUrl(bundle);
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt("Copie ce lien :", url);
    }
  }

  return (
    <Button variant="secondary" onClick={handleShare}>
      {copied ? <Check className="h-4 w-4" /> : <Link2 className="h-4 w-4" />}
      {copied ? "Lien copié !" : "Partager"}
    </Button>
  );
}
