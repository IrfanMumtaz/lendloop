// Schema: patterns/db-schema-conventions.md. Entities: architecture/data-model.md.
import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export const roleV = v.union(v.literal("neighbor"), v.literal("admin"), v.literal("none"));
export const categoryV = v.union(
  v.literal("powerTools"),
  v.literal("handTools"),
  v.literal("garden"),
  v.literal("kitchen"),
  v.literal("camping"),
  v.literal("cleaning"),
  v.literal("other"),
);
export const conditionV = v.union(
  v.literal("new"),
  v.literal("likeNew"),
  v.literal("good"),
  v.literal("fair"),
  v.literal("worn"),
);
export const listingStateV = v.union(v.literal("current"), v.literal("deleted"), v.literal("removed"));
export const requestStatusV = v.union(
  v.literal("pending"),
  v.literal("approved"),
  v.literal("declined"),
  v.literal("cancelled"),
);
export const loanStatusV = v.union(v.literal("active"), v.literal("returned"), v.literal("cancelled"));
export const invitationStatusV = v.union(
  v.literal("pending"),
  v.literal("accepted"),
  v.literal("cancelled"),
  v.literal("released"),
);
export const runKindV = v.union(
  v.literal("requestNotification"),
  v.literal("overdueReminder"),
  v.literal("invitationEmail"),
  v.literal("dailyOverdue"),
);
export const runStatusV = v.union(
  v.literal("pending"),
  v.literal("dispatched"),
  v.literal("retryScheduled"),
  v.literal("delivered"),
  v.literal("failed"),
);
export const eventV = v.union(
  v.literal("requestCreated"),
  v.literal("requestApproved"),
  v.literal("requestDeclined"),
  v.literal("requestAutoDeclined"),
  v.literal("requestCancelledByBorrower"),
  v.literal("requestCancelledListingGone"),
  v.literal("requestCancelledPartyBlocked"),
  v.literal("loanCancelledByLender"),
  v.literal("loanCancelledByBorrower"),
  v.literal("loanReturned"),
  v.literal("overdueReminder"),
);

