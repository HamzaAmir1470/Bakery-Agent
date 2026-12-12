# Proofer

An AI agent that compares Crumbs The Bakers' bread prices with other Lahore bakeries and links every price to its source.

**Stack:** LangGraph.js · Olostep · Google Gemini · Next.js

**Live:** https://bakery-agent-seven.vercel.app/ (running the agent needs a password)

## How Olostep is used

| Endpoint | What Proofer uses it for |
|---|---|
| `POST /v1/searches` | Finds candidate bakeries and gathers public evidence to rank them |
| `POST /v1/maps` | Lists the URLs on each bakery's site; the agent picks relevant pages by keyword |
| `POST /v1/scrapes` | Turns those pages into markdown for price extraction |
| `POST /v1/monitors` | On request, creates a daily check of the priced pages with Slack alerts |

## Agent graph

1. **Scout:** combines a starting list of bakeries with new ones found by search.
2. **Rank:** orders rivals by public visibility (not sales).
3. **Read:** extracts product names, prices and stated weights.
4. **Critic:** if fewer than three rivals have comparable bread, loops back to Read with the next rival, while candidates and time remain.
5. **Match:** pairs similar products; price gaps are calculated in code.
6. **Advise:** writes a short brief.

After the run, a person reviews the brief and clicks to send it to Slack.

Gemini picks bakeries from search results, scores rivals, extracts prices, matches products and writes advice. LangGraph controls the order of steps and the Critic loop.

## Checks and limits

- A price is kept only if its digits appear on the scraped page. This does not prove it belongs to that product, so check the source link.
- Where weights are unknown, comparisons are per item and marked unverified.
- Some sites may return no readable prices. Results vary between runs.
- Gemini calls fall back across several models if one is unavailable or over its limit.

## Run locally

```bash
npm install
cp .env.example .env.local   # add your keys
npm run dev
```

For Slack, create an Incoming Webhook and set `SLACK_WEBHOOK_URL`. Monitors also require `RUN_PASSWORD`.
