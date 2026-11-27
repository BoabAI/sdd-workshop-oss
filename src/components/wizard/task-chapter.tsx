import type { TaskItem } from "@/lib/schemas";
import { splitTaskText } from "@/lib/tasks";

const RING_RADIUS = 5.5;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;
const pad = (value: number) => String(value).padStart(2, "0");

export function BuildStrip({
  tasks,
  activeId,
  done,
  total,
  time,
  status,
}: {
  tasks: TaskItem[];
  activeId?: string;
  done: number;
  total: number;
  time: string;
  status: string;
}) {
  const index = tasks.findIndex((t) => t.id === activeId);
  const progress = total ? done / total : 0;

  return (
    <div className="flex items-center justify-between gap-4 py-2">
      <div className="min-w-0 flex-1" aria-live="polite">
        {index >= 0 ? (
          <p
            key={activeId}
            className="chapter-in truncate font-mono text-[0.75rem] font-semibold tracking-[0.06em] text-primary"
          >
            <span className="sr-only">Current task: </span>
            {pad(index + 1)} {splitTaskText(tasks[index].text).title}
          </p>
        ) : (
          <p
            key={status}
            className="chapter-in truncate font-mono text-[0.75rem] tracking-[0.06em] text-muted-foreground"
          >
            {status}
          </p>
        )}
      </div>
      <div className="flex shrink-0 items-center gap-2.5">
        <p className="font-mono text-[0.75rem] tracking-[0.06em] text-muted-foreground">
          <span className="font-semibold text-primary">{pad(done)}</span>/
          {pad(total)} · {time}
        </p>
        <svg
          width="14"
          height="14"
          viewBox="0 0 14 14"
          role="img"
          aria-label={`${done} of ${total} tasks done`}
          className="shrink-0"
        >
          <circle
            cx="7"
            cy="7"
            r={RING_RADIUS}
            fill="none"
            stroke="var(--border)"
            strokeWidth="1.5"
          />
          <circle
            cx="7"
            cy="7"
            r={RING_RADIUS}
            fill="none"
            stroke="var(--primary)"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeDasharray={RING_CIRCUMFERENCE}
            strokeDashoffset={RING_CIRCUMFERENCE * (1 - progress)}
            transform="rotate(-90 7 7)"
            className="transition-[stroke-dashoffset] duration-500 ease-out-expo motion-reduce:transition-none"
          />
        </svg>
      </div>
    </div>
  );
}