export default defineSchema({
  accounts: defineTable({
    clerkUserId: v.string(),
    email: v.string(), // lower-cased
    displayName: v.optional(v.string()), // BR-49
    role: roleV, // BR-1, BR-2
    neighborStatus: v.optional(v.union(v.literal("active"), v.literal("blocked"))),
    blockReason: v.optional(v.string()), // BR-44, Admins only
    blockedAt: v.optional(v.number()),
    adminStatus: v.optional(v.union(v.literal("active"), v.literal("deactivated"))),
    trustedLender: v.boolean(), // BR-24
  })
    .index("by_clerkUserId", ["clerkUserId"])
    .index("by_email", ["email"])
    .index("by_role", ["role"]),

  adminInvitations: defineTable({
    email: v.string(), // lower-cased
    status: invitationStatusV, // Expired is derived: pending and expiresAt passed (BR-9)
    sentById: v.id("accounts"),
    sentAt: v.number(),
    expiresAt: v.number(),
    decidedById: v.optional(v.id("accounts")), // who accepted, cancelled or released it
    decidedAt: v.optional(v.number()),
  })
    .index("by_email", ["email"])
    .index("by_status", ["status"]),

  listings: defineTable({
    lenderId: v.id("accounts"),
    name: v.string(),
    category: categoryV,
    condition: conditionV,
    description: v.string(),
    photoIds: v.array(v.string()), // Cloudinary public IDs, 0 to 3 (BR-17)
    state: listingStateV, // BR-21
    stateChangedById: v.optional(v.id("accounts")),
    stateChangedAt: v.optional(v.number()),
    // Copied index fields (patterns/db-schema-conventions.md §3).
    onBoard: v.boolean(),
    trustRank: v.union(v.literal(0), v.literal(1)),
  })
    .index("by_onBoard", ["onBoard"])
    .index("by_onBoard_trustRank", ["onBoard", "trustRank"])
    .index("by_onBoard_category_trustRank", ["onBoard", "category", "trustRank"])
    .index("by_lenderId", ["lenderId"])
    .index("by_lenderId_state", ["lenderId", "state"]),

  borrowRequests: defineTable({
    listingId: v.id("listings"),
    borrowerId: v.id("accounts"),
    lenderId: v.id("accounts"),
    startDate: v.string(), // YYYY-MM-DD, UTC day
    endDate: v.string(),
    status: requestStatusV,
    cancelReason: v.optional(v.string()),
    cancelCause: v.optional(
      v.union(v.literal("borrower"), v.literal("listingGone"), v.literal("partyBlocked")),
    ),
    decidedAt: v.optional(v.number()),
    loanId: v.optional(v.id("loans")),
  })
    .index("by_listingId_status", ["listingId", "status"])
    .index("by_borrowerId", ["borrowerId"])
    .index("by_borrowerId_status", ["borrowerId", "status"])
    .index("by_lenderId", ["lenderId"])
    .index("by_lenderId_status", ["lenderId", "status"]),

  loans: defineTable({
    requestId: v.id("borrowRequests"),
    listingId: v.id("listings"),
    lenderId: v.id("accounts"),
    borrowerId: v.id("accounts"),
    startDate: v.string(),
    endDate: v.string(),
    status: loanStatusV,
    cancelledById: v.optional(v.id("accounts")),
    cancelReason: v.optional(v.string()),
    endedAt: v.optional(v.number()), // returned or cancelled at
  })
    .index("by_listingId_status", ["listingId", "status"])
    .index("by_lenderId", ["lenderId"])
    .index("by_borrowerId", ["borrowerId"])
    .index("by_lenderId_status", ["lenderId", "status"])
    .index("by_borrowerId_status", ["borrowerId", "status"])
    .index("by_status", ["status"])
    .index("by_status_endDate", ["status", "endDate"]),

  automationRuns: defineTable({
    kind: runKindV,
    event: v.optional(eventV),
    idempotencyKey: v.string(),
    recipientId: v.optional(v.id("accounts")),
    requestId: v.optional(v.id("borrowRequests")),
    loanId: v.optional(v.id("loans")),
    invitationId: v.optional(v.id("adminInvitations")),
    runDay: v.optional(v.string()), // daily overdue run
    // Message fields snapshotted when the run is created (BR-36). Never another account's email.
    payload: v.optional(v.any()),
    emailStatus: v.optional(v.union(v.literal("pending"), v.literal("sent"), v.literal("failed"))),
    logStatus: v.optional(v.union(v.literal("pending"), v.literal("written"))),
    status: runStatusV,
    attempts: v.number(),
    adminRetry: v.boolean(),
    nextAttemptAt: v.optional(v.number()),
    lastAttemptAt: v.optional(v.number()),
    lastError: v.optional(v.string()),
    currentExecutionId: v.optional(v.string()),
    executionIds: v.array(v.string()),
    deliveredAt: v.optional(v.number()),
  })
    .index("by_idempotencyKey", ["idempotencyKey"])
    .index("by_status", ["status"])
    .index("by_status_nextAttemptAt", ["status", "nextAttemptAt"])
    .index("by_executionId", ["currentExecutionId"])
    .index("by_loanId", ["loanId"])
    .index("by_kind_status", ["kind", "status"])
    .index("by_kind_runDay", ["kind", "runDay"]),

  loggedMockNotifications: defineTable({
    runId: v.id("automationRuns"),
    recipientId: v.id("accounts"),
    event: eventV,
    message: v.string(), // as n8n wrote it
    sentAt: v.number(),
    requestId: v.optional(v.id("borrowRequests")),
    loanId: v.optional(v.id("loans")),
  })
    .index("by_runId", ["runId"])
    .index("by_loanId", ["loanId"])
    .index("by_recipientId", ["recipientId"]),
});
