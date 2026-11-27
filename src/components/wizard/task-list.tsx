"use client";

import { useEffect, useRef } from "react";
import { Spinner } from "@/components/ui/spinner";
import type { TaskItem } from "@/lib/schemas";
import { splitTaskText } from "@/lib/tasks";
import { cn } from "@/lib/utils";

export function TaskList({
  tasks,
  activeId,
  detail = "full",
}: {
  tasks: TaskItem[];
  activeId?: string;
  detail?: "full" | "simple";
}) {
  const activeRef = useRef<HTMLLIElement>(null);

  useEffect(() => {
    if (activeId) {
      activeRef.current?.scrollIntoView({
        block: "nearest",
        behavior: "smooth",
      });
    }
  }, [activeId]);

  return (
    <ol className="space-y-2">
      {tasks.map((task, index) => {
        const { title: text, refs } = splitTaskText(task.text);
        const active = task.id === activeId;
        const upcoming = !task.done && !active && activeId !== undefined;
        return (
          <li
            key={task.id}
            ref={active ? activeRef : undefined}
            className={cn(
              "flex gap-3 rounded-xl border px-3 py-3 transition-[background-color,border-color,opacity] duration-300",
              task.done && "border-transparent bg-muted/60",
              active && "border-primary bg-primary/5",
              upcoming && "opacity-60",
            )}
          >
            <span
              aria-hidden
              className={cn(
                "mt-0.5 grid size-6 shrink-0 place-items-center rounded-full border text-xs tabular-nums transition-colors duration-300",
                task.done &&
                  "border-primary bg-primary text-primary-foreground",
                active && "border-primary text-primary",
              )}
            >
              {task.done ? (
                <span className="motion-safe:animate-in motion-safe:fade-in motion-safe:zoom-in-90 motion-safe:duration-200">
                  ✓
                </span>
              ) : active ? (
                <Spinner className="size-3.5" />
              ) : (
                index + 1
              )}
            </span>
            <div className="min-w-0 flex-1">
              {active && (
                <p className="mb-0.5 text-xs font-medium text-primary">
                  Current task
                </p>
              )}
              <p
                className={cn(
                  "text-sm leading-snug",
                  task.done && "text-muted-foreground",
                  active && "font-medium",
                )}
              >
                <span className="sr-only">
                  {task.done ? "Done: " : active ? "Current task: " : "Next: "}
                </span>
                {text}
              </p>
              {detail === "full" && (
                <p className="mt-0.5 font-mono text-[11px] text-muted-foreground">
                  {task.id}
                  {refs ? ` · ${refs}` : ""}
                </p>
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
