"use client";

import { useState, useTransition } from "react";
import { generateQuestions } from "@/actions/questions";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { EXAMPLES } from "@/lib/examples";
import { reportLocked } from "@/lib/lock";
import { withRetry } from "@/lib/retry";
import type { Question } from "@/lib/schemas";
import { cn } from "@/lib/utils";
import { Screen, ScreenBody, ScreenFooter, ScreenTitle } from "./screen";

const MIN_LENGTH = 10;
const MAX_LENGTH = 2000;

export function DescribeStep({
  idea,
  onIdeaChange,
  onQuestions,
  onKeepQuestions,
}: {
  idea: string;
  onIdeaChange: (idea: string) => void;
  onQuestions: (questions: Question[], idea: string) => void;
  onKeepQuestions?: () => void;
}) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [slow, setSlow] = useState(false);
  const tooShort = idea.trim().length < MIN_LENGTH;

  function submit() {
    if (tooShort || pending) return;
    if (onKeepQuestions) {
      onKeepQuestions();
      return;
    }
    setError(null);
    setSlow(false);
    startTransition(async () => {
      try {
        const result = await withRetry(() => generateQuestions(idea), {
          onRetry: () => setSlow(true),
        });
        if (result.ok) {
          onQuestions(result.questions, idea);
          return;
        }
        if (result.locked) reportLocked();
        setError(result.error);
      } catch {
        setError(
          "The server did not reply. Check your connection and tap Next again. Your idea is safe.",
        );
      }
    });
  }

  return (
    <Screen>
      <ScreenBody>
        <div className="space-y-6">
          <ScreenTitle
            title="What do you want to build?"
            description="Describe your idea in your own words. Or, select an example."
          />

          <div className="grid gap-2 sm:grid-cols-3 sm:gap-3">
            {EXAMPLES.map((example) => {
              const selected = idea === example.idea;
              return (
                <button
                  key={example.id}
                  type="button"
                  disabled={pending}
                  onClick={() => onIdeaChange(example.idea)}
                  aria-pressed={selected}
                  className={cn(
                    "rounded-xl border bg-card px-4 py-3 text-left transition-[border-color,box-shadow,transform] duration-150 ease-out hover:border-foreground/30 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none active:scale-[0.98] disabled:opacity-60 sm:py-4",
                    selected && "border-primary ring-1 ring-primary",
                  )}
                >
                  <span className="block font-medium">{example.title}</span>
                  <span className="mt-0.5 block text-sm text-muted-foreground">
                    {example.blurb}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="space-y-2">
            <div className="flex items-baseline justify-between">
              <Label htmlFor="idea" className="text-base">
                Your idea
              </Label>
              <span className="text-xs text-muted-foreground tabular-nums">
                {idea.length}/{MAX_LENGTH}
              </span>
            </div>
            <Textarea
              id="idea"
              value={idea}
              maxLength={MAX_LENGTH}
              disabled={pending}
              onChange={(event) => onIdeaChange(event.target.value)}
              placeholder="For example: an app where my housemates and I log shared groceries and see who owes what."
              className="min-h-36 text-base"
            />
          </div>

          {error && (
            <Alert variant="destructive">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}
        </div>
      </ScreenBody>

      <ScreenFooter>
        <Button
          size="lg"
          disabled={tooShort || pending}
          onClick={submit}
          className="h-12 flex-1 text-base sm:ml-auto sm:flex-none sm:px-6"
        >
          {pending ? (
            <>
              <Spinner />{" "}
              {slow
                ? "The connection is slow. The app tries again…"
                : "The app writes your questions…"}
            </>
          ) : (
            "Next: answer some questions"
          )}
        </Button>
      </ScreenFooter>
    </Screen>
  );
}
