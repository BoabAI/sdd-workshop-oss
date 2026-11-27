"use client";

import { BRAND_NAME, CONTACT_EMAIL, PRIVACY_URL } from "@/lib/brand";

import { ArrowUpRight } from "lucide-react";
import { type FormEvent, useState, useTransition } from "react";
import { type CourseResult, sendSpec } from "@/actions/course";
import { CosmicButton } from "@/components/cosmic-button";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Spinner } from "@/components/ui/spinner";
import { reportLocked } from "@/lib/lock";
import { withRetry } from "@/lib/retry";


const NEWS_MESSAGE: Record<
  Extract<CourseResult, { ok: true }>["news"],
  string
> = {
  joined: `${BRAND_NAME} will also email you about the course.`,
  closed: `Course news is not open yet. Email ${CONTACT_EMAIL} to hear first.`,
  declined: "",
};

type Sent = { to: string; spec: string; news: string };

export function CourseDialog({
  appName,
  spec,
}: {
  appName: string;
  spec: string;
}) {
  const [email, setEmail] = useState("");
  const [wantsNews, setWantsNews] = useState(true);
  const [sent, setSent] = useState<Sent | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const ready = spec.length > 0;
  const sentThisSpec = sent?.spec === spec ? sent : null;

  function submit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    const request = { id: crypto.randomUUID(), at: Date.now() };
    startTransition(async () => {
      try {
        const result = await withRetry(() =>
          sendSpec(email, spec, wantsNews, request),
        );
        if (result.ok) {
          setSent({ to: email.trim(), spec, news: NEWS_MESSAGE[result.news] });
          return;
        }
        if (result.locked) reportLocked();
        setError(result.error);
      } catch {
        setError(
          "The server did not reply. Check your connection and try again.",
        );
      }
    });
  }

  return (
    <Dialog>
      <DialogTrigger
        disabled={!ready}
        render={
          <CosmicButton
            text="MVP to Production"
            title={ready ? undefined : "Ready when your spec is written"}
            icon={
              <ArrowUpRight
                aria-hidden
                className="-mr-1 size-4 text-primary transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 motion-reduce:transition-none"
              />
            }
            className="min-h-9 shrink-0 disabled:cursor-not-allowed disabled:opacity-40 disabled:grayscale"
            innerClassName="gap-1.5 px-4 py-1.5 text-sm"
          />
        }
      />
      <DialogContent className="gap-5 p-6 sm:max-w-md">
        <DialogHeader className="gap-2 text-left">
          <DialogTitle className="text-xl">
            Take your app from MVP to production
          </DialogTitle>
          <DialogDescription className="text-base">
            Get the spec for {appName || "your app"} by email, to keep and to
            build from. The {BRAND_NAME} course then shows you how to make your app
            ready for real users.
          </DialogDescription>
        </DialogHeader>

        {sentThisSpec ? (
          <output className="block space-y-1 rounded-lg bg-primary/10 p-4 text-base">
            <span className="block font-medium">
              Your spec is on its way to {sentThisSpec.to}. Check your inbox.
            </span>
            {sentThisSpec.news && (
              <span className="block text-muted-foreground">
                {sentThisSpec.news}
              </span>
            )}
          </output>
        ) : (
          <form onSubmit={submit} className="space-y-4">
            <Input
              type="email"
              inputMode="email"
              autoComplete="email"
              required
              aria-label="Your email address"
              placeholder="you@example.com"
              value={email}
              disabled={pending}
              onChange={(event) => setEmail(event.target.value)}
              className="h-12 text-base"
            />
            <Label className="flex items-center gap-3 text-base font-normal">
              <Checkbox
                checked={wantsNews}
                disabled={pending}
                onCheckedChange={setWantsNews}
                className="size-5"
              />
              Also send me news about the next course
            </Label>
            <Button
              type="submit"
              size="lg"
              disabled={pending || !email.trim()}
              className="h-12 w-full text-base"
            >
              {pending ? <Spinner /> : "Email me my spec"}
            </Button>
            {error ? (
              <p className="text-sm text-destructive" role="alert">
                {error}
              </p>
            ) : (
              <p className="text-xs text-muted-foreground">
                {BRAND_NAME} uses your email only to send your spec and, if you tick
                the box, course news. Read our{" "}
                <a
                  href={PRIVACY_URL}
                  target="_blank"
                  rel="noreferrer"
                  className="underline underline-offset-2"
                >
                  privacy policy
                </a>
                .
              </p>
            )}
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
