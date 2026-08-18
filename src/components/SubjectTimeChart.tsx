import { COLOR_STYLES } from "@/lib/colors";
import { SubjectSeconds, formatMinutes } from "@/lib/stats";

export default function SubjectTimeChart({ data }: { data: SubjectSeconds[] }) {
  const max = Math.max(1, ...data.map((d) => d.seconds));

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
      <h3 className="mb-4 text-sm font-medium text-slate-700 dark:text-slate-300">Temps par matière</h3>
      {data.length === 0 ? (
        <p className="text-sm text-slate-400 dark:text-slate-500">
          Aucune session enregistrée pour l'instant. Lance un Pomodoro pour commencer à suivre ton temps d'étude.
        </p>
      ) : (
        <ul className="flex flex-col gap-3">
          {data.map(({ subject, seconds }) => {
            const style = COLOR_STYLES[subject.color];
            const widthPct = Math.max(4, (seconds / max) * 100);
            return (
              <li key={subject.id} className="flex items-center gap-3">
                <span className="w-24 shrink-0 truncate text-sm text-slate-700 dark:text-slate-300">
                  {subject.name}
                </span>
                <div className="h-3 flex-1">
                  <div className={`h-3 rounded-r-[4px] ${style.bar}`} style={{ width: `${widthPct}%` }} />
                </div>
                <span className="w-14 shrink-0 text-right text-sm tabular-nums text-slate-500 dark:text-slate-400">
                  {formatMinutes(seconds)}
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
