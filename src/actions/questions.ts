"use server";

import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { hasAccess } from "@/lib/access";
import { anthropic, FALLBACK, MODEL } from "@/lib/anthropic";
import { plainDashes } from "@/lib/plain-text";
import { QUESTIONS_SYSTEM, questionsPrompt } from "@/lib/prompts/questions";
import { IdeaSchema, type Question, QuestionSetSchema } from "@/lib/schemas";

export type QuestionsResult =
  | { ok: true; questions: Question[] }
  | { ok: false; error: string; locked?: true };

export async function generateQuestions(
  rawIdea: string,
): Promise<QuestionsResult> {
  if (!(await hasAccess())) {
    return {
      ok: false,
      error: "Enter the workshop code to continue.",
      locked: true,
    };
  }
  const idea = IdeaSchema.safeParse(rawIdea);
  if (!idea.success) {
    return {
      ok: false,
      error: "Write at least one sentence about your idea.",
    };
  }

  try {
    const response = await anthropic.beta.messages.parse({
      model: MODEL,
      max_tokens: 8000,
      ...FALLBACK,
      output_config: {
        effort: "low",
        format: betaZodOutputFormat(QuestionSetSchema),
      },
      system: QUESTIONS_SYSTEM,
      messages: [{ role: "user", content: questionsPrompt(idea.data) }],
    });

    if (response.stop_reason === "refusal") {
      return {
        ok: false,
        error:
          "The app cannot use this idea. Write the idea in different words.",
      };
    }
    const questions = response.parsed_output?.questions
      .filter((q) => q.options.length >= 2)
      .slice(0, 5)
      .map((q) => ({
        ...q,
        question: plainDashes(q.question),
        why: plainDashes(q.why),
        options: q.options
          .slice(0, 4)
          .map((o) => ({ ...o, label: plainDashes(o.label) })),
        recommended: q.options.some((o) => o.value === q.recommended)
          ? q.recommended
          : q.options[0].value,
      }));
    if (!questions?.length) {
      return { ok: false, error: "No questions arrived. Try again." };
    }
    return { ok: true, questions };
  } catch (error) {
    if (error instanceof Anthropic.RateLimitError) {
      return {
        ok: false,
        error: "Many people are building now. Wait one moment, then try again.",
      };
    }
    if (error instanceof Anthropic.APIError) {
      console.error("questions", error.status, error.message);
      return { ok: false, error: "An error occurred. Try again." };
    }
    throw error;
  }
}
