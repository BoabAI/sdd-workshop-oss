import { hasAccess } from "@/lib/access";
import { anthropic, FALLBACK, MODEL } from "@/lib/anthropic";
import { plainDashes } from "@/lib/plain-text";
import { PLAN_SYSTEM, planPrompt } from "@/lib/prompts/plan";
import { SPEC_SYSTEM, specPrompt } from "@/lib/prompts/spec";
import { DocsRequestSchema } from "@/lib/schemas";

export const maxDuration = 300;

export async function POST(request: Request) {
  if (!(await hasAccess())) {
    return Response.json(
      { error: "Enter the workshop code to continue." },
      { status: 401 },
    );
  }
  const parsed = DocsRequestSchema.safeParse(
    await request.json().catch(() => null),
  );
  if (!parsed.success) {
    return Response.json({ error: "Invalid request" }, { status: 400 });
  }
  const input = parsed.data;
  const [system, prompt] =
    input.kind === "spec"
      ? [SPEC_SYSTEM, specPrompt(input.idea, input.answers)]
      : [PLAN_SYSTEM, planPrompt(input.spec)];

  const stream = anthropic.beta.messages.stream(
    {
      model: MODEL,
      max_tokens: 32000,
      ...FALLBACK,
      output_config: { effort: "medium" },
      system,
      messages: [{ role: "user", content: prompt }],
    },
    { signal: request.signal },
  );

  const encoder = new TextEncoder();
  const body = new ReadableStream<Uint8Array>({
    async start(controller) {
      try {
        for await (const event of stream) {
          if (
            event.type === "content_block_delta" &&
            event.delta.type === "text_delta"
          ) {
            controller.enqueue(encoder.encode(plainDashes(event.delta.text)));
          }
        }
        const final = await stream.finalMessage();
        if (final.stop_reason === "refusal") {
          throw new Error("refusal");
        }
        controller.close();
      } catch (error) {
        console.error("docs stream", error);
        controller.error(error);
      }
    },
    cancel() {
      stream.abort();
    },
  });

  return new Response(body, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}
