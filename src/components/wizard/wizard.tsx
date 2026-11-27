"use client";

import { useEffect, useReducer, useState } from "react";
import { BrandMark } from "@/components/brand-mark";
import { onLocked } from "@/lib/lock";
import { AccessGate } from "./access-gate";
import { BuildStep } from "./build-step";
import { ConnectionNotice } from "./connection-notice";
import { CourseDialog } from "./course-dialog";
import { DescribeStep } from "./describe-step";
import { PlanStep } from "./plan-step";
import { QuestionsStep } from "./questions-step";
import { SpecStep } from "./spec-step";
import {
  answersFrom,
  currentQuestions,
  currentSpec,
  initialState,
  reachable,
  type WizardState,
  wizardReducer,
} from "./state";
import { Stepper } from "./stepper";

const STORAGE_KEY = "sdd-workshop:v1";
const ACCESS_KEY = "sdd-workshop:access";

type Access = "checking" | "locked" | "unlocked";

function load(): WizardState | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const saved = JSON.parse(raw);
    return {
      ...initialState,
      specIdea: saved.idea ?? "",
      questionsIdea: saved.idea ?? "",
      ...saved,
    };
  } catch {
    return null;
  }
}

function rememberAccess(unlocked: boolean) {
  try {
    if (unlocked) localStorage.setItem(ACCESS_KEY, "1");
    else localStorage.removeItem(ACCESS_KEY);
  } catch {}
}

function appNameFrom(spec: string) {
  const title = spec.split("\n")[0] ?? "";
  return title
    .replace(/^#\s*/, "")
    .replace(/:\s*Spec\s*$/i, "")
    .trim();
}

export function Wizard() {
  const [state, dispatch] = useReducer(wizardReducer, initialState);
  const [hydrated, setHydrated] = useState(false);
  const [access, setAccess] = useState<Access>("checking");

  useEffect(() => {
    const saved = load();
    if (saved) dispatch({ type: "restore", state: saved });
    setHydrated(true);

    let remembered = false;
    try {
      remembered = localStorage.getItem(ACCESS_KEY) === "1";
    } catch {}
    if (remembered) setAccess("unlocked");

    fetch("/api/access", { cache: "no-store" })
      .then((response) => response.json() as Promise<{ unlocked: boolean }>)
      .then(({ unlocked }) => {
        rememberAccess(unlocked);
        setAccess(unlocked ? "unlocked" : "locked");
      })
      .catch(() => {
        if (!remembered) setAccess("locked");
      });

    return onLocked(() => {
      rememberAccess(false);
      setAccess("locked");
    });
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {}
  }, [state, hydrated]);

  const unlocked = hydrated && access === "unlocked";

  return (
    <div className="flex h-dvh flex-col bg-background">
      <header className="shrink-0 border-b bg-background pt-[env(safe-area-inset-top)]">
        <div className="mx-auto flex max-w-6xl flex-col gap-1 px-4 py-3 sm:flex-row sm:items-center sm:gap-8 sm:px-6">
          <div className="flex items-center justify-between gap-3 sm:contents">
            <BrandMark />
            {unlocked && (
              <div className="sm:order-last">
                <CourseDialog
                  appName={appNameFrom(currentSpec(state))}
                  spec={currentSpec(state)}
                />
              </div>
            )}
          </div>
          {unlocked && (
            <Stepper
              current={state.step}
              canVisit={(step) => reachable(state, step)}
              onVisit={(step) => dispatch({ type: "goto", step })}
            />
          )}
        </div>
      </header>
      {hydrated && <ConnectionNotice />}

      {hydrated && access === "locked" && (
        <AccessGate
          onUnlocked={() => {
            rememberAccess(true);
            setAccess("unlocked");
          }}
        />
      )}

      {unlocked && (
        <div
          key={state.step}
          className="flex min-h-0 flex-1 flex-col motion-safe:animate-in motion-safe:fade-in motion-safe:duration-200"
        >
          {state.step === "describe" && (
            <DescribeStep
              idea={state.idea}
              onIdeaChange={(idea) => dispatch({ type: "setIdea", idea })}
              onQuestions={(questions, idea) =>
                dispatch({ type: "questionsReady", questions, idea })
              }
              onKeepQuestions={
                currentQuestions(state).length > 0
                  ? () => dispatch({ type: "goto", step: "questions" })
                  : undefined
              }
            />
          )}
          {state.step === "questions" && (
            <QuestionsStep
              questions={state.questions}
              index={state.questionIndex}
              choices={state.choices}
              others={state.others}
              onIndex={(index) => dispatch({ type: "showQuestion", index })}
              onChoose={(id, value) => dispatch({ type: "choose", id, value })}
              onOther={(id, text) => dispatch({ type: "other", id, text })}
              onBack={() => dispatch({ type: "goto", step: "describe" })}
              onContinue={() => dispatch({ type: "writeSpec" })}
            />
          )}
          {state.step === "spec" && (
            <SpecStep
              idea={state.idea}
              answers={answersFrom(state)}
              spec={state.spec}
              onSpec={(spec) => dispatch({ type: "specDone", spec })}
              onBack={() => dispatch({ type: "goto", step: "questions" })}
              onApprove={() => dispatch({ type: "goto", step: "plan" })}
            />
          )}
          {state.step === "plan" && (
            <PlanStep
              spec={state.spec}
              plan={state.plan}
              tasks={state.tasks}
              buildError={state.buildError}
              onPlan={(plan, tasks) =>
                dispatch({ type: "planDone", plan, tasks })
              }
              onBack={() => dispatch({ type: "goto", step: "spec" })}
              onBuild={() =>
                dispatch({
                  type: "buildRequested",
                  buildId: `build-${crypto.randomUUID().slice(0, 13)}`,
                })
              }
              onViewBuild={
                state.buildId
                  ? () => dispatch({ type: "goto", step: "build" })
                  : undefined
              }
            />
          )}
          {state.step === "build" && state.buildId && (
            <BuildStep
              key={state.buildId}
              buildId={state.buildId}
              confirmed={state.buildConfirmed}
              startedAt={state.buildStartedAt}
              spec={state.spec}
              plan={state.plan}
              tasks={state.tasks}
              onConfirmed={() => dispatch({ type: "buildConfirmed" })}
              onRejected={(error) => dispatch({ type: "buildRejected", error })}
              onRebuild={() =>
                dispatch({
                  type: "buildRequested",
                  buildId: `build-${crypto.randomUUID().slice(0, 13)}`,
                })
              }
              onStartOver={() => dispatch({ type: "reset" })}
            />
          )}
        </div>
      )}
    </div>
  );
}
