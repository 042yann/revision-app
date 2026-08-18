import { LucideIcon } from "lucide-react";

interface StatTileProps {
  label: string;
  value: string;
  icon?: LucideIcon;
}

export default function StatTile({ label, value, icon: Icon }: StatTileProps) {
  return (
    <div className="flex flex-col gap-1 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
      <div className="flex items-center gap-1.5 text-sm text-slate-500 dark:text-slate-400">
        {Icon && <Icon className="h-4 w-4" />}
        {label}
      </div>
      <span className="text-2xl font-semibold text-slate-900 dark:text-white">{value}</span>
    </div>
  );
}
