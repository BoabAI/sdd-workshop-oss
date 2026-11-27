import { cn } from "@/lib/utils";

const CURSOR_SPOTS = [
  [24, 28],
  [58, 20],
  [36, 52],
  [64, 46],
  [20, 64],
  [48, 34],
  [62, 66],
  [30, 40],
] as const;

const PLUS_GRID = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='56' height='56'%3E%3Cpath d='M28 23v10M23 28h10' stroke='%237a22ff' stroke-opacity='.28' stroke-width='1.25' stroke-linecap='round'/%3E%3C/svg%3E")`;

export function BuildOverlay({
  active,
  spot,
  label,
}: {
  active: boolean;
  spot: number;
  label: string;
}) {
  const [x, y] = CURSOR_SPOTS[spot % CURSOR_SPOTS.length];

  return (
    <div
      aria-hidden
      className={cn(
        "pointer-events-none absolute inset-0 overflow-hidden rounded-[inherit] transition-[opacity,visibility] duration-300 ease-out-expo [container-type:size]",
        active ? "visible opacity-100" : "invisible opacity-0",
      )}
    >
      <div
        className="absolute inset-0"
        style={{
          backgroundImage: PLUS_GRID,
          maskImage:
            "radial-gradient(ellipse at center, transparent 35%, black 100%)",
        }}
      />
      <div className="animate-agent-breathe absolute inset-0 rounded-[inherit] shadow-[inset_0_0_0_1.5px_rgb(122_34_255/0.35),inset_0_0_28px_6px_rgb(122_34_255/0.22),inset_0_0_96px_28px_rgb(196_181_253/0.5)]" />

      <div
        className="absolute top-0 left-0 transition-transform duration-900 ease-in-out-strong motion-reduce:transition-none"
        style={{ transform: `translate(${x}cqw, ${y}cqh)` }}
      >
        <div className="animate-agent-bob flex items-start">
          <svg
            width="26"
            height="26"
            viewBox="0 0 24 24"
            aria-hidden="true"
            className="shrink-0 drop-shadow-[0_2px_3px_rgb(6_27_49/0.25)]"
          >
            <path
              d="M5 3.5 19 11l-6.2 1.6L9.6 18.8 5 3.5Z"
              fill="#061b31"
              stroke="white"
              strokeWidth="1.5"
              strokeLinejoin="round"
            />
          </svg>
          <p
            key={label}
            className="chapter-in mt-5 -ml-1.5 max-w-[min(15rem,45cqw)] truncate rounded-full bg-white px-3 py-1 text-xs font-medium text-foreground shadow-[0_4px_14px_-4px_rgb(6_27_49/0.25)] ring-1 ring-border"
          >
            {label}
          </p>
        </div>
      </div>
    </div>
  );
}
