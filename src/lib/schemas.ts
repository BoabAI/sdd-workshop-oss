import { z } from "zod";

export const QuestionSchema = z.object({
  id: z.string().describe("Short kebab-case identifier, unique within the set"),
  question: z
    .string()
    .describe("One plain-English question a non-technical person understands"),
  why: z
    .string()
    .describe("One short sentence on why the answer changes what gets built"),
  options: z
    .array(
      z.object({
        value: z.string().describe("Short kebab-case identifier"),
        label: z.string().describe("The answer as the person would say it"),
      }),
    )
    .describe("Two to four mutually exclusive answers"),
  recommended: z
    .string()
    .describe("The value of the option recommended as the sensible default"),
});

export const QuestionSetSchema = z.object({
  questions: z
    .array(QuestionSchema)
    .describe("Three to five questions, most important first"),
});

export type Question = z.infer<typeof QuestionSchema>;

export const IdeaSchema = z.string().trim().min(10).max(2000);

export const AnswerSchema = z.object({
  question: z.string().max(500),
  answer: z.string().max(300),
});

export type Answer = z.infer<typeof AnswerSchema>;

export const DocsRequestSchema = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("spec"),
    idea: IdeaSchema,
    answers: z.array(AnswerSchema).max(8),
  }),
  z.object({
    kind: z.literal("plan"),
    spec: z.string().min(1).max(30000),
  }),
]);

export const BUILD_ID = /^[a-f0-9-]{13}$/;

export const BuildRequestSchema = z.object({
  id: z.string().regex(BUILD_ID),
  spec: z.string().min(1).max(30000),
  plan: z.string().min(1).max(30000),
  tasks: z.string().min(1).max(20000),
});

export type TaskItem = { id: string; text: string; done: boolean };

export type BuildEvent =
  | { type: "stage"; stage: "installing" | "building" | "done" | "failed" }
  | { type: "tasks"; tasks: TaskItem[] }
  | { type: "activity"; text: string }
  | { type: "coding" }
  | { type: "preview"; url: string }
  | { type: "result"; ok: boolean; seconds: number; cost: number | null }
  | { type: "error"; message: string; fatal: boolean }
  | { type: "locked" }
  | { type: "end" };
