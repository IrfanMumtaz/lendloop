// Turns what a Convex call threw into what the UI shows (patterns/error-handling.md, ui-patterns §6).
import { ConvexError } from "convex/values";

export type FieldError = { field: string; rule: string; message: string };
export type Refusal = { kind: "refusal"; rule: string; message: string; availableFrom?: number };
export type Failure =
  | Refusal
  | { kind: "invalid"; fields: FieldError[] }
  | { kind: "unexpected" };

export function toFailure(e: unknown): Failure {
  if (e instanceof ConvexError) {
    const data = (typeof e.data === "string" ? safeParse(e.data) : e.data) as Partial<Failure> | null;
    if (data?.kind === "refusal" || data?.kind === "invalid") return data as Failure;
  }
  console.error(e);
  return { kind: "unexpected" };
}

function safeParse(s: string): unknown {
  try {
    return JSON.parse(s);
  } catch {
    return null;
  }
}

export const UNEXPECTED = "Something went wrong on our side and your change wasn't saved. Try again in a moment.";

export const fieldMap = (fields: FieldError[]): Record<string, string> =>
  Object.fromEntries(fields.map((f) => [f.field, f.message]));
