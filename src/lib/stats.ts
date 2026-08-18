import { Flashcard, StudySession, Subject } from "./types";
import { toDateKey, todayKey } from "./srs";

export const MASTERED_REPETITION = 3;

export function totalSeconds(sessions: StudySession[]): number {
  return sessions.reduce((sum, s) => sum + s.durationSeconds, 0);
}

/** Les 7 dernières journées (aujourd'hui incluse), du plus ancien au plus récent. */
export function last7Days(): string[] {
  const days: string[] = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    days.push(toDateKey(d));
  }
  return days;
}

export function secondsThisWeek(sessions: StudySession[]): number {
  const days = new Set(last7Days());
  return sessions.filter((s) => days.has(s.date)).reduce((sum, s) => sum + s.durationSeconds, 0);
}

export function secondsByDay(sessions: StudySession[], dateKeys: string[]): number[] {
  return dateKeys.map((day) => sessions.filter((s) => s.date === day).reduce((sum, s) => sum + s.durationSeconds, 0));
}

export interface SubjectSeconds {
  subject: Subject;
  seconds: number;
}

export function secondsBySubject(sessions: StudySession[], subjects: Subject[]): SubjectSeconds[] {
  return subjects
    .map((subject) => ({
      subject,
      seconds: sessions.filter((s) => s.subjectId === subject.id).reduce((sum, s) => sum + s.durationSeconds, 0),
    }))
    .filter((x) => x.seconds > 0)
    .sort((a, b) => b.seconds - a.seconds);
}

export function masteredCount(cards: Flashcard[]): number {
  return cards.filter((c) => c.repetition >= MASTERED_REPETITION).length;
}

/**
 * Nombre de jours consécutifs (jusqu'à aujourd'hui) avec au moins une
 * activité (session Pomodoro ou révision de flashcard). Aujourd'hui ne
 * casse pas la série tant qu'aucune activité n'y a encore eu lieu.
 */
export function currentStreak(activeDays: Set<string>): number {
  const cursor = new Date();
  if (!activeDays.has(todayKey())) {
    cursor.setDate(cursor.getDate() - 1);
  }
  let streak = 0;
  while (activeDays.has(toDateKey(cursor))) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

export function formatMinutes(seconds: number): string {
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return rest === 0 ? `${hours} h` : `${hours} h ${rest}`;
}
