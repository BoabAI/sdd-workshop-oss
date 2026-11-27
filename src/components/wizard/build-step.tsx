"use client";

import { useEffect, useEffectEvent, useReducer, useState } from "react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button, buttonVariants } from "@/components/ui/button";
import { celebrate } from "@/lib/celebrate";
import { reportLocked } from "@/lib/lock";
import { HttpError, waitForOnline, withRetry } from "@/lib/retry";
import type { BuildEvent, TaskItem } from "@/lib/schemas";
import { parseTasks, splitTaskText } from "@/lib/tasks";
import { cn } from "@/lib/utils";
import { BuildOverlay } from "./build-overlay";
import { Markdown } from "./markdown";
import { Screen, ScreenFooter } from "./screen";
import { BuildStrip } from "./task-chapter";
import { TaskList } from "./task-list";

type Stage = "starting" | "installing" | "building" | "done" | "failed";
type Tab = "preview" | "tasks" | "spec";

const TAB_LABEL: Record<Tab, string> = {
  preview: "Your app",
  tasks: "Tasks",
  spec: "Spec",
};

type BuildView = {
  stage: Stage;
  tasks: TaskItem[];
  phase: string | null;
  coding: boolean;
  previewUrl: string | null;
  result: { ok: boolean; seconds: number; cost: number | null } | null;
  error: string | null;
  gone: boolean;
};

function buildReducer(
  view: BuildView,
  event: BuildEvent | { type: "reset" },
): BuildView {
  switch (event.type) {
    case "reset":
      return { ...view, phase: null, coding: false, error: null };
    case "stage":
      return { ...view, stage: event.stage, error: null };
    case "tasks":
      return { ...view, tasks: event.tasks };
    case "activity":
      return { ...view, phase: event.text };
    case "coding":
      return view.coding ? view : { ...view, coding: true };
    case "preview":
      return { ...view, previewUrl: event.url };
    case "result":
      return { ...view, result: event };
    case "error":
      return event.fatal
        ? { ...view, gone: true, error: null }
        : { ...view, error: event.message };
    case "locked":
    case "end":
      return view;
  }
}

const STAGE_TEXT: Record<Stage, string> = {
  starting: "The build machine starts…",
  installing: "The build machine prepares your project…",
  building: "The builder makes your app…",
  done: "Your app is ready",
  failed: "The build stopped before the end",
};

function formatSeconds(seconds: number) {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

function useElapsed(since: number | null, running: boolean) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!running) return;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [running]);
  return since ? Math.max(0, Math.round((now - since) / 1000)) : 0;
}

function useStartBuild({
  buildId,
  confirmed,
  request,
  onConfirmed,
  onRejected,
}: {
  buildId: string;
  confirmed: boolean;
  request: { spec: string; plan: string; tasks: string };
  onConfirmed: () => void;
  onRejected: (error: string) => void;
}) {
  const [slow, setSlow] = useState(false);
  const send = useEffectEvent(async (signal: AbortSignal) => {
    try {
      await withRetry(
        async () => {
          const response = await fetch("/api/build", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              id: buildId.replace(/^build-/, ""),
              spec: request.spec,
              plan: request.plan,
              tasks: request.tasks,
            }),
            signal,
          });
          const result = (await response.json().catch(() => ({}))) as {
            error?: string;
          };
          if (!response.ok) {
            throw new HttpError(
              response.status,
              result.error ?? "The build did not start. Try again.",
            );
          }
        },
        { attempts: 8, signal, onRetry: () => setSlow(true) },
      );
      onConfirmed();
    } catch (error) {
      if (signal.aborted) return;
      if (error instanceof HttpError && error.status === 401) {
        reportLocked();
        return;
      }
      onRejected(
        error instanceof HttpError
          ? error.message
          : "The server did not reply. Check your connection and try again.",
      );
    }
  });

  useEffect(() => {
    if (confirmed) return;
    const controller = new AbortController();
    send(controller.signal);
    return () => controller.abort();
  }, [confirmed]);

  return slow;
}

