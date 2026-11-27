import { hasAccess } from "@/lib/access";
import { toBuildEvents } from "@/lib/agent-events";
import { readBuild } from "@/lib/sandbox";
import { BUILD_ID, type BuildEvent } from "@/lib/schemas";
import { parseTasks } from "@/lib/tasks";

export const maxDuration = 300;

const POLL_MS = 1500;
const CONNECTION_MS = 240_000;

export async function GET(
  request: Request,
  { params }: RouteContext<"/api/build/[id]/events">,
) {
  const { id } = await params;
  if (!id.startsWith("build-") || !BUILD_ID.test(id.slice(6))) {
    return Response.json({ error: "Unknown build" }, { status: 404 });
  }

  if (!(await hasAccess())) {
    const locked = `data: ${JSON.stringify({ type: "locked" })}\n\ndata: ${JSON.stringify({ type: "end" })}\n\n`;
    return new Response(locked, {
      headers: { "Content-Type": "text/event-stream; charset=utf-8" },
    });
  }

  const url = new URL(request.url);
  let offset = Number(
    request.headers.get("last-event-id") ?? url.searchParams.get("offset") ?? 0,
  );
  if (!Number.isSafeInteger(offset) || offset < 0) offset = 0;

  const encoder = new TextEncoder();
  const deadline = Date.now() + CONNECTION_MS;

  const body = new ReadableStream<Uint8Array>({
    async start(controller) {
      controller.enqueue(encoder.encode("retry: 2000\n\n"));
      const send = (event: BuildEvent, eventId?: number) => {
        const idLine = eventId === undefined ? "" : `id: ${eventId}\n`;
        controller.enqueue(
          encoder.encode(`${idLine}data: ${JSON.stringify(event)}\n\n`),
        );
      };

      let lastState = "";
      let lastTasks = "";
      let previewSent = false;

      try {
        while (!request.signal.aborted && Date.now() < deadline) {
          const snapshot = await readBuild(id, offset);
          if (!snapshot.running) {
            send({
              type: "error",
              message: "The build machine is off. Start the build again.",
              fatal: true,
            });
            send({ type: "end" });
            break;
          }

          if (snapshot.state !== lastState) {
            lastState = snapshot.state;
            if (
              lastState === "installing" ||
              lastState === "building" ||
              lastState === "done" ||
              lastState === "failed"
            ) {
              send({ type: "stage", stage: lastState });
            }
          }

          if (snapshot.tasks && snapshot.tasks !== lastTasks) {
            lastTasks = snapshot.tasks;
            send({ type: "tasks", tasks: parseTasks(snapshot.tasks) });
          }

          if (snapshot.previewUrl && !previewSent) {
            previewSent = true;
            send({ type: "preview", url: snapshot.previewUrl });
          }

          const complete = snapshot.log.lastIndexOf("\n") + 1;
          if (complete > 0) {
            const chunk = snapshot.log.slice(0, complete);
            offset += Buffer.byteLength(chunk);
            const events = chunk
              .split("\n")
              .filter(Boolean)
              .flatMap(toBuildEvents);
            for (const event of events) send(event, offset);
            if (events.length === 0)
              controller.enqueue(encoder.encode(`id: ${offset}\n\n`));
          }

          const finished = lastState === "done" || lastState === "failed";
          if (finished && complete === 0) {
            send({ type: "end" });
            break;
          }

          controller.enqueue(encoder.encode(": ping\n\n"));
          await new Promise((resolve) => setTimeout(resolve, POLL_MS));
        }
      } catch (error) {
        console.error("build events", error);
        send({
          type: "error",
          message:
            "The connection to the build machine stopped. The app connects again…",
          fatal: false,
        });
      } finally {
        controller.close();
      }
    },
  });

  return new Response(body, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-store, no-transform",
      Connection: "keep-alive",
    },
  });
}
