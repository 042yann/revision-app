"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Coffee, Pause, Play, RotateCcw, SkipForward, Timer } from "lucide-react";
import { useRevisionStore } from "@/lib/store";
import { todayKey } from "@/lib/srs";
import { COLOR_STYLES } from "@/lib/colors";
import Button from "./Button";

type Phase = "work" | "short-break" | "long-break";

const DURATIONS: Record<Phase, number> = {
  work: 25 * 60,
  "short-break": 5 * 60,
  "long-break": 15 * 60,
};

const PHASE_LABEL: Record<Phase, string> = {
  work: "Session de travail",
  "short-break": "Pause courte",
  "long-break": "Pause longue",
};

const SESSIONS_BEFORE_LONG_BREAK = 4;

function formatTime(totalSeconds: number): string {
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export default function PomodoroTimer() {
  const subjects = useRevisionStore((s) => s.subjects);
  const studySessions = useRevisionStore((s) => s.studySessions);
  const logStudySession = useRevisionStore((s) => s.logStudySession);

  const [subjectId, setSubjectId] = useState<string>("");
  const [phase, setPhase] = useState<Phase>("work");
  const [secondsLeft, setSecondsLeft] = useState(DURATIONS.work);
  const [isRunning, setIsRunning] = useState(false);
  const [workCount, setWorkCount] = useState(0);
  const [mounted, setMounted] = useState(false);

  const endTimeRef = useRef<number | null>(null);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => setMounted(true), []);

  function completeCurrentPhase() {
    if (phase === "work") {
      logStudySession(DURATIONS.work, subjectId || undefined);
      const newCount = workCount + 1;
      setWorkCount(newCount);
      const next: Phase = newCount % SESSIONS_BEFORE_LONG_BREAK === 0 ? "long-break" : "short-break";
      setPhase(next);
      setSecondsLeft(DURATIONS[next]);
    } else {
      setPhase("work");
      setSecondsLeft(DURATIONS.work);
    }
    setIsRunning(false);
  }

  useEffect(() => {
    if (!isRunning) {
      if (intervalRef.current) clearInterval(intervalRef.current);
      return;
    }
    intervalRef.current = setInterval(() => {
      const remaining = Math.max(0, Math.round(((endTimeRef.current ?? Date.now()) - Date.now()) / 1000));
      setSecondsLeft(remaining);
      if (remaining <= 0) {
        if (intervalRef.current) clearInterval(intervalRef.current);
        completeCurrentPhase();
      }
    }, 500);
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isRunning]);

  function handleStartPause() {
    if (isRunning) {
      setIsRunning(false);
      return;
    }
    endTimeRef.current = Date.now() + secondsLeft * 1000;
    setIsRunning(true);
  }

  function handleReset() {
    setIsRunning(false);
    setSecondsLeft(DURATIONS[phase]);
  }

  function handleSkip() {
    setIsRunning(false);
    if (phase === "work") {
      const next: Phase = (workCount + 1) % SESSIONS_BEFORE_LONG_BREAK === 0 ? "long-break" : "short-break";
      setPhase(next);
      setSecondsLeft(DURATIONS[next]);
    } else {
      setPhase("work");
      setSecondsLeft(DURATIONS.work);
    }
  }

  const todaySeconds = useMemo(() => {
    if (!mounted) return 0;
    const today = todayKey();
    return studySessions.filter((s) => s.date === today).reduce((sum, s) => sum + s.durationSeconds, 0);
  }, [mounted, studySessions]);

  const subject = subjects.find((s) => s.id === subjectId);
  const style = subject ? COLOR_STYLES[subject.color] : undefined;
  const progress = 1 - secondsLeft / DURATIONS[phase];
  const filledDots =
    workCount % SESSIONS_BEFORE_LONG_BREAK === 0 && workCount > 0
      ? SESSIONS_BEFORE_LONG_BREAK
      : workCount % SESSIONS_BEFORE_LONG_BREAK;

  return (
    <div className="mx-auto flex max-w-md flex-col items-center gap-6 rounded-2xl border border-slate-200 bg-white p-8 dark:border-slate-800 dark:bg-slate-900">
      <div className="flex items-center gap-2 text-sm font-medium text-slate-500 dark:text-slate-400">
        {phase === "work" ? <Timer className="h-4 w-4" /> : <Coffee className="h-4 w-4" />}
        {PHASE_LABEL[phase]}
      </div>

      <div className="relative flex h-56 w-56 items-center justify-center">
        <svg viewBox="0 0 100 100" className="absolute h-full w-full -rotate-90">
          <circle cx="50" cy="50" r="45" fill="none" strokeWidth="6" className="stroke-slate-100 dark:stroke-slate-800" />
          <circle
            cx="50"
            cy="50"
            r="45"
            fill="none"
            strokeWidth="6"
            strokeLinecap="round"
            strokeDasharray={2 * Math.PI * 45}
            strokeDashoffset={2 * Math.PI * 45 * (1 - progress)}
            className={phase === "work" ? "stroke-indigo-500 transition-[stroke-dashoffset]" : "stroke-emerald-500 transition-[stroke-dashoffset]"}
          />
        </svg>
        <span className="text-5xl font-semibold tabular-nums text-slate-900 dark:text-white">
          {formatTime(secondsLeft)}
        </span>
      </div>

      <div className="flex gap-1.5">
        {Array.from({ length: SESSIONS_BEFORE_LONG_BREAK }).map((_, i) => (
          <span
            key={i}
            className={`h-2 w-2 rounded-full ${i < filledDots ? "bg-indigo-500" : "bg-slate-200 dark:bg-slate-700"}`}
          />
        ))}
      </div>

      <div className="w-full">
        <label className="mb-1 block text-center text-sm font-medium text-slate-700 dark:text-slate-300">
          Matière (optionnel)
        </label>
        <select
          value={subjectId}
          onChange={(e) => setSubjectId(e.target.value)}
          disabled={isRunning}
          className={`w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-200 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 ${style?.text ?? ""}`}
        >
          <option value="">Aucune matière</option>
          {subjects.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
      </div>

      <div className="flex items-center gap-2">
        <Button variant="secondary" onClick={handleReset} aria-label="Réinitialiser">
          <RotateCcw className="h-4 w-4" />
        </Button>
        <Button onClick={handleStartPause} className="w-32">
          {isRunning ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
          {isRunning ? "Pause" : "Démarrer"}
        </Button>
        <Button variant="secondary" onClick={handleSkip} aria-label="Passer à la suite">
          <SkipForward className="h-4 w-4" />
        </Button>
      </div>

      <p className="text-sm text-slate-500 dark:text-slate-400">
        {mounted ? `${Math.round(todaySeconds / 60)} min étudiées aujourd'hui` : " "}
      </p>
    </div>
  );
}
