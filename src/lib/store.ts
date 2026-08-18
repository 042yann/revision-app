"use client";

import { create } from "zustand";
import { Exam, Flashcard, Note, ReviewQuality, StudySession, Subject, SubjectColor } from "./types";
import { newCardScheduling, scheduleNextReview, todayKey } from "./srs";
import { ShareBundle } from "./share";
import { createClient } from "./supabase/client";
import { HydratedData } from "./sync";

function makeId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

const supabase = createClient();

/**
 * Les écritures vers Supabase sont "best effort" : l'état local est déjà à
 * jour au moment où on les déclenche, donc une erreur réseau n'empêche pas
 * l'UI de fonctionner — elle est seulement journalisée dans la console.
 */
function logSyncError(action: string, error: unknown) {
  if (error) console.error(`Synchronisation Supabase (${action}) :`, error);
}

interface RevisionState {
  /** Identifiant de l'utilisateur connecté, ou null tant qu'on n'a pas hydraté depuis Supabase. */
  userId: string | null;
  /** true une fois les données de l'utilisateur connecté chargées depuis Supabase. */
  hydrated: boolean;

  subjects: Subject[];
  notes: Note[];
  cards: Flashcard[];
  exams: Exam[];
  studySessions: StudySession[];
  /** Une entrée (date ISO) par révision de flashcard, pour calculer la série de jours actifs. */
  reviewLog: string[];
  /** Une entrée (date du jour) par appel IA (quiz, résumé, assistant), pour l'affichage du quota. */
  aiUsageLog: string[];

  /** Remplace tout l'état local par les données Supabase de l'utilisateur connecté. */
  hydrate: (userId: string, data: HydratedData) => void;
  /** Vide l'état local (déconnexion). */
  resetLocal: () => void;

  addSubject: (name: string, color: SubjectColor) => Subject;
  updateSubject: (id: string, patch: Partial<Pick<Subject, "name" | "color">>) => void;
  deleteSubject: (id: string) => void;

  addNote: (subjectId: string, title: string, content: string) => Note;
  updateNote: (id: string, patch: Partial<Pick<Note, "title" | "content">>) => void;
  deleteNote: (id: string) => void;

  addCard: (subjectId: string, question: string, answer: string, noteId?: string) => Flashcard;
  updateCard: (id: string, patch: Partial<Pick<Flashcard, "question" | "answer">>) => void;
  deleteCard: (id: string) => void;
  reviewCard: (id: string, quality: ReviewQuality) => void;

  addExam: (subjectId: string, title: string, date: string) => Exam;
  deleteExam: (id: string) => void;

  logStudySession: (durationSeconds: number, subjectId?: string) => StudySession;

  /** Incrémente le compteur local d'usage IA (affichage uniquement — le vrai quota est vérifié côté serveur). */
  recordAiUsage: () => void;

  /** Importe une fiche ou une matière partagée dans une nouvelle matière. */
  importBundle: (bundle: ShareBundle) => Subject;
}

const EMPTY_STATE = {
  subjects: [] as Subject[],
  notes: [] as Note[],
  cards: [] as Flashcard[],
  exams: [] as Exam[],
  studySessions: [] as StudySession[],
  reviewLog: [] as string[],
  aiUsageLog: [] as string[],
};

