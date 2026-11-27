import { cn } from "@/lib/utils";
import { STEPS, type Step } from "./state";

export function Stepper({
  current,
  canVisit,
  onVisit,
}: {
  current: Step;
  canVisit: (step: Step) => boolean;
  onVisit: (step: Step) => void;
}) {
  const currentIndex = STEPS.findIndex((s) => s.id === current);
  return (
    <nav aria-label="Progress" className="min-w-0 flex-1">
      <p className="text-sm sm:hidden">
        <span className="text-muted-foreground tabular-nums">
          Step {currentIndex + 1} of {STEPS.length} ·{" "}
        </span>
        <span className="font-medium">{STEPS[currentIndex].label}</span>
      </p>
      <ol className="flex gap-1 sm:items-center sm:gap-2">
        {STEPS.map((step, index) => {
          const isCurrent = index === currentIndex;
          const visitable = !isCurrent && canVisit(step.id);
          const reached = index <= currentIndex || visitable;
          return (
            <li key={step.id} className="flex flex-1 items-center gap-2">
              <button
                type="button"
                disabled={!visitable}
                onClick={() => onVisit(step.id)}
                aria-current={isCurrent ? "step" : undefined}
                aria-label={`${step.label}${visitable ? ": go to this step" : ""}`}
                className={cn(
                  "group flex min-w-0 flex-1 items-center gap-2 rounded-md py-2.5 text-sm transition-colors sm:flex-none sm:py-1",
                  visitable && "cursor-pointer",
                  isCurrent
                    ? "font-medium text-foreground"
                    : "text-muted-foreground",
                )}
              >
                <span
                  aria-hidden
                  className={cn(
                    "h-1 flex-1 rounded-full bg-border transition-colors duration-300 sm:hidden",
                    reached && "bg-primary/40",
                    index <= currentIndex && "bg-primary",
                  )}
                />
                <span
                  aria-hidden
                  className={cn(
                    "hidden size-6 shrink-0 place-items-center rounded-full border text-xs tabular-nums transition-colors sm:grid",
                    isCurrent &&
                      "border-primary bg-primary text-primary-foreground",
                    !isCurrent && reached && "border-primary text-primary",
                    visitable && "group-hover:bg-primary/10",
                  )}
                >
                  {index < currentIndex ? "✓" : index + 1}
                </span>
                <span
                  className={cn(
                    "hidden truncate sm:inline",
                    visitable &&
                      "underline-offset-4 group-hover:text-foreground group-hover:underline",
                  )}
                >
                  {step.label}
                </span>
              </button>
              {index < STEPS.length - 1 && (
                <span
                  aria-hidden
                  className="hidden h-px flex-1 bg-border sm:block"
                />
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
