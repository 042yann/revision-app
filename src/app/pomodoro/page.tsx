import PomodoroTimer from "@/components/PomodoroTimer";

export default function PomodoroPage() {
  return (
    <div className="flex flex-col gap-6">
      <div className="text-center">
        <h1 className="text-xl font-semibold text-slate-900 dark:text-white">Minuteur Pomodoro</h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          25 minutes de travail, 5 minutes de pause. Une pause longue toutes les 4 sessions.
        </p>
      </div>
      <PomodoroTimer />
    </div>
  );
}
