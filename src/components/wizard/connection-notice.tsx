"use client";

import { useSyncExternalStore } from "react";

function subscribe(callback: () => void) {
  window.addEventListener("online", callback);
  window.addEventListener("offline", callback);
  return () => {
    window.removeEventListener("online", callback);
    window.removeEventListener("offline", callback);
  };
}

export function ConnectionNotice() {
  const online = useSyncExternalStore(
    subscribe,
    () => navigator.onLine,
    () => true,
  );
  if (online) return null;
  return (
    <output className="block bg-foreground px-4 py-2 text-center text-sm text-background motion-safe:animate-in motion-safe:fade-in motion-safe:duration-200">
      You are offline. Your progress is safe. The app continues when the
      connection is back.
    </output>
  );
}
