export async function POST(req: Request) {
  if (!process.env.RUN_PASSWORD || req.headers.get("x-password") !== process.env.RUN_PASSWORD)
    return new Response("Set RUN_PASSWORD and enter it to create monitors", { status: 401 });
  const hook = process.env.SLACK_WEBHOOK_URL;
  if (!hook) return new Response("Add SLACK_WEBHOOK_URL first", { status: 400 });
  const { urls } = await req.json();
  const headers = { Authorization: `Bearer ${process.env.OLOSTEP_API_KEY}`, "Content-Type": "application/json" };
  const list = await fetch("https://api.olostep.com/v1/monitors", { headers }).then((r) => r.json()).catch(() => ({}));
  if (list.monitors?.some((m: any) => m.query?.startsWith("Proofer:") && m.status !== "failed"))
    return new Response("A daily watch already exists. Manage it in Olostep.");
  const r = await fetch("https://api.olostep.com/v1/monitors", {
    method: "POST", headers,
    body: JSON.stringify({
      query: "Proofer: report only changes to bread prices, new bread products or bread offers on these bakery pages",
      frequency: "every day at 4am",
      source_policy: { include_urls: urls },
      notification: { events: ["first_snapshot", "changed"], channels: [{ type: "slack", target: hook }] },
    }),
  });
  return new Response(r.ok ? "Daily watch created: 9:00 am PKT, alerts go to Slack" : `Olostep: ${(await r.text()).slice(0, 200)}`, { status: r.ok ? 200 : 502 });
}
