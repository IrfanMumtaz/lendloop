<!--
OWNER: Knowledge Base Writer (only)
This file is a SINGLETON — this topic lives here and nowhere else. Feature
docs must link to specific sections here, never restate this content.
-->

# Pattern: Auth Patterns

## When to use
Any feature touching sign-in, the caller's identity, roles, statuses, ownership or the display-name step. Rules: BR-1 to BR-5, BR-12 to BR-15, BR-45, BR-49. Components: `architecture/service-boundaries.md`.

## Convention

### 1. Identity (Clerk → Convex)
- Clerk issues a JWT from a JWT template named `convex`. The template includes the `email` and `email_verified` claims.
- `convex/auth.config.ts` trusts the issuer `CLERK_JWT_ISSUER_DOMAIN` with `applicationID: "convex"`.
- The web app wraps the app in `ConvexProviderWithClerk`. Clerk middleware sends signed-out people on signed-in routes to sign-in. That is convenience only; Convex decides (BR-3).
- An Account is found by `identity.subject` (the Clerk user ID). The Account's email is the `email` claim, lower-cased. An identity whose email isn't verified is refused.

### 2. Account resolution
- After sign-in, the web app calls `accounts.resolve` once per session.
- It is idempotent:
  - It creates the Account if missing.
  - It applies BR-2 while the Account has no role.
  - It does nothing once a role is set (BR-1).
- `accounts.me` returns the caller's state (§3) and display name. The web app routes on it (`patterns/ui-patterns.md` §2, §7).

### 3. Caller states and access builders
Every public Convex function is defined with exactly one access builder. Builders are wrappers around `query`/`mutation`/`action`. Each one resolves the caller first and refuses before the handler runs. A raw `query`/`mutation`/`action` is never exported as public.

| Caller state | Determined by | Builders that let it through |
|---|---|---|
| Visitor | No identity | `publicQuery` |
| Unresolved | Identity, no Account | `accountMutation` (only `accounts.resolve`) |
| No role (lapsed invitee, or not yet resolved) | Account role none | `accountQuery`, `accountMutation` (only `accounts.me`, `accounts.resolve`) |
| Deactivated Admin | Admin, deactivated | `accountQuery` (only `accounts.me`) |
| Blocked Neighbor | Neighbor, Blocked | `accountQuery`; `blockedNeighborAllowed` functions only: `loans.listMine` (Active loans only), `loans.markReturned`, `loans.cancel` (BR-45) |
| Needs display name | Active Neighbor or active Admin with no display name | `accountQuery`, `accountMutation` (only `accounts.me`, `accounts.setDisplayName`) (BR-49) |
| Active Neighbor | Neighbor, Active, display name set | `neighborQuery`, `neighborMutation`, `neighborAction`, `memberQuery` |
| Active Admin | Admin, active, display name set | `adminQuery`, `adminMutation`, `adminAction`, `memberQuery` |

- `memberQuery` serves functions open to both active Neighbors and active Admins, e.g. the board (BR-22).
- `blockedNeighborAllowed: true` is an option on `neighborQuery` and `neighborMutation`. It is set only on the three functions above.
- A refused caller gets the refusal from `patterns/error-handling.md` §1, with the rule that stopped them:

  | Situation | Rule |
  |---|---|
  | Signed out on a signed-in function | BR-3 |
  | Lapsed invitee | BR-12 |
  | Deactivated Admin | BR-14 |
  | Blocked Neighbor | BR-45 |
  | No display name | BR-49 |
  | Admin on a lending action | BR-4 |
  | Neighbor on an Admin function | BR-3 |

### 4. Ownership
- After the builder, the handler checks ownership against the caller's Account ID (lender, borrower) before any other rule (BR-5). Ownership is never taken from arguments the client sent.
- Order of checks in a handler: builder (role, status, display name) → argument validation → ownership → state rules (e.g. BR-19, BR-28, BR-31). The first failure refuses and nothing changes (BR-3).

### 5. Personal data in results
- Display names: only in results for signed-in callers, never from `publicQuery` (BR-6, BR-49).
- Account emails: only in `admin*` results (BR-49).
- Block reasons: only in `admin*` results (BR-44).

### 6. Machine callers
- HTTP actions (n8n) carry no Clerk identity. They verify the signature first (`patterns/api-conventions.md` §4), then call `internal*` functions.
- Scheduler and cron jobs call `internal*` functions only.

## Minimal example
```ts
// convex/loans.ts
export const markReturned = neighborMutation({
  blockedNeighborAllowed: true,               // BR-45
  args: { loanId: v.id("loans") },
  handler: async (ctx, { loanId }) => {
    const loan = await ctx.db.get(loanId);
    if (!loan || loan.lenderId !== ctx.account._id)
      throw refusal("BR-31", "Only the lender can mark this loan returned.");
    if (loan.status !== "active")
      throw refusal("BR-29", "This loan has already ended, so it can't be marked returned.");
    if (utcToday(ctx.now) < loan.startDate)
      throw refusal("BR-31", "You can mark this returned once the loan has started.",
                    { availableFrom: utcDayStart(loan.startDate) });
    // … update, create the loanReturned run (patterns/error-handling.md §4)
  },
});
```
