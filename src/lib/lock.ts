const LOCK_EVENT = "sdd-workshop:locked";

export function reportLocked() {
  window.dispatchEvent(new Event(LOCK_EVENT));
}

export function onLocked(handler: () => void) {
  window.addEventListener(LOCK_EVENT, handler);
  return () => window.removeEventListener(LOCK_EVENT, handler);
}
