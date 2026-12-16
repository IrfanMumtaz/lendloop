"use client";
import { useState } from "react";

/** "Show more": the number of batches to ask the server for (patterns/api-conventions.md, Pagination). */
export function useBatches() {
  const [batches, setBatches] = useState(1);
  return { batches, more: () => setBatches((b) => Math.min(40, b + 1)), reset: () => setBatches(1) };
}
