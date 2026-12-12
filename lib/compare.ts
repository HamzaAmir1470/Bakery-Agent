import type { Item, Match } from "./agent";
export function compare(ours: Item, theirs: Item): Match {
  const perWeight = !!(ours.grams && theirs.grams);
  const ratio = (ours.price / theirs.price) * (perWeight ? theirs.grams! / ours.grams! : 1);
  return { ours, theirs, perWeight, gap: Math.round((ratio - 1) * 100) };
}
