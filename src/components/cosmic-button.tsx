import type { ButtonHTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/utils";

const COSMIC_GRADIENT =
  "conic-gradient(from 0deg, #7A22FF, #9B4DFF, #C4B5FD, #7A22FF, #5C12CC, #7A22FF)";
const COSMIC_GRADIENT_SLOW =
  "conic-gradient(from 180deg, #C4B5FD 0%, transparent 30%, #9B4DFF 50%, transparent 70%, #5C12CC 100%)";

const RING_LAYER =
  "absolute inset-0 overflow-hidden rounded-full transition-all duration-300 ease-out group-hover:inset-[-3px]";
const RING_SPINNER =
  "absolute top-1/2 left-1/2 aspect-square w-[200%] -translate-x-1/2 -translate-y-1/2 [min-height:200%] [min-width:200%] motion-reduce:animate-none";
const FLIP =
  "inline-block transition-[transform,opacity] duration-400 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none";

export function CosmicButton({
  text,
  icon,
  className,
  innerClassName,
  type = "button",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  text: ReactNode;
  icon?: ReactNode;
  innerClassName?: string;
}) {
  return (
    <button
      type={type}
      {...props}
      className={cn(
        "group relative inline-flex min-h-11 items-center justify-center rounded-full p-[2.5px] transition-transform focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary",
        className,
      )}
    >
      <span className={RING_LAYER}>
        <span
          className={cn(RING_SPINNER, "animate-cosmic-spin opacity-95")}
          style={{ background: COSMIC_GRADIENT }}
        />
      </span>
      <span className={cn(RING_LAYER, "opacity-50 mix-blend-soft-light")}>
        <span
          className={cn(RING_SPINNER, "animate-cosmic-spin-slow")}
          style={{ background: COSMIC_GRADIENT_SLOW }}
        />
      </span>
      <span
        className={cn(
          "relative z-10 inline-flex items-center justify-center gap-2.5 rounded-full bg-white px-7 py-3.5 text-[0.9375rem] font-medium text-foreground shadow-[inset_0_1px_0_rgba(255,255,255,0.8),0_1px_2px_rgba(6,27,49,0.06),0_8px_24px_-12px_rgba(122,34,255,0.35)] transition-all duration-300 group-hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_2px_6px_rgba(6,27,49,0.1),0_14px_34px_-12px_rgba(122,34,255,0.55)] group-active:scale-[0.98]",
          innerClassName,
        )}
        style={{ perspective: "600px" }}
      >
        <span
          className="relative inline-block overflow-hidden"
          style={{ transformStyle: "preserve-3d" }}
        >
          <span
            className={cn(
              FLIP,
              "origin-bottom group-hover:[transform:translateY(-100%)_rotateX(90deg)] group-hover:opacity-0",
            )}
          >
            {text}
          </span>
          <span
            aria-hidden
            className={cn(
              FLIP,
              "absolute top-0 left-0 origin-top opacity-0 [transform:translateY(100%)_rotateX(-90deg)] group-hover:[transform:translateY(0)_rotateX(0deg)] group-hover:opacity-100",
            )}
          >
            {text}
          </span>
        </span>
        {icon}
      </span>
    </button>
  );
}
