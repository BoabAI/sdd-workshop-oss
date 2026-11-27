"use client";

import { useEffect, useEffectEvent } from "react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { Spinner } from "@/components/ui/spinner";
import { parseTasks, TASKS_MARKER } from "@/lib/tasks";
import { Markdown } from "./markdown";
import { Screen, ScreenBody, ScreenFooter, ScreenTitle } from "./screen";
import { TaskList } from "./task-list";
import { useDocStream } from "./use-doc-stream";

function split(text: string) {
  const [plan = "", tasks = ""] = text.split(TASKS_MARKER);
  return { plan: plan.trim(), tasks: tasks.trim() };
}

export function PlanStep({
  spec,
  plan,
  tasks,
  buildError,
  onPlan,
  onBack,
  onBuild,
  onViewBuild,
}: {
  spec: string;
  plan: string;
  tasks: string;
  buildError: string | null;
  onPlan: (plan: string, tasks: string) => void;
  onBack: () => void;
  onBuild: () => void;
  onViewBuild?: () => void;
}) {
  const { text, status, start } = useDocStream();
  const error = buildError;

  const generate = () =>
    start({ kind: "plan", spec }, (full) => {
      const parts = split(full);
      if (parseTasks(parts.tasks).length > 0) onPlan(parts.plan, parts.tasks);
    });
  const generateIfMissing = useEffectEvent(() => {
    if (!tasks) generate();
  });

  useEffect(() => {
    generateIfMissing();
  }, []);

  const streaming = status === "streaming" || status === "reconnecting";
  const live = tasks ? { plan, tasks } : split(text);
  const taskItems = parseTasks(live.tasks);
  const incomplete = status === "done" && !tasks;

  function build() {
    onBuild();
  }

  return (
    <Screen>
      <ScreenBody>
        <div className="space-y-6">
          <ScreenTitle
            title="The build plan"
            description="The plan divides your spec into small tasks. Each task shows the requirements (FR) that it completes. The builder marks each task when it is done."
          />

          {status === "reconnecting" && (
            <p className="text-sm text-muted-foreground" aria-live="polite">
              The connection stopped. The app tries again…
            </p>
          )}

          {streaming && taskItems.length === 0 && (
            <p
              className="flex items-center gap-2 text-muted-foreground"
              aria-live="polite"
            >
              <Spinner />
              {live.plan
                ? "The app divides the spec into tasks…"
                : "The app writes the plan. This usually takes 30 seconds."}
            </p>
          )}

          {taskItems.length > 0 && <TaskList tasks={taskItems} />}

          {live.plan && (
            <Collapsible className="rounded-xl border bg-card">
              <CollapsibleTrigger className="flex min-h-12 w-full items-center justify-between px-4 py-3 text-left font-medium sm:px-5">
                Technical plan (optional)
                <span aria-hidden className="text-muted-foreground">
                  ▾
                </span>
              </CollapsibleTrigger>
              <CollapsibleContent className="border-t px-4 py-4 sm:px-5">
                <Markdown streaming={streaming && !live.tasks}>
                  {live.plan}
                </Markdown>
              </CollapsibleContent>
            </Collapsible>
          )}

          {(status === "error" || incomplete) && (
            <Alert variant="destructive">
              <AlertDescription className="flex flex-wrap items-center justify-between gap-3">
                The plan is not complete.
                <Button variant="outline" onClick={generate}>
                  Try again
                </Button>
              </AlertDescription>
            </Alert>
          )}

          {error && (
            <Alert variant="destructive">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}
        </div>
      </ScreenBody>

      <ScreenFooter>
        <Button
          variant="outline"
          size="lg"
          className="h-12 px-5 text-base"
          onClick={onBack}
          disabled={streaming}
        >
          Back
        </Button>
        {onViewBuild ? (
          <Button
            size="lg"
            className="h-12 flex-1 text-base sm:ml-auto sm:flex-none sm:px-6"
            onClick={onViewBuild}
          >
            Show your build
          </Button>
        ) : (
          <Button
            size="lg"
            className="h-12 flex-1 text-base sm:ml-auto sm:flex-none sm:px-6"
            disabled={!tasks || streaming}
            onClick={build}
          >
            Build the app
          </Button>
        )}
      </ScreenFooter>
    </Screen>
  );
}
