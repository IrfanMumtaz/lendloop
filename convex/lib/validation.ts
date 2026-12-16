// Field validators shared by the browser and the server (patterns/error-handling.md §2, §3),
// so counters and messages match exactly. Lengths are Unicode code points after trimming.

export type FieldError = { field: string; rule: string; message: string };

export const normalize = (s: string): string => s.trim();
export const textLength = (s: string): number => [...s].length;

type TextSpec = {
  field: string;
  rule: string;
  min: number;
  max: number;
  /** "The name", "The description" … used in messages. */
  subject: string;
  /** Message when empty / too short. */
  tooShort: string;
};

export const TEXT_SPECS = {
  displayName: {
    field: "displayName",
    rule: "BR-49",
    min: 2,
    max: 40,
    subject: "Your display name",
    tooShort: "Your display name needs at least 2 characters.",
  },
  listingName: {
    field: "name",
    rule: "BR-17",
    min: 1,
    max: 60,
    subject: "The name",
    tooShort: "Give the tool a name.",
  },
  description: {
    field: "description",
    rule: "BR-17",
    min: 1,
    max: 280,
    subject: "The description",
    tooShort: "Add a short description of the tool.",
  },
  loanCancelReason: {
    field: "reason",
    rule: "BR-30",
    min: 1,
    max: 280,
    subject: "The reason",
    tooShort: "Say why you're cancelling. A reason is needed to cancel a loan.",
  },
  requestCancelReason: {
    field: "reason",
    rule: "BR-27",
    min: 0,
    max: 280,
    subject: "The reason",
    tooShort: "",
  },
  blockReason: {
    field: "reason",
    rule: "BR-44",
    min: 1,
    max: 280,
    subject: "The block reason",
    tooShort: "Give a block reason. Only Admins will see it.",
  },
} satisfies Record<string, TextSpec>;

export type TextSpecName = keyof typeof TEXT_SPECS;

/** Checks one free-text value. Returns null when valid. */
export function checkText(spec: TextSpecName, raw: string | undefined | null): FieldError | null {
  const s: TextSpec = TEXT_SPECS[spec];
  const value = normalize(raw ?? "");
  const len = textLength(value);
  if (len < s.min) return { field: s.field, rule: s.rule, message: s.tooShort };
  if (len > s.max)
    return {
      field: s.field,
      rule: s.rule,
      message: `${s.subject} can be at most ${s.max} characters. Shorten it by ${len - s.max}.`,
    };
  return null;
}

export function checkChoice<T extends string>(
  field: string,
  rule: string,
  allowed: readonly T[],
  value: string | undefined | null,
  label: string,
): FieldError | null {
  if (!value || !(allowed as readonly string[]).includes(value))
    return { field, rule, message: `Choose a ${label} from the list.` };
  return null;
}

export const collect = (...errors: (FieldError | null)[]): FieldError[] =>
  errors.filter((e): e is FieldError => e !== null);
