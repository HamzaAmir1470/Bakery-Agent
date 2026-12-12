"use client";
import { useEffect, useState } from "react";
import type { Item, Report, Rival } from "@/lib/agent";
import { compare } from "@/lib/compare";

const STAGES = [["scout", "Scout"], ["rank", "Rank rivals"], ["read", "Read menus"], ["critic", "Check coverage"], ["match", "Match loaves"], ["advise", "Advise"]];
const rs = (n: number) => `Rs ${n.toLocaleString()}`;
const id = (i: Item) => `${i.shop}|${i.product}`;

export default function Page() {
  const [stage, setStage] = useState("");
  const [log, setLog] = useState<string[]>([]);
  const [items, setItems] = useState<Item[]>([]);
  const [ranking, setRanking] = useState<Rival[]>([]);
  const [report, setReport] = useState<Report>();
  const [old, setOld] = useState<Record<string, number>>({});
  const [weights, setWeights] = useState<Record<string, number>>({});
  const [busy, setBusy] = useState(false);
  const [secs, setSecs] = useState(0);
  const [note, setNote] = useState("");
  const [fail, setFail] = useState<{ title: string; hint: string }>();
  const [password, setPassword] = useState("");
  const [turn, setTurn] = useState(0);
  const [guess, setGuess] = useState<number>();
  const [streak, setStreak] = useState(0);

  useEffect(() => {
    if (!busy) return;
    const t = setInterval(() => setSecs((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, [busy]);

  const rivals = items.filter((i) => !i.client);
  const quiz = rivals.length ? rivals[(turn * 7) % rivals.length] : undefined;
  const opts = quiz ? [Math.round(quiz.price * 0.075) * 10, quiz.price, Math.round(quiz.price * 0.13) * 10] : [];
  const choices = [...opts.slice(turn % 3), ...opts.slice(0, turn % 3)];
  const step = STAGES.findIndex((s) => s[0] === stage);
  const heat = report && !busy ? 100 : Math.max(8, ((step + 1) / STAGES.length) * 92);
  const grams = (i: Item) => ({ ...i, grams: weights[id(i)] || i.grams });
  const matches = report?.matches.map((m) => compare(grams(m.ours), grams(m.theirs))) ?? [];

  async function run() {
    setBusy(true); setSecs(0); setLog([]); setItems([]); setRanking([]); setReport(undefined); setNote(""); setFail(undefined); setStage("scout"); setTurn(0); setStreak(0); setGuess(undefined);
    try {
      const res = await fetch("/api/run", { method: "POST", headers: { "x-password": password } });
      if (!res.ok || !res.body) {
        setFail(res.status === 401 ? { title: "Wrong password", hint: "Enter the run password and retry." } : { title: `The server could not start the run (${res.status})`, hint: "Retry in a moment. If it continues, check the hosting logs." });
        setBusy(false);
        return;
      }
      const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
      let buf = "", finished = false;
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        const lines = (buf + value).split("\n");
        buf = lines.pop()!;
        for (const line of lines) {
          const m = JSON.parse(line);
          if (m.type === "stage") setStage(m.stage);
          if (m.type === "log") setLog((l) => [...l, m.msg]);
          if (m.type === "items") setItems((x) => [...x, ...m.items]);
          if (m.type === "ranking") setRanking(m.ranking);
          if (m.type === "error") { finished = true; setFail(m); }
          if (m.type === "done") {
            finished = true;
            const prev = JSON.parse(localStorage.getItem("prices") || "{}");
            setOld(prev); setReport(m.report);
            localStorage.setItem("lastReport", JSON.stringify({ at: new Date().toLocaleString(), report: m.report }));
            localStorage.setItem("prices", JSON.stringify({ ...prev, ...Object.fromEntries(m.report.items.map((i: Item) => [id(i), i.price])) }));
          }
        }
      }
      if (!finished) setFail({ title: "The run was cut off", hint: "The hosting time limit is the likely cause. Run it again." });
    } catch { setFail({ title: "Connection lost during the run", hint: "Check your internet connection and retry." }); }
    setBusy(false);
  }

  async function send(path: string, body: object) {
    setNote("Working");
    try {
      const res = await fetch(path, { method: "POST", headers: { "x-password": password }, body: JSON.stringify(body) });
      const text = await res.text();
      setNote(res.ok || res.status < 500 ? text.replace(/^Olostep: .*/s, "Olostep could not create the monitor. Retry shortly.") : "That service is unavailable right now. Retry shortly.");
    } catch { setNote("Connection problem. Retry."); }
  }
  function showLast() {
    const saved = JSON.parse(localStorage.getItem("lastReport") || "null");
    if (!saved) return setNote("No earlier successful run is saved in this browser.");
    setFail(undefined); setReport(saved.report); setItems(saved.report.items); setRanking(saved.report.ranking);
    setNote(`Showing saved results from ${saved.at}. These are not live prices.`);
  }
  const brief = () => ["*Proofer brief*", report!.summary, ...report!.actions.map((a) => `• ${a}`),
    ...matches.map((m) => `• ${m.ours.product} ${rs(m.ours.price)} vs ${m.theirs.shop} ${rs(m.theirs.price)}: ${m.gap > 0 ? "+" : ""}${m.gap}% ${m.perWeight ? "by weight" : "per item, weight unverified"} ${m.theirs.url}`),
    ...(report!.gaps.length ? ["*Coverage gaps*", ...report!.gaps] : [])].join("\n");

  return (
    <main>
      <header>
        <div>
          <h1>Proofer</h1>
          <p>Is your bread priced right? An agent reads Lahore’s bakery menus and shows you, with proof.</p>
          <input type="password" aria-label="Password" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} />
          <button onClick={run} disabled={busy}>{busy ? `Baking, ${secs}s` : "Run the agent"}</button>
        </div>
        <div className={busy ? "oven hot" : "oven"} aria-hidden="true"><div className="loaf" style={{ transform: `scale(${0.5 + heat / 200})` }} /><i style={{ width: `${heat}%` }} /></div>
      </header>

      <ol className="steps">{STAGES.map(([k, label], n) => <li key={k} className={busy && k === stage ? "on" : n < step || report ? "did" : ""}>{label}</li>)}</ol>
      {note && <p className="panel" role="status">{note}</p>}

      {fail && (
        <section className="panel error" role="alert">
          <h2>{fail.title}</h2>
          <p>{fail.hint}</p>
          <button onClick={run}>Try again</button>
          <button onClick={showLast}>Show last successful run</button>
        </section>
      )}

      {ranking.length > 0 && (
        <section className="panel">
          <h2>Who Crumbs is really up against</h2>
          <p>Scored by the agent from public search results. It reflects visibility, not sales.</p>
          {ranking.slice(0, 5).map((r, n) => (
            <div className="rank" key={r.name}>
              <b>{r.name}{n === 0 && <mark>Main rival</mark>}</b>
              <div className="bar"><i style={{ width: `${r.score}%` }} /></div>
              <span>{r.why} {r.source.startsWith("http") && <a href={r.source} target="_blank" rel="noreferrer">Source</a>}</span>
            </div>
          ))}
        </section>
      )}

      {busy && (
        <div className="split">
          <section className="panel">
            <h2>Guess the price</h2>
            {quiz ? (
              <>
                <p>{quiz.shop}: {quiz.product}</p>
                {choices.map((o, n) => <button key={n} disabled={guess !== undefined} className={guess !== undefined && o === quiz.price ? "right" : ""} onClick={() => { setGuess(o); setStreak(o === quiz.price ? streak + 1 : 0); }}>{rs(o)}</button>)}
                {guess !== undefined && <p>{guess === quiz.price ? "Spot on." : "Not this time."} Streak {streak}. <button onClick={() => { setTurn(turn + 1); setGuess(undefined); }}>Next loaf</button></p>}
              </>
            ) : <p>Rival prices are on their way.</p>}
          </section>
          <ul className="panel log" aria-live="polite">{log.slice(-7).reverse().map((l, n) => <li key={log.length - n}>{l}</li>)}</ul>
        </div>
      )}

      {report && (
        <>
          <section className="panel verdict">
            <h2>{report.summary}</h2>
            <ul>{report.actions.map((a) => <li key={a}>{a}</li>)}</ul>
            <button onClick={() => send("/api/slack", { text: brief() })}>Approve and send to Slack</button>
            <button onClick={() => send("/api/monitor", { urls: [...new Set(report.items.map((i) => i.url))] })}>Watch these pages daily</button>
          </section>
          {matches.length > 0 && <h2>Head to head</h2>}
          {matches.map((m, n) => (
            <div className="panel match" key={n}>
              {[m.ours, m.theirs].map((i, side) => (
                <div key={side}>
                  <a href={i.url} target="_blank" rel="noreferrer">{i.shop}: {i.product}</a>
                  <b>{rs(i.price)}</b>
                  <input type="number" aria-label={`Weight in grams, ${i.product}`} placeholder="Add grams" value={weights[id(i)] ?? i.grams ?? ""} onChange={(e) => setWeights({ ...weights, [id(i)]: Number(e.target.value) })} />
                </div>
              ))}
              <strong className={m.gap > 0 ? "up" : "down"}>{m.gap === 0 ? "Level" : `${Math.abs(m.gap)}% ${m.gap > 0 ? "higher" : "lower"}`}<small>{m.perWeight ? "compared by weight" : "per item, weight unverified"}</small></strong>
            </div>
          ))}
          {report.gaps.length > 0 && <section className="panel"><h2>Coverage gaps</h2><ul>{report.gaps.map((g) => <li key={g}>{g}</li>)}</ul></section>}
        </>
      )}

      <div className="shelf">
        {(busy ? items.slice(-8) : items).map((i) => (
          <a className="tag" key={id(i)} href={i.url} target="_blank" rel="noreferrer">
            <small>{i.shop}</small>{i.product}<b>{rs(i.price)}</b>
            {old[id(i)] && old[id(i)] !== i.price ? <em>was {rs(old[id(i)])}</em> : null}
          </a>
        ))}
      </div>
    </main>
  );
}
