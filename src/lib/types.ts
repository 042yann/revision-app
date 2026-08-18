export type SubjectColor =
  | "rose"
  | "amber"
  | "emerald"
  | "sky"
  | "violet"
  | "orange";

export interface Subject {
  id: string;
  name: string;
  color: SubjectColor;
  createdAt: string; // ISO datetime
}

export interface Note {
  id: string;
  subjectId: string;
  title: string;
  /**
   * Contenu Markdown. Les passages entre {{ }} sont traités comme des
   * "trous" en mode révision (ex : la capitale de la France est {{Paris}}).
   */
  content: string;
  createdAt: string;
  updatedAt: string;
}

export interface Flashcard {
  id: string;
  subjectId: string;
  noteId?: string;
  question: string;
  answer: string;
  createdAt: string;
  // -- Champs de l'algorithme de répétition espacée (SM-2) --
  interval: number; // en jours
  repetition: number; // nombre de révisions réussies d'affilée
  easeFactor: number; // facilité (>= 1.3)
  dueDate: string; // date ISO (YYYY-MM-DD) de la prochaine révision
}

/** Qualité de la réponse donnée par l'utilisateur pendant une révision. */
export type ReviewQuality = 0 | 3 | 4 | 5; // Encore / Difficile / Bien / Facile

export interface Exam {
  id: string;
  subjectId: string;
  title: string;
  date: string; // ISO date (YYYY-MM-DD)
  createdAt: string;
}

export interface StudySession {
  id: string;
  subjectId?: string; // absent = session non liée à une matière
  date: string; // ISO date (YYYY-MM-DD), jour de la session
  durationSeconds: number;
  createdAt: string; // ISO datetime
}

/** Une question à choix multiples générée par l'IA à partir d'une fiche. */
export interface QuizQuestion {
  question: string;
  options: string[];
  correctIndex: number;
}

export interface ChatTurn {
  role: "user" | "assistant";
  content: string;
}
