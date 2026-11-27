import { z } from "zod";
import { codeMatches, grantAccess, hasAccess } from "@/lib/access";
import { WORKSHOP_CODE_PATTERN } from "@/lib/access-code";

const WRONG_CODE_DELAY_MS = 800;

export async function GET() {
  return Response.json(
    { unlocked: await hasAccess() },
    { headers: { "Cache-Control": "no-store" } },
  );
}

export async function POST(request: Request) {
  const body = z
    .object({ code: z.string().regex(WORKSHOP_CODE_PATTERN) })
    .safeParse(await request.json().catch(() => null));

  if (!body.success || !codeMatches(body.data.code)) {
    await new Promise((resolve) => setTimeout(resolve, WRONG_CODE_DELAY_MS));
    return Response.json(
      { error: "The workshop code is not correct." },
      { status: 401 },
    );
  }

  await grantAccess();
  return Response.json({ unlocked: true });
}
