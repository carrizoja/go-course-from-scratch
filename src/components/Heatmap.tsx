import { useState } from 'react';

interface Day {
  date: string;
  count: number;
}

interface Props {
  days: Day[];
  weekly: { weekStart: string; count: number }[];
}

const LEVEL_CLASSES = [
  'bg-slate-200 dark:bg-slate-800',
  'bg-sky-200 dark:bg-sky-900',
  'bg-sky-400 dark:bg-sky-700',
  'bg-sky-600 dark:bg-sky-500',
  'bg-brand',
];

function levelFor(count: number): number {
  if (count <= 0) return 0;
  if (count <= 2) return 1;
  if (count <= 5) return 2;
  if (count <= 9) return 3;
  return 4;
}

export default function Heatmap({ days, weekly }: Props) {
  const [selected, setSelected] = useState<Day | null>(null);

  return (
    <div>
      <div
        className="grid grid-flow-col grid-rows-7 gap-1"
        role="group"
        aria-label="Activity heatmap for the last 26 weeks"
        data-testid="heatmap"
      >
        {days.map((day) => (
          <button
            key={day.date}
            type="button"
            aria-label={`${day.date}: ${day.count} ${day.count === 1 ? 'activity' : 'activities'}`}
            title={`${day.date}: ${day.count} activities`}
            onFocus={() => setSelected(day)}
            onMouseEnter={() => setSelected(day)}
            onClick={() => setSelected(day)}
            className={`h-3.5 w-3.5 rounded-sm ${LEVEL_CLASSES[levelFor(day.count)]}`}
          />
        ))}
      </div>
      <p aria-live="polite" className="mt-2 text-sm font-medium">
        {selected ? `${selected.date}: ${selected.count} activities` : 'Focus a day to see its activity count.'}
      </p>
      <details className="mt-2">
        <summary className="cursor-pointer text-sm font-medium">Weekly activity summary (text alternative)</summary>
        <ul className="mt-1 list-disc pl-5 text-sm">
          {weekly.map((w) => (
            <li key={w.weekStart}>
              Week of {w.weekStart}: {w.count} {w.count === 1 ? 'activity' : 'activities'}
            </li>
          ))}
        </ul>
      </details>
    </div>
  );
}
