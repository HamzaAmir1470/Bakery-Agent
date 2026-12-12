export type Friendly = { title: string; hint: string };

export function friendly(e: unknown): Friendly {
  const m = e instanceof Error ? `${e.name} ${e.message}` : String(e);
  const who = /Olostep/.test(m) ? "Olostep" : /Gemini/.test(m) ? "Gemini" : "A service";
  if (/ 429\b|quota|RESOURCE_EXHAUSTED/i.test(m)) return { title: `${who} usage limit reached`, hint: "Wait a minute and retry. If it persists, the daily quota is used up: check your plan." };
  if (/ 402\b/.test(m)) return { title: `${who} credits are used up`, hint: "Add credits, then retry." };
  if (/ 40[13]\b|API key/i.test(m)) return { title: `${who} rejected the API key`, hint: "Check the key in your environment variables." };
  if (/ 50\d\b/.test(m)) return { title: `${who} is busy`, hint: "This is usually temporary. Retry shortly." };
  if (/timeout|abort/i.test(m)) return { title: `${who} took too long`, hint: "Retry. A slow website is the usual cause." };
  return { title: "Something went wrong", hint: "Retry. The server log has the details." };
}
