import { hasAccess } from "@/lib/access";
import {
  BuildCapacityError,
  BuildStartingError,
  startBuild,
} from "@/lib/sandbox";
import { BuildRequestSchema } from "@/lib/schemas";

export const maxDuration = 60;

export async function POST(request: Request) {
  if (!(await hasAccess())) {
    return Response.json(
      { error: "Enter the workshop code to continue." },
      { status: 401 },
    );
  }
  const parsed = BuildRequestSchema.safeParse(
    await request.json().catch(() => null),
  );
  if (!parsed.success) {
    return Response.json({ error: "Invalid request" }, { status: 400 });
  }

  try {
    const { id, ...docs } = parsed.data;
    const buildId = await startBuild(id, docs);
    return Response.json({ buildId });
  } catch (error) {
    if (error instanceof BuildCapacityError) {
      return Response.json(
        {
          error:
            "Many people are building now. Wait one minute, then try again.",
        },
        { status: 429 },
      );
    }
    if (error instanceof BuildStartingError) {
      return Response.json(
        { error: "The build machine starts. Wait a moment." },
        { status: 503 },
      );
    }
    console.error("build start", error);
    return Response.json(
      { error: "The build machine did not start. Try again." },
      { status: 503 },
    );
  }
}
