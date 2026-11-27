"use client";

import { type ReactNode, useEffect, useRef } from "react";
import { cn } from "@/lib/utils";

const WIDTH = {
  narrow: "max-w-2xl",
  wide: "max-w-6xl",
} as const;

const KEYBOARD_SETTLE_MS = 300;

function isTextField(element: Element | null): element is HTMLElement {
  return (
    element instanceof HTMLTextAreaElement ||
    (element instanceof HTMLInputElement &&
      !["radio", "checkbox", "button", "submit"].includes(element.type))
  );
}

function useKeepFocusedFieldVisible() {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const container = ref.current;
    if (!container) return;
    let timer: ReturnType<typeof setTimeout> | undefined;

    const reveal = () => {
      const active = document.activeElement;
      if (!isTextField(active) || !container.contains(active)) return;
      clearTimeout(timer);
      timer = setTimeout(() => {
        active.scrollIntoView({ block: "center", behavior: "smooth" });
      }, KEYBOARD_SETTLE_MS);
    };

    container.addEventListener("focusin", reveal);
    window.visualViewport?.addEventListener("resize", reveal);
    return () => {
      clearTimeout(timer);
      container.removeEventListener("focusin", reveal);
      window.visualViewport?.removeEventListener("resize", reveal);
    };
  }, []);

  return ref;
}

export function Screen({ children }: { children: ReactNode }) {
  return <div className="flex min-h-0 flex-1 flex-col">{children}</div>;
}

export function ScreenBody({
  children,
  width = "narrow",
  className,
}: {
  children: ReactNode;
  width?: keyof typeof WIDTH;
  className?: string;
}) {
  const ref = useKeepFocusedFieldVisible();
  return (
    <main
      ref={ref}
      className="relative min-h-0 flex-1 overflow-x-hidden overflow-y-auto overscroll-contain [scrollbar-gutter:stable]"
    >
      <div
        className={cn(
          "mx-auto min-w-0 px-4 py-6 sm:px-6 sm:py-10",
          WIDTH[width],
          className,
        )}
      >
        {children}
      </div>
    </main>
  );
}

export function ScreenFooter({
  children,
  width = "narrow",
}: {
  children: ReactNode;
  width?: keyof typeof WIDTH;
}) {
  return (
    <footer className="shrink-0 border-t bg-background pb-[env(safe-area-inset-bottom)]">
      <div
        className={cn(
          "mx-auto flex items-center gap-2 px-4 py-3 sm:px-6",
          WIDTH[width],
        )}
      >
        {children}
      </div>
    </footer>
  );
}

export function ScreenTitle({
  title,
  description,
}: {
  title: string;
  description?: ReactNode;
}) {
  return (
    <header className="space-y-2">
      <h1 className="text-2xl font-semibold tracking-tight text-balance sm:text-3xl">
        {title}
      </h1>
      {description && (
        <p className="text-pretty text-muted-foreground">{description}</p>
      )}
    </header>
  );
}
