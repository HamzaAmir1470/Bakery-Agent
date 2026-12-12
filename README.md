# Proofer

**An agent that benchmarks Crumbs The Bakers' bread prices against other Lahore bakeries, with proof.**

Proofer reads Lahore's artisan bread menus, matches like-for-like loaves against Crumbs' catalogue, flags where Crumbs is priced above or below the market, and sends a reviewed brief to Slack. Every price links back to the page it was scraped from.

**Stack:** LangGraph.js · Olostep · Gemini · Next.js

---

## What it does

Crumbs The Bakers sells sourdough, brioche, and specialty loaves in Lahore. Its owner has no time to check every competitor's menu by hand. Proofer does that job:

1. **Scout** — finds Lahore bakeries that sell comparable bread.
2. **Rank** — lists each bakery's URLs and ranks the pages worth reading.
3. **Read** — renders those pages to markdown via Olostep and extracts prices.
4. **Critic** — checks coverage. If fewer than three rivals have comparable bread, it loops back to **Read** with the next ranked rival, until the coverage target or time budget is met.
5. **Match** — pairs Crumbs products with competitor products that are genuinely comparable.
6. **Advise** — writes a short, actionable brief: where Crumbs is competitive, where it is priced high, and what to verify before changing anything.
7. **Human approval** — the brief is held for review before anything is sent.
8. **Slack** — the approved brief is delivered to the owner's channel.

The output is not a data dump. It is a decision aid: *"Crumbs matches The Loaf on plain sourdough at Rs 750, but is 59% higher on rosemary and olive bread versus Loafology. Verify loaf weight before cutting the price."*

---

## How Olostep does real work

Olostep is the data layer. The Agent cannot produce a brief without it.

| Olostep endpoint | What the Agent uses it for |
|---|---|
| `POST /v1/searches` | Finds additional Lahore bakeries when the Agent's coverage check says it does not have enough comparable rivals. |
| `POST /v1/maps` | Lists every URL on a bakery's site. The Agent then **ranks** these pages and reads only the ones likely to contain bread prices. |
| `POST /v1/scrapes` | Renders the ranked pages to markdown so the Agent can extract product names and PKR prices. |
| `POST /v1/monitors` | Creates a daily watch on competitor price pages, with Slack alerts when a price or promo changes. This is what makes Proofer a continuous agent, not a one-off script. |

**Verification guardrail:** a price is kept only if its digits appear on the scraped page. This does not prove the price belongs to that product, so every price in the brief links to its source page. The Agent does not invent prices.

---

## Why this is agentic, not just generative

The LLM (Gemini) extracts prices and writes recommendations. It does **not** drive the workflow. The workflow is a LangGraph state machine:

- The **critic** node decides whether to loop back to **read** or move on to **match**. That is a runtime decision based on coverage, not a hardcoded sequence.
- The **rank** node chooses which pages to scrape. The Agent does not scrape everything.
- The **scout** node calls `/v1/searches` only when coverage is weak. A generative-only app would always search or never search.
- The loop stops when **three rivals have comparable bread** or the **time budget runs out** — goal-directed behavior with a constraint.
- The **human approval** gate pauses the Agent before Slack.

Remove Gemini and the graph still runs with degraded extraction. Remove the graph and it becomes a one-shot prompt. The agent is the graph.

---

## Slack delivery

Approved briefs are posted to the #all-bakery-agent channel in the project's Slack workspace.

To connect your own workspace:

- Create a Slack app and enable Incoming Webhooks.

- Add a webhook to the channel you want to use (e.g. #all-bakery-agent).

- Put the webhook URL in .env.local as SLACK_WEBHOOK_URL.

- Run the agent and approve the brief; the message will appear in that channel.

The repo does not include a public invite link. Delivery is shown in the demo video and in assets/slack-delivery.png, which capture the brief arriving in #all-bakery-agent.

---

## Run locally

```bash
npm install
cp .env.example .env.local
npm run dev