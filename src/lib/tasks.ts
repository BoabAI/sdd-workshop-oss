import type { TaskItem } from "./schemas";

export const TASKS_MARKER = "<!-- tasks.md -->";

const TASK_LINE = /^\s*-\s*\[([ xX])\]\s*(T\d+)\s+(.*)$/;

export function parseTasks(markdown: string): TaskItem[] {
  return markdown.split("\n").flatMap((line) => {
    const match = TASK_LINE.exec(line);
    if (!match) return [];
    const text = match[3].replace(/\[US\d+\]\s*/g, "").trim();
    return [{ id: match[2], text, done: match[1] !== " " }];
  });
}

const REQUIREMENT_REFS = /\s*\(((?:FR-\d+(?:,\s*)?)+)\)\s*$/;

export function splitTaskText(text: string) {
  return {
    title: text.replace(REQUIREMENT_REFS, ""),
    refs: REQUIREMENT_REFS.exec(text)?.[1] ?? null,
  };
}
