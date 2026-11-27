"use client";

import type { ComponentProps } from "react";
import { Textarea } from "@/components/ui/textarea";

function fitToContent(element: HTMLTextAreaElement | null) {
  if (!element || CSS.supports("field-sizing", "content")) return;
  element.style.height = "auto";
  element.style.height = `${element.scrollHeight}px`;
}

export function GrowTextarea({
  onInput,
  ...props
}: ComponentProps<"textarea">) {
  return (
    <Textarea
      ref={fitToContent}
      rows={1}
      onInput={(event) => {
        fitToContent(event.currentTarget);
        onInput?.(event);
      }}
      {...props}
    />
  );
}
