"use client";

import { useEffect, useState } from "react";
import { CalendarDays, Clock, Flame, Layers } from "lucide-react";
import { useRevisionStore } from "@/lib/store";
import {
  currentStreak,
  formatMinutes,
  last7Days,
  masteredCount,
  secondsByDay,
  secondsBySubject,
  secondsThisWeek,
  totalSeconds,
} from "@/lib/stats";
import StatTile from "@/components/StatTile";
import WeekChart from "@/components/WeekChart";
import SubjectTimeChart from "@/components/SubjectTimeChart";

export default function StatsPage() {
  const subjects = useRevisionStore((s) => s.subjects);
  const cards = useRevisionStore((s) => s.cards);
  const studySessions = useRevisionStore((s) => s.studySessions);
  const reviewLog = useRevisionStore((s) => s.reviewLog);

  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  if (!mounted) return null;

  const days = last7Days();
  const daySeconds = secondsByDay(studySessions, days);
  const bySubject = secondsBySubject(studySessions, subjects);
  const activeDays = new Set([...studySessions.map((s) => s.date), ...reviewLog]);
  const streak = currentStreak(activeDays);
  const mastered = masteredCount(cards);

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-xl font-semibold text-slate-900 dark:text-white">Statistiques</h1>

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <StatTile label="Temps total" value={formatMinutes(totalSeconds(studySessions))} icon={Clock} />
        <StatTile label="Cette semaine" value={formatMinutes(secondsThisWeek(studySessions))} icon={CalendarDays} />
        <StatTile label="Série actuelle" value={`${streak} j`} icon={Flame} />
        <StatTile label="Cartes maîtrisées" value={`${mastered} / ${cards.length}`} icon={Layers} />
      </div>

      <WeekChart days={days} seconds={daySeconds} />
      <SubjectTimeChart data={bySubject} />
    </div>
  );
}
