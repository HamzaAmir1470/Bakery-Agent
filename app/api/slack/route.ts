export async function POST(req: Request) {
  if (process.env.RUN_PASSWORD && req.headers.get("x-password") !== process.env.RUN_PASSWORD)
    return new Response("Wrong password", { status: 401 });
  const url = process.env.SLACK_WEBHOOK_URL;
  if (!url) return new Response("Add SLACK_WEBHOOK_URL to send alerts", { status: 400 });
  const { text } = await req.json();
  const r = await fetch(url, { method: "POST", body: JSON.stringify({ text: String(text).slice(0, 3000) }) });
  return new Response(r.ok ? "Sent to Slack" : "Slack rejected the message", { status: r.ok ? 200 : 502 });
}
