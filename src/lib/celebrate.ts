const CELEBRATED_KEY = "sdd-workshop:celebrated";
const BRAND = [
  "#7a22ff",
  "#9b4dff",
  "#c4b5fd",
  "#5c12cc",
  "#0d2539",
  "#ffffff",
];

function firstTime(buildId: string) {
  try {
    if (localStorage.getItem(CELEBRATED_KEY) === buildId) return false;
    localStorage.setItem(CELEBRATED_KEY, buildId);
  } catch {}
  return true;
}

export async function celebrate(buildId: string) {
  if (!firstTime(buildId)) return;
  const { default: confetti } = await import("canvas-confetti");
  const burst = (options: confetti.Options) =>
    confetti({
      colors: BRAND,
      disableForReducedMotion: true,
      zIndex: 60,
      ticks: 260,
      ...options,
    });

  burst({
    particleCount: 90,
    angle: 60,
    spread: 70,
    startVelocity: 60,
    origin: { x: 0, y: 0.85 },
  });
  burst({
    particleCount: 90,
    angle: 120,
    spread: 70,
    startVelocity: 60,
    origin: { x: 1, y: 0.85 },
  });
  setTimeout(() => {
    burst({
      particleCount: 140,
      spread: 110,
      startVelocity: 45,
      origin: { x: 0.5, y: 0.55 },
    });
  }, 280);
}