export const useRevisionStore = create<RevisionState>()((set, get) => ({
  userId: null,
  hydrated: false,
  ...EMPTY_STATE,

  hydrate: (userId, data) => {
    set({ userId, hydrated: true, ...data });
  },

  resetLocal: () => {
    set({ userId: null, hydrated: false, ...EMPTY_STATE });
  },

  addSubject: (name, color) => {
    const userId = get().userId;
    const subject: Subject = { id: makeId(), name, color, createdAt: new Date().toISOString() };
    set((state) => ({ subjects: [...state.subjects, subject] }));
    if (userId) {
      supabase
        .from("subjects")
        .insert({ id: subject.id, user_id: userId, name, color, created_at: subject.createdAt })
        .then(({ error }) => logSyncError("addSubject", error));
    }
    return subject;
  },

  updateSubject: (id, patch) => {
    const userId = get().userId;
    set((state) => ({
      subjects: state.subjects.map((s) => (s.id === id ? { ...s, ...patch } : s)),
    }));
    if (userId) {
      supabase
        .from("subjects")
        .update(patch)
        .eq("id", id)
        .eq("user_id", userId)
        .then(({ error }) => logSyncError("updateSubject", error));
    }
  },

  deleteSubject: (id) => {
    const userId = get().userId;
    set((state) => ({
      subjects: state.subjects.filter((s) => s.id !== id),
      notes: state.notes.filter((n) => n.subjectId !== id),
      cards: state.cards.filter((c) => c.subjectId !== id),
      exams: state.exams.filter((e) => e.subjectId !== id),
      studySessions: state.studySessions.filter((s) => s.subjectId !== id),
    }));
    if (userId) {
      // Les fiches/cartes/examens liés sont supprimés en cascade côté base.
      supabase
        .from("subjects")
        .delete()
        .eq("id", id)
        .eq("user_id", userId)
        .then(({ error }) => logSyncError("deleteSubject", error));
    }
  },

  addNote: (subjectId, title, content) => {
    const userId = get().userId;
    const now = new Date().toISOString();
    const note: Note = { id: makeId(), subjectId, title, content, createdAt: now, updatedAt: now };
    set((state) => ({ notes: [...state.notes, note] }));
    if (userId) {
      supabase
        .from("notes")
        .insert({
          id: note.id,
          user_id: userId,
          subject_id: subjectId,
          title,
          content,
          created_at: now,
          updated_at: now,
        })
        .then(({ error }) => logSyncError("addNote", error));
    }
    return note;
  },

  updateNote: (id, patch) => {
    const userId = get().userId;
    const updatedAt = new Date().toISOString();
    set((state) => ({
      notes: state.notes.map((n) => (n.id === id ? { ...n, ...patch, updatedAt } : n)),
    }));
    if (userId) {
      supabase
        .from("notes")
        .update({ ...patch, updated_at: updatedAt })
        .eq("id", id)
        .eq("user_id", userId)
        .then(({ error }) => logSyncError("updateNote", error));
    }
  },

  deleteNote: (id) => {
    const userId = get().userId;
    set((state) => ({ notes: state.notes.filter((n) => n.id !== id) }));
    if (userId) {
      supabase
        .from("notes")
        .delete()
        .eq("id", id)
        .eq("user_id", userId)
        .then(({ error }) => logSyncError("deleteNote", error));
    }
  },

  addCard: (subjectId, question, answer, noteId) => {
    const userId = get().userId;
    const scheduling = newCardScheduling();
    const card: Flashcard = {
      id: makeId(),
      subjectId,
      noteId,
      question,
      answer,
      createdAt: new Date().toISOString(),
      ...scheduling,
    };
    set((state) => ({ cards: [...state.cards, card] }));
    if (userId) {
      supabase
        .from("flashcards")
        .insert({
          id: card.id,
          user_id: userId,
          subject_id: subjectId,
          note_id: noteId ?? null,
          question,
          answer,
          created_at: card.createdAt,
          interval: scheduling.interval,
          repetition: scheduling.repetition,
          ease_factor: scheduling.easeFactor,
          due_date: scheduling.dueDate,
        })
        .then(({ error }) => logSyncError("addCard", error));
    }
    return card;
  },

  updateCard: (id, patch) => {
    const userId = get().userId;
    set((state) => ({
      cards: state.cards.map((c) => (c.id === id ? { ...c, ...patch } : c)),
    }));
    if (userId) {
      supabase
        .from("flashcards")
        .update(patch)
        .eq("id", id)
        .eq("user_id", userId)
        .then(({ error }) => logSyncError("updateCard", error));
    }
  },

  deleteCard: (id) => {
    const userId = get().userId;
    set((state) => ({ cards: state.cards.filter((c) => c.id !== id) }));
    if (userId) {
      supabase
        .from("flashcards")
        .delete()
        .eq("id", id)
        .eq("user_id", userId)
        .then(({ error }) => logSyncError("deleteCard", error));
    }
  },

  reviewCard: (id, quality) => {
    const userId = get().userId;
    const card = get().cards.find((c) => c.id === id);
    if (!card) return;
    const scheduling = scheduleNextReview(card, quality);
    const today = todayKey();
    set((state) => ({
      cards: state.cards.map((c) => (c.id === id ? { ...c, ...scheduling } : c)),
      reviewLog: [...state.reviewLog, today],
    }));
    if (userId) {
      supabase
        .from("flashcards")
        .update({
          interval: scheduling.interval,
          repetition: scheduling.repetition,
          ease_factor: scheduling.easeFactor,
          due_date: scheduling.dueDate,
        })
        .eq("id", id)
        .eq("user_id", userId)
        .then(({ error }) => logSyncError("reviewCard", error));
      supabase
        .from("review_log")
        .insert({ user_id: userId, date: today })
        .then(({ error }) => logSyncError("reviewLog", error));
    }
  },

  addExam: (subjectId, title, date) => {
    const userId = get().userId;
    const exam: Exam = { id: makeId(), subjectId, title, date, createdAt: new Date().toISOString() };
    set((state) => ({ exams: [...state.exams, exam] }));
    if (userId) {
      supabase
        .from("exams")
        .insert({ id: exam.id, user_id: userId, subject_id: subjectId, title, date, created_at: exam.createdAt })
        .then(({ error }) => logSyncError("addExam", error));
    }
    return exam;
  },

  deleteExam: (id) => {
    const userId = get().userId;
    set((state) => ({ exams: state.exams.filter((e) => e.id !== id) }));
    if (userId) {
      supabase
        .from("exams")
        .delete()
        .eq("id", id)
        .eq("user_id", userId)
        .then(({ error }) => logSyncError("deleteExam", error));
    }
  },

  logStudySession: (durationSeconds, subjectId) => {
    const userId = get().userId;
    const session: StudySession = {
      id: makeId(),
      subjectId,
      date: todayKey(),
      durationSeconds,
      createdAt: new Date().toISOString(),
    };
    set((state) => ({ studySessions: [...state.studySessions, session] }));
    if (userId) {
      supabase
        .from("study_sessions")
        .insert({
          id: session.id,
          user_id: userId,
          subject_id: subjectId ?? null,
          date: session.date,
          duration_seconds: durationSeconds,
          created_at: session.createdAt,
        })
        .then(({ error }) => logSyncError("logStudySession", error));
    }
    return session;
  },

  recordAiUsage: () => {
    // Écriture locale uniquement : l'enregistrement qui fait foi pour le
    // quota est créé côté serveur (route API), qui vérifie aussi la limite.
    set((state) => ({ aiUsageLog: [...state.aiUsageLog, todayKey()] }));
  },

  importBundle: (bundle) => {
    const userId = get().userId;
    const subject: Subject = {
      id: makeId(),
      name: bundle.subject.name,
      color: bundle.subject.color,
      createdAt: new Date().toISOString(),
    };
    const now = new Date().toISOString();
    const notes: Note[] = bundle.notes.map((n) => ({
      id: makeId(),
      subjectId: subject.id,
      title: n.title,
      content: n.content,
      createdAt: now,
      updatedAt: now,
    }));
    const cards: Flashcard[] = bundle.cards.map((c) => ({
      id: makeId(),
      subjectId: subject.id,
      noteId: c.noteIndex !== undefined ? notes[c.noteIndex]?.id : undefined,
      question: c.question,
      answer: c.answer,
      createdAt: now,
      ...newCardScheduling(),
    }));
    set((state) => ({
      subjects: [...state.subjects, subject],
      notes: [...state.notes, ...notes],
      cards: [...state.cards, ...cards],
    }));

    if (userId) {
      supabase
        .from("subjects")
        .insert({ id: subject.id, user_id: userId, name: subject.name, color: subject.color, created_at: subject.createdAt })
        .then(({ error }) => {
          logSyncError("importBundle:subject", error);
          if (error) return;
          if (notes.length > 0) {
            supabase
              .from("notes")
              .insert(
                notes.map((n) => ({
                  id: n.id,
                  user_id: userId,
                  subject_id: subject.id,
                  title: n.title,
                  content: n.content,
                  created_at: n.createdAt,
                  updated_at: n.updatedAt,
                }))
              )
              .then(({ error }) => logSyncError("importBundle:notes", error));
          }
          if (cards.length > 0) {
            supabase
              .from("flashcards")
              .insert(
                cards.map((c) => ({
                  id: c.id,
                  user_id: userId,
                  subject_id: subject.id,
                  note_id: c.noteId ?? null,
                  question: c.question,
                  answer: c.answer,
                  created_at: c.createdAt,
                  interval: c.interval,
                  repetition: c.repetition,
                  ease_factor: c.easeFactor,
                  due_date: c.dueDate,
                }))
              )
              .then(({ error }) => logSyncError("importBundle:cards", error));
          }
        });
    }
    return subject;
  },
}));
