// "Show more" lists (patterns/api-conventions.md §2, ui-patterns §9). The web app asks for a
// number of batches; the server returns that many batches (clamped) through the list's index,
// plus whether more exist. Growing the count keeps every loaded row live (Convex queries are
// reactive) and the order fixed by the index.
import { v } from "convex/values";

export const showMoreArgs = { batches: v.optional(v.number()) };

const MAX_BATCHES = 40;

export function limitFor(batchSize: number, batches: number | undefined): number {
  const n = Math.min(Math.max(Math.floor(batches ?? 1), 1), MAX_BATCHES);
  return n * batchSize;
}

export function page<T>(rows: T[], limit: number) {
  return { items: rows.slice(0, limit), hasMore: rows.length > limit };
}

/** Merges two lists already sorted newest first by _creationTime. */
export function mergeNewestFirst<T extends { _creationTime: number }>(a: T[], b: T[]): T[] {
  const out: T[] = [];
  let i = 0;
  let j = 0;
  while (i < a.length || j < b.length) {
    if (j >= b.length || (i < a.length && a[i]!._creationTime >= b[j]!._creationTime)) out.push(a[i++]!);
    else out.push(b[j++]!);
  }
  return out;
}
