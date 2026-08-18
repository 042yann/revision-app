import { Flashcard, Note, Subject, SubjectColor } from "./types";

/**
 * Format d'échange autoportant pour partager une fiche ou une matière
 * entière sans backend : soit encodé dans un lien, soit exporté en fichier
 * .json. Les identifiants et l'historique de révision ne sont jamais
 * inclus — la personne qui importe repart d'un état neuf.
 */
export interface ShareBundle {
  kind: "subject" | "note";
  version: 1;
  subject: { name: string; color: SubjectColor };
  notes: { title: string; content: string }[];
  cards: { question: string; answer: string; noteIndex?: number }[];
}

export function buildSubjectBundle(subject: Subject, notes: Note[], cards: Flashcard[]): ShareBundle {
  const noteIds = notes.map((n) => n.id);
  return {
    kind: "subject",
    version: 1,
    subject: { name: subject.name, color: subject.color },
    notes: notes.map((n) => ({ title: n.title, content: n.content })),
    cards: cards.map((c) => {
      const idx = c.noteId ? noteIds.indexOf(c.noteId) : -1;
      return { question: c.question, answer: c.answer, noteIndex: idx >= 0 ? idx : undefined };
    }),
  };
}

export function buildNoteBundle(subject: Subject, note: Note, cards: Flashcard[]): ShareBundle {
  return {
    kind: "note",
    version: 1,
    subject: { name: subject.name, color: subject.color },
    notes: [{ title: note.title, content: note.content }],
    cards: cards
      .filter((c) => c.noteId === note.id)
      .map((c) => ({ question: c.question, answer: c.answer, noteIndex: 0 })),
  };
}

/** Encode un bundle en base64url, compact et utilisable tel quel dans une URL. */
export function encodeBundle(bundle: ShareBundle): string {
  const json = JSON.stringify(bundle);
  const bytes = new TextEncoder().encode(json);
  let binary = "";
  bytes.forEach((b) => {
    binary += String.fromCharCode(b);
  });
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function isValidBundle(value: unknown): value is ShareBundle {
  if (!value || typeof value !== "object") return false;
  const v = value as Record<string, unknown>;
  return (
    (v.kind === "subject" || v.kind === "note") &&
    typeof v.subject === "object" &&
    v.subject !== null &&
    typeof (v.subject as Record<string, unknown>).name === "string" &&
    Array.isArray(v.notes) &&
    Array.isArray(v.cards)
  );
}

export function decodeBundleFromBase64(encoded: string): ShareBundle {
  const base64 = encoded.replace(/-/g, "+").replace(/_/g, "/");
  const padded = base64 + "=".repeat((4 - (base64.length % 4)) % 4);
  const binary = atob(padded);
  const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
  const json = new TextDecoder().decode(bytes);
  return parseBundle(json);
}

export function parseBundle(json: string): ShareBundle {
  let parsed: unknown;
  try {
    parsed = JSON.parse(json);
  } catch {
    throw new Error("Ce fichier n'est pas un JSON valide.");
  }
  if (!isValidBundle(parsed)) {
    throw new Error("Ce fichier ou ce lien ne contient pas une fiche/matière Révision valide.");
  }
  return parsed;
}

export function buildShareUrl(bundle: ShareBundle): string {
  const origin = typeof window !== "undefined" ? window.location.origin : "";
  return `${origin}/import?data=${encodeBundle(bundle)}`;
}

/** Déclenche le téléchargement d'un bundle sous forme de fichier .json lisible. */
export function downloadBundle(bundle: ShareBundle, filename: string) {
  const blob = new Blob([JSON.stringify(bundle, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename.endsWith(".json") ? filename : `${filename}.json`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
