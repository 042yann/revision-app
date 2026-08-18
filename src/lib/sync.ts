import { createClient } from "./supabase/client";
import { Exam, Flashcard, Note, StudySession, Subject, SubjectColor } from "./types";

export interface HydratedData {
  subjects: Subject[];
  notes: Note[];
  cards: Flashcard[];
  exams: Exam[];
  studySessions: StudySession[];
  reviewLog: string[];
  aiUsageLog: string[];
}

const EMPTY_DATA: HydratedData = {
  subjects: [],
  notes: [],
  cards: [],
  exams: [],
  studySessions: [],
  reviewLog: [],
  aiUsageLog: [],
};

/** Récupère toutes les données Supabase d'un utilisateur et les met au format de l'app. */
export async function fetchAllUserData(userId: string): Promise<HydratedData> {
  const supabase = createClient();

  const [subjectsRes, notesRes, cardsRes, examsRes, sessionsRes, reviewRes, aiRes] = await Promise.all([
    supabase.from("subjects").select("*").eq("user_id", userId),
    supabase.from("notes").select("*").eq("user_id", userId),
    supabase.from("flashcards").select("*").eq("user_id", userId),
    supabase.from("exams").select("*").eq("user_id", userId),
    supabase.from("study_sessions").select("*").eq("user_id", userId),
    supabase.from("review_log").select("*").eq("user_id", userId),
    supabase.from("ai_usage").select("*").eq("user_id", userId),
  ]);

  for (const [label, res] of Object.entries({
    subjects: subjectsRes,
    notes: notesRes,
    flashcards: cardsRes,
    exams: examsRes,
    study_sessions: sessionsRes,
    review_log: reviewRes,
    ai_usage: aiRes,
  })) {
    if (res.error) console.error(`Erreur chargement ${label} :`, res.error);
  }

  return {
    subjects: (subjectsRes.data ?? []).map((r) => ({
      id: r.id as string,
      name: r.name as string,
      color: r.color as SubjectColor,
      createdAt: r.created_at as string,
    })),
    notes: (notesRes.data ?? []).map((r) => ({
      id: r.id as string,
      subjectId: r.subject_id as string,
      title: r.title as string,
      content: r.content as string,
      createdAt: r.created_at as string,
      updatedAt: r.updated_at as string,
    })),
    cards: (cardsRes.data ?? []).map((r) => ({
      id: r.id as string,
      subjectId: r.subject_id as string,
      noteId: (r.note_id as string | null) ?? undefined,
      question: r.question as string,
      answer: r.answer as string,
      createdAt: r.created_at as string,
      interval: r.interval as number,
      repetition: r.repetition as number,
      easeFactor: r.ease_factor as number,
      dueDate: r.due_date as string,
    })),
    exams: (examsRes.data ?? []).map((r) => ({
      id: r.id as string,
      subjectId: r.subject_id as string,
      title: r.title as string,
      date: r.date as string,
      createdAt: r.created_at as string,
    })),
    studySessions: (sessionsRes.data ?? []).map((r) => ({
      id: r.id as string,
      subjectId: (r.subject_id as string | null) ?? undefined,
      date: r.date as string,
      durationSeconds: r.duration_seconds as number,
      createdAt: r.created_at as string,
    })),
    reviewLog: (reviewRes.data ?? []).map((r) => r.date as string),
    aiUsageLog: (aiRes.data ?? []).map((r) => r.date as string),
  };
}

export { EMPTY_DATA };
