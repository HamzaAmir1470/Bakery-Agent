import { runAgent } from "@/lib/agent";
import { friendly } from "@/lib/errors";
export const maxDuration = 300;

export async function POST(req: Request) {
  if (process.env.RUN_PASSWORD && req.headers.get("x-password") !== process.env.RUN_PASSWORD)
    return new Response("Wrong password", { status: 401 });
  const enc = new TextEncoder();
  const stream = new ReadableStream({
    async start(c) {
      const send = (o: object) => c.enqueue(enc.encode(JSON.stringify(o) + "\n"));
      try {
        const { report } = await runAgent(send);
        send({ type: "done", report });
      } catch (e) {
        console.error(e);
        send({ type: "error", ...friendly(e) });
      }
      c.close();
    },
  });
  return new Response(stream, { headers: { "Content-Type": "application/x-ndjson" } });
}
