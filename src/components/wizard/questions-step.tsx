"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import type { Question } from "@/lib/schemas";
import { cn } from "@/lib/utils";
import { GrowTextarea } from "./grow-textarea";
import { Screen, ScreenBody, ScreenFooter } from "./screen";
import { OTHER } from "./state";

export function QuestionsStep({
  questions,
  index,
  choices,
  others,
  onIndex,
  onChoose,
  onOther,
  onBack,
  onContinue,
}: {
  questions: Question[];
  index: number;
  choices: Record<string, string>;
  others: Record<string, string>;
  onIndex: (index: number) => void;
  onChoose: (id: string, value: string) => void;
  onOther: (id: string, text: string) => void;
  onBack: () => void;
  onContinue: () => void;
}) {
  const question = questions[Math.min(index, questions.length - 1)];
  const position = questions.indexOf(question);
  const last = position === questions.length - 1;
  const choice = choices[question.id] ?? question.recommended;
  const options = [
    ...question.options,
    { value: OTHER, label: "Other answer" },
  ];

  return (
    <Screen>
      <ScreenBody>
        <div
          key={question.id}
          className="space-y-6 motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-right-2 motion-safe:duration-200"
        >
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-3">
              <p className="text-sm text-muted-foreground tabular-nums">
                Question {position + 1} of {questions.length}
              </p>
              {!last && (
                <button
                  type="button"
                  onClick={onContinue}
                  className="text-sm text-muted-foreground underline underline-offset-4 hover:text-foreground"
                >
                  Use recommended answers
                </button>
              )}
            </div>
            <div className="flex gap-1" aria-hidden>
              {questions.map((q, i) => (
                <span
                  key={q.id}
                  className={cn(
                    "h-1 flex-1 rounded-full bg-border transition-colors duration-300",
                    i <= position && "bg-primary",
                  )}
                />
              ))}
            </div>
          </div>

          <fieldset className="space-y-5">
            <legend className="space-y-2">
              <span className="block text-xl font-semibold leading-snug text-balance sm:text-2xl">
                {question.question}
              </span>
              <span className="block text-sm text-muted-foreground">
                {question.why}
              </span>
            </legend>

            <RadioGroup
              value={choice}
              onValueChange={(value) => onChoose(question.id, String(value))}
              className="gap-2"
            >
              {options.map((option) => {
                const id = `${question.id}-${option.value}`;
                return (
                  <Label
                    key={option.value}
                    htmlFor={id}
                    className="flex min-h-14 cursor-pointer items-center gap-3 rounded-xl border bg-card px-4 py-3 text-base font-normal transition-[background-color,border-color,transform] duration-150 ease-out hover:border-foreground/30 active:scale-[0.99] has-data-checked:border-primary has-data-checked:bg-primary/5"
                  >
                    <RadioGroupItem id={id} value={option.value} />
                    <span className="flex-1 leading-snug">{option.label}</span>
                    {option.value === question.recommended && (
                      <Badge variant="secondary">Recommended</Badge>
                    )}
                  </Label>
                );
              })}
            </RadioGroup>

            {choice === OTHER && (
              <GrowTextarea
                autoFocus
                aria-label={`Your answer to: ${question.question}`}
                value={others[question.id] ?? ""}
                maxLength={200}
                onChange={(event) => onOther(question.id, event.target.value)}
                placeholder="Write your answer"
                className="min-h-12 resize-none rounded-xl px-4 py-3 text-base leading-snug"
              />
            )}
          </fieldset>
        </div>
      </ScreenBody>

      <ScreenFooter>
        <Button
          variant="outline"
          size="lg"
          className="h-12 px-5 text-base"
          onClick={() => (position === 0 ? onBack() : onIndex(position - 1))}
        >
          Back
        </Button>
        <Button
          size="lg"
          className="h-12 flex-1 text-base sm:ml-auto sm:flex-none sm:px-6"
          onClick={() => (last ? onContinue() : onIndex(position + 1))}
        >
          {last ? "Write my spec" : "Next question"}
        </Button>
      </ScreenFooter>
    </Screen>
  );
}
