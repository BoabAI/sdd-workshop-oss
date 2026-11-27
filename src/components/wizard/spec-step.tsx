"use client";

import { useEffect, useEffectEvent } from "react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import type { Answer } from "@/lib/schemas";
import { Markdown } from "./markdown";
import { Screen, ScreenBody, ScreenFooter, ScreenTitle } from "./screen";
import { useDocStream } from "./use-doc-stream";

export function SpecStep({
  idea,
  answers,
  spec,
  onSpec,
  onBack,
  onApprove,
}: {
  idea: string;
  answers: Answer[];
  spec: string;
  onSpec: (spec: string) => void;
  onBack: () => void;
  onApprove: () => void;
}) {
  const { text, status, start } = useDocStream();

  const generate = () => start({ kind: "spec", idea, answers }, onSpec);
  const generateIfMissing = useEffectEvent(() => {
    if (!spec) generate();
  });

  useEffect(() => {
    generateIfMissing();
  }, []);

  const shown = spec || text;
  const streaming = status === "streaming" || status === "reconnecting";

  return (
    <Screen>
      <ScreenBody>
        <div className="space-y-6">
          <ScreenTitle
            title="Your spec"
            description="The spec tells what the app must do, not how. The builder checks all work against this spec."
          />

          {status === "reconnecting" && (
            <p className="text-sm text-muted-foreground" aria-live="polite">
              The connection stopped. The app tries again…
            </p>
          )}

          {streaming && !text && (
            <p
              className="flex items-center gap-2 text-muted-foreground"
              aria-live="polite"
            >
              <Spinner /> The app writes your spec. This usually takes 20
              seconds.
            </p>
          )}

          {shown && (
            <article className="rounded-xl border bg-card p-4 sm:p-8">
              <Markdown streaming={streaming}>{shown}</Markdown>
            </article>
          )}

          {status === "error" && (
            <Alert variant="destructive">
              <AlertDescription className="flex flex-wrap items-center justify-between gap-3">
                The spec is not complete.
                <Button variant="outline" onClick={generate}>
                  Try again
                </Button>
              </AlertDescription>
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
        <Button
          size="lg"
          className="h-12 flex-1 text-base sm:ml-auto sm:flex-none sm:px-6"
          disabled={!spec || streaming}
          onClick={onApprove}
        >
          {streaming ? (
            <>
              <Spinner /> Writing…
            </>
          ) : (
            "Approve the spec"
          )}
        </Button>
      </ScreenFooter>
    </Screen>
  );
}
