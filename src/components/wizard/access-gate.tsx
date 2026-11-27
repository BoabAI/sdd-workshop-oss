"use client";

import { REGEXP_ONLY_DIGITS } from "input-otp";
import {
  type FormEvent,
  useEffect,
  useRef,
  useState,
  useTransition,
} from "react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  InputOTP,
  InputOTPGroup,
  InputOTPSeparator,
  InputOTPSlot,
} from "@/components/ui/input-otp";
import { Label } from "@/components/ui/label";
import { Spinner } from "@/components/ui/spinner";
import { WORKSHOP_CODE_LENGTH } from "@/lib/access-code";
import { HttpError, withRetry } from "@/lib/retry";
import { Screen, ScreenBody, ScreenFooter, ScreenTitle } from "./screen";

const SLOT_CLASS = "size-12 text-xl font-medium sm:size-14 sm:text-2xl";

export function AccessGate({ onUnlocked }: { onUnlocked: () => void }) {
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const inputRef = useRef<HTMLInputElement>(null);
  const complete = code.length === WORKSHOP_CODE_LENGTH;

  useEffect(() => {
    if (error && !pending) inputRef.current?.focus();
  }, [error, pending]);

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    submit(code);
  }

  function submit(value: string) {
    if (value.length !== WORKSHOP_CODE_LENGTH || pending) return;
    setError(null);
    startTransition(async () => {
      try {
        await withRetry(async () => {
          const response = await fetch("/api/access", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ code: value }),
          });
          if (!response.ok) {
            const result = (await response.json().catch(() => ({}))) as {
              error?: string;
            };
            throw new HttpError(
              response.status,
              result.error ?? "The workshop code is not correct.",
            );
          }
        });
        onUnlocked();
      } catch (failure) {
        setCode("");
        setError(
          failure instanceof HttpError
            ? failure.message
            : "The server did not reply. Check your connection and try again.",
        );
      }
    });
  }

  return (
    <Screen>
      <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
        <ScreenBody>
          <div className="space-y-6">
            <ScreenTitle
              title="Enter the workshop code"
              description="Read the 6-digit code on the screen at the front of the room."
            />
            <div className="space-y-2">
              <Label htmlFor="workshop-code" className="text-base">
                Workshop code
              </Label>
              <InputOTP
                ref={inputRef}
                id="workshop-code"
                maxLength={WORKSHOP_CODE_LENGTH}
                pattern={REGEXP_ONLY_DIGITS}
                inputMode="numeric"
                autoComplete="off"
                autoFocus
                value={code}
                disabled={pending}
                aria-invalid={error ? true : undefined}
                onChange={(value) => {
                  setCode(value);
                  if (error && value) setError(null);
                }}
                onComplete={submit}
              >
                <InputOTPGroup>
                  <InputOTPSlot index={0} className={SLOT_CLASS} />
                  <InputOTPSlot index={1} className={SLOT_CLASS} />
                  <InputOTPSlot index={2} className={SLOT_CLASS} />
                </InputOTPGroup>
                <InputOTPSeparator />
                <InputOTPGroup>
                  <InputOTPSlot index={3} className={SLOT_CLASS} />
                  <InputOTPSlot index={4} className={SLOT_CLASS} />
                  <InputOTPSlot index={5} className={SLOT_CLASS} />
                </InputOTPGroup>
              </InputOTP>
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
            type="submit"
            size="lg"
            disabled={!complete || pending}
            className="h-12 flex-1 text-base sm:ml-auto sm:flex-none sm:px-6"
          >
            {pending ? <Spinner /> : "Start"}
          </Button>
        </ScreenFooter>
      </form>
    </Screen>
  );
}
