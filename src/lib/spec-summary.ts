export type SpecSummary = {
  appName: string;
  overview: string;
  requirements: { id: string; text: string }[];
  storyCount: number;
  requirementCount: number;
  edgeCaseCount: number;
};

const TITLE = /^#\s+(.+?)(?::\s*Spec)?\s*$/m;
const STORY = /^###\s+US\d+/gm;
const REQUIREMENT = /^[-*+]\s+(?:\*\*)?(FR-\d+)(?::\*\*|\*\*:?|:)?\s*(.+)$/gm;

function plain(text: string) {
  return text.replace(/[*_`]/g, "").replace(/\s+/g, " ").trim();
}

function section(markdown: string, heading: string) {
  const start = markdown.search(new RegExp(`^##\\s+${heading}\\s*$`, "im"));
  if (start === -1) return "";
  const body = markdown.slice(start).split("\n").slice(1).join("\n");
  const end = body.search(/^##\s/m);
  return end === -1 ? body : body.slice(0, end);
}

export function summariseSpec(markdown: string): SpecSummary {
  const requirements = [...markdown.matchAll(REQUIREMENT)].map((match) => ({
    id: match[1],
    text: plain(match[2]),
  }));
  return {
    appName: plain(markdown.match(TITLE)?.[1] ?? "Your app"),
    overview: plain(section(markdown, "Overview").replace(/\s+/g, " ")),
    requirements,
    storyCount: markdown.match(STORY)?.length ?? 0,
    requirementCount: requirements.length,
    edgeCaseCount: section(markdown, "Edge cases").match(/^-\s/gm)?.length ?? 0,
  };
}

export function specCounts(spec: SpecSummary) {
  const count = (n: number, one: string, many: string) =>
    n > 0 ? [`${n} ${n === 1 ? one : many}`] : [];
  return [
    ...count(spec.storyCount, "user story", "user stories"),
    ...count(spec.requirementCount, "requirement", "requirements"),
    ...count(spec.edgeCaseCount, "edge case", "edge cases"),
  ];
}

export function specFileName(appName: string) {
  const slug = appName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 60);
  return `${slug || "app"}-spec.pdf`;
}
