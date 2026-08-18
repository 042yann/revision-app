"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useRevisionStore } from "@/lib/store";
import { getDueCards } from "@/lib/srs";
import { ReviewQuality } from "@/lib/types";
import { COLOR_STYLES } from "@/lib/colors";
import Button from "./Button";

export default function ReviewSession() {
  const searchParams = useSearchParams();
  const subjectId = searchParams.get("subject") ?? undefined;

  const cards = useRevisionStore((s) => s.cards);
  const subjects = useRevisionStore((s) => s.subjects);
  const reviewCard = useRevisionStore((s) => s.reviewCard);

  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  // Snapshot des cartes dues au chargement de la session : la liste ne
  // bouge pas sous les pieds de l'utilisateur pendant qu'il révise.
  const [queue, setQueue] = useState<string[] | null>(null);
  useEffect(() => {
    if (mounted && queue === null) {
      setQueue(getDueCards(cards, subjectId).map((c) => c.id));
    }
  }, [mounted, queue, cards, subjectId]);

  const [index, setIndex] = useState(0);
  const [showAnswer, setShowAnswer] = useState(false);
  const [reviewedCount, setReviewedCount] = useState(0);

  if (!mounted || queue === null) return null;

  const subject = subjectId ? subjects.find((s) => s.id === subjectId) : undefined;
  const currentId = queue[index];
  const currentCard = currentId ? cards.find((c) => c.id === currentId) : undefined;

  function handleAnswer(quality: ReviewQuality) {
    if (!currentCard) return;
    reviewCard(currentCard.id, quality);
    setReviewedCount((n) => n + 1);
    setShowAnswer(false);
    setIndex((i) => i + 1);
  }

  if (!currentCard) {
    return (
      <div className="mx-auto flex max-w-md flex-col items-center gap-3 rounded-xl border border-slate-200 bg-white p-8 text-center dark:border-slate-800 dark:bg-slate-900">
        <p className="text-2xl">🎉</p>
        <h1 className="text-lg font-semibold text-slate-900 dark:text-white">
          {reviewedCount > 0 ? "Session terminée !" : "Rien à réviser ici"}
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          {reviewedCount > 0
            ? `Tu as révisé ${reviewedCount} carte${reviewedCount > 1 ? "s" : ""}. Reviens demain pour la suite.`
            : "Ajoute des flashcards ou reviens quand il y en aura à réviser."}
        </p>
        <Link href={subject ? `/subjects/${subject.id}` : "/"}>
          <Button>{subject ? "Retour à la matière" : "Retour au tableau de bord"}</Button>
        </Link>
      </div>
    );
  }

  const cardSubject = subjects.find((s) => s.id === currentCard.subjectId);
  const style = cardSubject ? COLOR_STYLES[cardSubject.color] : undefined;

  return (
    <div className="mx-auto flex max-w-xl flex-col gap-4">
      <div className="flex items-center justify-between text-sm text-slate-500 dark:text-slate-400">
        <span>
          Carte {index + 1} / {queue.length}
        </span>
        {cardSubject && style && (
          <span className={`flex items-center gap-1.5 rounded-full px-2 py-0.5 ${style.bg} ${style.text}`}>
            <span className={`h-1.5 w-1.5 rounded-full ${style.dot}`} />
            {cardSubject.name}
          </span>
        )}
      </div>

      <div className="flex min-h-56 flex-col items-center justify-center gap-4 rounded-2xl border border-slate-200 bg-white p-8 text-center dark:border-slate-800 dark:bg-slate-900">
        <p className="text-lg font-medium text-slate-900 dark:text-white">{currentCard.question}</p>
        {showAnswer && (
          <p className="border-t border-slate-200 pt-4 text-base text-slate-700 dark:border-slate-800 dark:text-slate-300">
            {currentCard.answer}
          </p>
        )}
      </div>

      {!showAnswer ? (
        <Button onClick={() => setShowAnswer(true)}>Afficher la réponse</Button>
      ) : (
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          <Button variant="danger" onClick={() => handleAnswer(0)}>
            Encore
          </Button>
          <Button variant="secondary" onClick={() => handleAnswer(3)}>
            Difficile
          </Button>
          <Button variant="secondary" onClick={() => handleAnswer(4)}>
            Bien
          </Button>
          <Button onClick={() => handleAnswer(5)}>Facile</Button>
        </div>
      )}
    </div>
  );
}
