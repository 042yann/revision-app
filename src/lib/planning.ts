import { Exam, Flashcard, Subject } from "./types";
import { getDueCards, todayKey } from "./srs";

/** Nombre de jours avant une date ISO (YYYY-MM-DD). Négatif si passée. */
export function daysUntil(dateKey: string): number {
  const today = new Date(`${todayKey()}T00:00:00`);
  const target = new Date(`${dateKey}T00:00:00`);
  return Math.round((target.getTime() - today.getTime()) / 86_400_000);
}

export function nearestExam(exams: Exam[], subjectId: string): Exam | undefined {
  return exams
    .filter((e) => e.subjectId === subjectId && daysUntil(e.date) >= 0)
    .sort((a, b) => a.date.localeCompare(b.date))[0];
}

export interface FocusSuggestion {
  subject: Subject;
  dueCount: number;
  exam?: Exam;
  examDaysLeft?: number;
  /** Score d'urgence : plus il est élevé, plus il faut réviser cette matière en priorité. */
  score: number;
  reason: string;
}

/**
 * Classe les matières par urgence pour proposer un plan de révision du jour :
 * un examen proche pèse plus lourd qu'un simple tas de cartes en retard.
 */
export function getFocusSuggestions(
  subjects: Subject[],
  cards: Flashcard[],
  exams: Exam[]
): FocusSuggestion[] {
  return subjects
    .map((subject) => {
      const dueCount = getDueCards(cards, subject.id).length;
      const exam = nearestExam(exams, subject.id);
      const examDaysLeft = exam ? daysUntil(exam.date) : undefined;

      const examUrgency = examDaysLeft !== undefined ? 100 / (examDaysLeft + 1) : 0;
      const dueUrgency = dueCount * 2;
      const score = examUrgency + dueUrgency;

      let reason = "Pas d'échéance ni de carte en retard";
      if (exam && dueCount > 0) {
        reason = `Examen dans ${examDaysLeft}j · ${dueCount} carte${dueCount > 1 ? "s" : ""} à réviser`;
      } else if (exam) {
        reason = examDaysLeft === 0 ? "Examen aujourd'hui !" : `Examen dans ${examDaysLeft}j`;
      } else if (dueCount > 0) {
        reason = `${dueCount} carte${dueCount > 1 ? "s" : ""} à réviser`;
      }

      return { subject, dueCount, exam, examDaysLeft, score, reason };
    })
    .filter((s) => s.score > 0)
    .sort((a, b) => b.score - a.score);
}
