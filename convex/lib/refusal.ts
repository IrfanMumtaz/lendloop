// Refusals and field-validation errors (patterns/error-handling.md §1, §2).
import { ConvexError } from "convex/values";
import type { FieldError } from "./validation";

export type Refusal = {
  kind: "refusal";
  rule: string;
  message: string;
  /** Epoch-ms instant when the action becomes possible; the web app shows it in local time. */
  availableFrom?: number;
};

export type Invalid = { kind: "invalid"; fields: FieldError[] };

export function refusal(rule: string, message: string, extra?: { availableFrom?: number }) {
  const data: Refusal = { kind: "refusal", rule, message };
  if (extra?.availableFrom !== undefined) data.availableFrom = extra.availableFrom;
  return new ConvexError(data);
}

export function invalid(fields: FieldError[]) {
  return new ConvexError<Invalid>({ kind: "invalid", fields });
}

/** Throws one "invalid" error listing every bad field, if any. */
export function assertValid(fields: FieldError[]): void {
  if (fields.length > 0) throw invalid(fields);
}

export function isRefusal(e: unknown): e is ConvexError<Refusal> {
  return e instanceof ConvexError && (e.data as { kind?: string })?.kind === "refusal";
}

export function isInvalid(e: unknown): e is ConvexError<Invalid> {
  return e instanceof ConvexError && (e.data as { kind?: string })?.kind === "invalid";
}
