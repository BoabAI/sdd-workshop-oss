import type { BuildEvent } from "./schemas";

type ContentBlock =
  | { type: "tool_use"; name: string; input: Record<string, unknown> }
  | { type: string };

type AgentLine =
  | { type: "assistant"; message?: { content?: ContentBlock[] } }
  | {
      type: "result";
      subtype?: string;
      is_error?: boolean;
      duration_ms?: number;
      total_cost_usd?: number;
    }
  | { type: string };

const SKILL_PHASE: Record<string, string> = {
  "design-taste-frontend": "The builder selects a design for your app",
  "emil-design-eng": "The builder plans the small design details",
  "mobile-native": "The builder checks the design for phones",
};

const TASTE_SCRIPT_PHASE: [RegExp, string][] = [
  [/draw\.mjs/, "The builder selects a design for your app"],
  [/lint\.mjs/, "The builder checks the design"],
];

const WRITES_CODE = /cat\s+>\s*\S+\.(?:tsx?|css)/;

function isCoding(name: string, input: Record<string, unknown>) {
  if (name === "Write" || name === "Edit" || name === "MultiEdit") {
    return !String(input.file_path ?? "").includes("/specs/");
  }
  return name === "Bash" && WRITES_CODE.test(String(input.command ?? ""));
}

function describePhase(name: string, input: Record<string, unknown>) {
  if (name === "Skill" && typeof input.skill === "string") {
    return SKILL_PHASE[input.skill] ?? null;
  }
  if (name === "Bash") {
    const command = String(input.command ?? "");
    const match = TASTE_SCRIPT_PHASE.find(([script]) => script.test(command));
    if (match) return match[1];
  }
  const target = JSON.stringify(input);
  if (
    (name === "Read" || name === "Bash") &&
    target.includes("specs/spec.md")
  ) {
    return "The builder reads your spec";
  }
  return null;
}

export function toBuildEvents(line: string): BuildEvent[] {
  let parsed: AgentLine;
  try {
    parsed = JSON.parse(line);
  } catch {
    return [];
  }

  if (parsed.type === "result" && "duration_ms" in parsed) {
    return [
      {
        type: "result",
        ok: parsed.subtype === "success" && !parsed.is_error,
        seconds: Math.round((parsed.duration_ms ?? 0) / 1000),
        cost: parsed.total_cost_usd ?? null,
      },
    ];
  }

  if (parsed.type !== "assistant" || !("message" in parsed)) return [];
  return (parsed.message?.content ?? []).flatMap((block): BuildEvent[] => {
    if (block.type !== "tool_use" || !("name" in block)) return [];
    const input = block.input ?? {};
    if (isCoding(block.name, input)) return [{ type: "coding" }];
    const text = describePhase(block.name, input);
    return text ? [{ type: "activity", text }] : [];
  });
}
