import { Flashcard, ReviewQuality } from "./types";

/** Format une Date en chaîne ISO YYYY-MM-DD (heure locale, sans fuseau UTC). */
export function toDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function todayKey(): string {
  return toDateKey(new Date());
}

function addDays(date: Date, days: number): Date {
  const result = new Date(date);
  result.setDate(result.getDate() + days);
  return result;
}

/** Valeurs initiales pour une carte tout juste créée : due aujourd'hui. */
export function newCardScheduling(): Pick<
  Flashcard,
  "interval" | "repetition" | "easeFactor" | "dueDate"
> {
  return {
    interval: 0,
    repetition: 0,
    easeFactor: 2.5,
    dueDate: todayKey(),
  };
}

/**
 * Algorithme SM-2 (SuperMemo 2), le même principe que Anki.
 * `quality` va de 0 (raté complètement) à 5 (parfait, sans effort) :
 *  - 0 : Encore (échec)
 *  - 3 : Difficile
 *  - 4 : Bien
 *  - 5 : Facile
 */
export function scheduleNextReview(
  card: Pick<Flashcard, "interval" | "repetition" | "easeFactor">,
  quality: ReviewQuality
): Pick<Flashcard, "interval" | "repetition" | "easeFactor" | "dueDate"> {
  let { interval, repetition, easeFactor } = card;

  if (quality < 3) {
    // Échec : on recommence la progression, mais on revoit vite (demain).
    repetition = 0;
    interval = 1;
  } else {
    if (repetition === 0) {
      interval = 1;
    } else if (repetition === 1) {
      interval = 6;
    } else {
      interval = Math.round(interval * easeFactor);
    }
    repetition += 1;
  }

  easeFactor =
    easeFactor + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02));
  easeFactor = Math.max(1.3, Number(easeFactor.toFixed(2)));

  const dueDate = toDateKey(addDays(new Date(), interval));

  return { interval, repetition, easeFactor, dueDate };
}

/** Cartes à réviser aujourd'hui (ou en retard). */
export function getDueCards(cards: Flashcard[], subjectId?: string): Flashcard[] {
  const today = todayKey();
  return cards
    .filter((c) => (subjectId ? c.subjectId === subjectId : true))
    .filter((c) => c.dueDate <= today)
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate));
}
