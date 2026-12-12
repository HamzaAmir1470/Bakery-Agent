# Proofer
An agent that benchmarks Crumbs The Bakers' bread prices against other Lahore bakeries. Stack: LangGraph.js, Olostep, Gemini, Next.js.

## Agent graph
scout → rank → read → critic (loops to read) → match → advise → human approval → Slack

The critic keeps trying the next ranked rival until three have comparable bread or the time budget runs out.

## Olostep usage
- `/v1/searches`: finds more bakeries when coverage is weak
- `/v1/maps`: lists each site's URLs; the agent ranks the pages to read
- `/v1/scrapes`: renders those pages to markdown
- `/v1/monitors`: daily watch with Slack alerts on changes

A price is kept only if its digits appear on the scraped page. This does not prove it belongs to that product, so each price links to its source.

## Run
    npm install
    cp .env.example .env.local
    npm run dev

## Deploy on Vercel
Push to GitHub, import the repo, keep the Next.js preset, and add the variables from `.env.example`. `RUN_PASSWORD` is required for monitors. The run route allows 300 seconds (enable Fluid Compute).

## Error handling
Gemini calls fall back across several models. Errors appear as plain messages, and the last successful run can be reopened.
