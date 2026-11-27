"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { reportLocked } from "@/lib/lock";
import { HttpError, withRetry } from "@/lib/retry";

type Status = "idle" | "streaming" | "reconnecting" | "done" | "error";

export function useDocStream() {
  const [text, setText] = useState("");
  const [status, setStatus] = useState<Status>("idle");
  const controllerRef = useRef<AbortController | null>(null);

  const start = useCallback(
    async (body: unknown, onDone: (text: string) => void) => {
      controllerRef.current?.abort();
      const controller = new AbortController();
      controllerRef.current = controller;
      setStatus("streaming");

      try {
        const full = await withRetry(
          async () => {
            setText("");
            const response = await fetch("/api/docs", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(body),
              signal: controller.signal,
            });
            if (response.status === 401) {
              reportLocked();
              throw new HttpError(401, "locked");
            }
            if (!response.ok || !response.body) {
              throw new HttpError(response.status, "docs request failed");
            }
            setStatus("streaming");
            const reader = response.body.getReader();
            const decoder = new TextDecoder();
            let accumulated = "";
            for (;;) {
              const { done, value } = await reader.read();
              if (done) break;
              accumulated += decoder.decode(value, { stream: true });
              setText(accumulated);
            }
            if (!accumulated.trim()) throw new HttpError(502, "empty");
            return accumulated;
          },
          {
            signal: controller.signal,
            onRetry: () => setStatus("reconnecting"),
          },
        );
        setStatus("done");
        onDone(full);
      } catch {
        if (!controller.signal.aborted) setStatus("error");
      }
    },
    [],
  );

  useEffect(() => () => controllerRef.current?.abort(), []);

  return { text, status, start };
}