function useBuildEvents(
  buildId: string,
  enabled: boolean,
  onEvent: (event: BuildEvent) => void,
) {
  const handle = useEffectEvent(onEvent);

  useEffect(() => {
    if (!enabled) return;
    let source: EventSource | null = null;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let lastId = "0";
    let attempt = 0;
    let ended = false;

    const connect = () => {
      source = new EventSource(`/api/build/${buildId}/events?offset=${lastId}`);
      source.onmessage = (message) => {
        attempt = 0;
        if (message.lastEventId) lastId = message.lastEventId;
        const event = JSON.parse(message.data) as BuildEvent;
        handle(event);
        if (event.type === "end") {
          ended = true;
          source?.close();
        }
      };
      source.onerror = () => {
        if (ended || source?.readyState !== EventSource.CLOSED) return;
        attempt += 1;
        timer = setTimeout(
          () => waitForOnline().then(connect),
          Math.min(1000 * 2 ** attempt, 10000),
        );
      };
    };

    const onVisible = () => {
      if (ended || document.visibilityState !== "visible") return;
      clearTimeout(timer);
      source?.close();
      waitForOnline().then(connect);
    };

    connect();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      ended = true;
      clearTimeout(timer);
      source?.close();
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [buildId, enabled]);
}

export function BuildStep({
  buildId,
  confirmed,
  startedAt,
  spec,
  plan,
  tasks,
  onConfirmed,
  onRejected,
  onRebuild,
  onStartOver,
}: {
  buildId: string;
  confirmed: boolean;
  startedAt: number | null;
  spec: string;
  plan: string;
  tasks: string;
  onConfirmed: () => void;
  onRejected: (error: string) => void;
  onRebuild: () => void;
  onStartOver: () => void;
}) {
  const initialTasks = tasks;
  const [view, dispatch] = useReducer(buildReducer, undefined, () => ({
    stage: "starting" as Stage,
    tasks: parseTasks(initialTasks),
    phase: null,
    coding: false,
    previewUrl: null,
    result: null,
    error: null,
    gone: false,
  }));
  const [tab, setTab] = useState<Tab>("tasks");
  const [tabChosen, setTabChosen] = useState(false);
  const [frameKey, setFrameKey] = useState(0);

  const slowStart = useStartBuild({
    buildId,
    confirmed,
    request: { spec, plan, tasks },
    onConfirmed,
    onRejected,
  });

  useBuildEvents(buildId, confirmed, (event) => {
    dispatch(event);
    if (event.type === "preview" && !tabChosen) setTab("preview");
    if (event.type === "error" && event.fatal) setTab("preview");
    if (event.type === "result" && event.ok) celebrate(buildId);
    if (event.type === "locked") reportLocked();
  });

  const finished =
    view.stage === "done" || view.stage === "failed" || view.gone;
  const stopped =
    view.gone || view.stage === "failed" || view.result?.ok === false;
  const previewUrl = view.gone ? null : view.previewUrl;
  const elapsed = useElapsed(startedAt, !finished);
  const doneCount = view.tasks.filter((t) => t.done).length;
  const total = view.tasks.length;
  const activeId = finished ? undefined : view.tasks.find((t) => !t.done)?.id;
  const activeTask = view.tasks.find((t) => t.id === activeId);
  const activity =
    view.stage === "starting" || view.stage === "installing"
      ? "The build machine starts"
      : !view.coding && doneCount === 0
        ? (view.phase ?? "The builder reads your spec")
        : activeTask
          ? splitTaskText(activeTask.text).title
          : "The builder does a final check";
  const status = view.gone
    ? "The build machine is off."
    : view.result
      ? view.result.ok
        ? `All tasks are done and checked against your spec.${view.result.cost !== null ? ` Cost: about $${view.result.cost.toFixed(2)} USD.` : ""}`
        : "The builder stopped before all tasks were done."
      : view.stage === "failed"
        ? "The builder stopped before all tasks were done."
        : !confirmed && slowStart
          ? "The connection is slow. The build start continues…"
          : view.stage === "starting" || view.stage === "installing"
            ? "The build machine starts. This takes about 20 seconds…"
            : !view.coding && doneCount === 0
              ? `${activity}…`
              : activeTask
                ? `Current task: ${activity}`
                : `${activity}…`;
  const time = formatSeconds(view.result ? view.result.seconds : elapsed);

  function choose(next: Tab) {
    setTab(next);
    setTabChosen(true);
  }

  return (
    <Screen>
      <div className="shrink-0 border-b">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <h1 className="sr-only">
            {view.gone ? "The build machine is off" : STAGE_TEXT[view.stage]}
          </h1>
          <BuildStrip
            tasks={view.tasks}
            activeId={finished ? undefined : activeId}
            done={doneCount}
            total={total}
            time={time}
            status={status}
          />
          <div
            role="tablist"
            aria-label="Build view"
            className="mb-2 grid grid-cols-3 rounded-lg bg-muted p-1 lg:hidden"
          >
            {(["preview", "tasks", "spec"] as const).map((id) => (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={tab === id}
                onClick={() => choose(id)}
                className={cn(
                  "h-9 rounded-md text-sm font-medium text-muted-foreground transition-[background-color,color,transform] duration-150 ease-out active:scale-[0.98]",
                  tab === id && "bg-background text-foreground shadow-sm",
                )}
              >
                {id === "tasks" ? `Tasks ${doneCount}/${total}` : TAB_LABEL[id]}
              </button>
            ))}
          </div>
          {view.error && (
            <Alert variant="destructive" className="mb-2">
              <AlertDescription>{view.error}</AlertDescription>
            </Alert>
          )}
        </div>
      </div>

      <div className="relative mx-auto flex min-h-0 w-full max-w-6xl flex-1 overflow-hidden lg:grid lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)] lg:gap-6 lg:px-6 lg:py-4">
        <div
          className={cn(
            "relative min-h-0 w-full flex-1 space-y-4 overflow-y-auto overscroll-contain px-4 py-4 lg:block lg:p-0 lg:pr-1",
            tab === "preview" && "hidden",
          )}
        >
          <div
            role="tablist"
            aria-label="Side panel"
            className="sticky top-0 z-10 hidden grid-cols-2 rounded-lg bg-muted p-1 lg:grid"
          >
            {(["tasks", "spec"] as const).map((id) => (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={id === "spec" ? tab === "spec" : tab !== "spec"}
                onClick={() => choose(id)}
                className={cn(
                  "h-9 rounded-md text-sm font-medium text-muted-foreground transition-[background-color,color,transform] duration-150 ease-out active:scale-[0.98]",
                  (id === "spec" ? tab === "spec" : tab !== "spec") &&
                    "bg-background text-foreground shadow-sm",
                )}
              >
                {id === "tasks" ? `Tasks ${doneCount}/${total}` : TAB_LABEL[id]}
              </button>
            ))}
          </div>
          {tab === "spec" ? (
            <article className="rounded-xl border bg-card p-4">
              <Markdown streaming={false}>{spec}</Markdown>
            </article>
          ) : (
            <TaskList tasks={view.tasks} activeId={activeId} detail="simple" />
          )}
        </div>

        <div
          className={cn(
            "min-h-0 w-full flex-1 p-3 lg:flex lg:p-0",
            tab !== "preview" && "hidden",
          )}
        >
          <div className="relative flex h-full w-full overflow-hidden rounded-xl border bg-muted/40">
            {previewUrl ? (
              <iframe
                key={frameKey}
                src={previewUrl}
                title="Live preview of your app"
                sandbox="allow-scripts allow-same-origin allow-forms allow-modals allow-popups"
                allow="clipboard-write"
                referrerPolicy="no-referrer"
                className="h-full w-full bg-white"
              />
            ) : (
              <div className="grid flex-1 place-items-center p-6 text-center">
                {stopped ? (
                  <div className="max-w-xs space-y-4">
                    <p className="text-sm text-muted-foreground">
                      {view.gone
                        ? "The build machine is off. Each machine stays on for 45 minutes only. Your spec and plan are safe."
                        : "The build stopped before your app started. Your spec and plan are safe."}
                    </p>
                    <Button
                      size="lg"
                      className="h-12 px-6 text-base"
                      onClick={onRebuild}
                    >
                      Build again
                    </Button>
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground">
                    Your app shows here when it starts. This usually takes 20
                    seconds.
                  </p>
                )}
              </div>
            )}
            <BuildOverlay
              active={!finished && !view.result}
              spot={doneCount}
              label={activity}
            />
          </div>
        </div>
      </div>

      <ScreenFooter width="wide">
        <Button
          variant="outline"
          size="lg"
          className="h-12 px-4 text-base"
          onClick={onStartOver}
        >
          New idea
        </Button>
        {previewUrl && stopped && (
          <Button
            size="lg"
            className="ml-auto h-12 px-5 text-base"
            onClick={onRebuild}
          >
            Build again
          </Button>
        )}
        {previewUrl && !stopped && (
          <>
            <Button
              variant="ghost"
              size="lg"
              className="ml-auto h-12 px-4 text-base"
              onClick={() => setFrameKey((k) => k + 1)}
            >
              Reload
            </Button>
            <a
              href={previewUrl}
              target="_blank"
              rel="noreferrer"
              className={cn(
                buttonVariants({ size: "lg" }),
                "h-12 px-5 text-base",
              )}
            >
              Open app
            </a>
          </>
        )}
      </ScreenFooter>
    </Screen>
  );
}
