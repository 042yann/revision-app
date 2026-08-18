const BAR_AREA_HEIGHT = 120;

interface WeekChartProps {
  days: string[]; // dates ISO, du plus ancien au plus récent
  seconds: number[]; // même longueur que `days`
}

export default function WeekChart({ days, seconds }: WeekChartProps) {
  const max = Math.max(1, ...seconds);
  const todayIndex = days.length - 1;

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
      <h3 className="mb-4 text-sm font-medium text-slate-700 dark:text-slate-300">7 derniers jours</h3>

      <div className="flex items-end gap-3" style={{ height: BAR_AREA_HEIGHT }}>
        {days.map((day, i) => {
          const value = seconds[i];
          const heightPx = value === 0 ? 3 : Math.max(6, Math.round((value / max) * BAR_AREA_HEIGHT));
          const minutes = Math.round(value / 60);

          return (
            <div
              key={day}
              className="group relative flex flex-1 flex-col items-center justify-end"
              style={{ height: BAR_AREA_HEIGHT }}
            >
              <div
                role="img"
                aria-label={`${minutes} minutes le ${day}`}
                className={`w-6 rounded-t-[4px] transition-[height] ${
                  i === todayIndex ? "bg-indigo-500 dark:bg-indigo-600" : "bg-indigo-200 dark:bg-indigo-900"
                }`}
                style={{ height: heightPx }}
              />
              <div className="pointer-events-none absolute -top-8 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-md bg-slate-900 px-2 py-1 text-xs font-medium text-white opacity-0 shadow transition-opacity group-hover:opacity-100 dark:bg-slate-100 dark:text-slate-900">
                {minutes} min
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-2 flex gap-3">
        {days.map((day) => (
          <span
            key={day}
            className="flex-1 text-center text-xs capitalize text-slate-500 dark:text-slate-400"
          >
            {new Date(`${day}T00:00:00`).toLocaleDateString("fr-FR", { weekday: "short" })}
          </span>
        ))}
      </div>
    </div>
  );
}
