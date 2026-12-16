// Shared by the server and the web app (patterns/api-conventions.md §2).
export const BATCH_SIZE = {
  board: 24,
  myListings: 24,
  myRequests: 25,
  incomingRequests: 25,
  loans: 25,
  admin: 25,
} as const;

export const CATEGORIES = [
  "powerTools",
  "handTools",
  "garden",
  "kitchen",
  "camping",
  "cleaning",
  "other",
] as const;
export type Category = (typeof CATEGORIES)[number];

export const CATEGORY_LABELS: Record<Category, string> = {
  powerTools: "Power tools",
  handTools: "Hand tools",
  garden: "Garden",
  kitchen: "Kitchen",
  camping: "Camping",
  cleaning: "Cleaning",
  other: "Other",
};

export const CONDITIONS = ["new", "likeNew", "good", "fair", "worn"] as const;
export type Condition = (typeof CONDITIONS)[number];

export const CONDITION_LABELS: Record<Condition, string> = {
  new: "New",
  likeNew: "Like new",
  good: "Good",
  fair: "Fair",
  worn: "Worn",
};

export const MAX_PHOTOS = 3; // BR-17
export const MAX_PHOTO_BYTES = 2 * 1024 * 1024; // BR-17
export const PHOTO_FORMATS = ["jpg", "jpeg", "png", "webp"] as const; // BR-17
export const PHOTO_MIME_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;

export const MAX_ATTEMPTS = 4; // first attempt + 3 automatic retries (BR-42)
export const DISPATCH_REPLY_TIMEOUT_MS = 10_000;
export const SIGNATURE_MAX_SKEW_SECONDS = 300;
