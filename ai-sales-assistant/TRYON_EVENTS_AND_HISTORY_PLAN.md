# Try-On Events And History Plan

This plan is for after outreach starts. It is intentionally scoped so beta feedback is not blocked on building a full history backend first.

## Current Product Decision

- Start outreach now
- Do not block beta on user-facing history
- If building one backend layer next, build **event logging first**
- Only build saved history after beta usage shows it is valuable

## Why This Order

Right now the highest-value questions are:

- are people reaching a successful try-on?
- where do they drop off?
- do blocked users convert to login?
- do users come back after first use?
- do users actually want saved history, or are we assuming they do?

Event logging answers those questions faster and cheaper than building full history storage first.

## Phase 1: Add Minimal Try-On Analytics

### Goal

Instrument the beta so we can measure real usage and decide whether history is worth building next.

### Event Model

Log one event per meaningful user action.

Recommended events:

- `session_started`
- `selfie_uploaded`
- `garment_uploaded`
- `generate_clicked`
- `generation_succeeded`
- `generation_failed`
- `generation_blocked`
- `result_opened`

### Minimal Event Fields

```ts
{
  _id: ObjectId,
  timestamp: Date,
  event: string,

  sessionId: string,
  userId: ObjectId | null,
  tryonId: string | null,

  meta: {
    isAuthenticated: boolean,
    entryPoint: "beta_try_on" | "main_product_card",
    deviceType?: "mobile" | "tablet" | "desktop",
    browser?: string,
    latencyMs?: number,
    errorCode?: string,
    reason?: string
  }
}
```

### Reason Codes

Use `meta.reason` for blocked/failed outcomes:

- `auth_required`
- `no_credits`
- `invalid_input`
- `rate_limited`
- `model_error`
- `network_error`

### Where To Instrument

Frontend:

- `src/app/beta/try-on/page.tsx`
- `src/app/beta/components/try-on-generator-card.tsx`

Backend:

- `src/app/api/try-on/route.ts`

Suggested helper:

- `src/lib/tryon-events.ts`

### What Phase 1 Should Answer

- how many sessions reach `generate_clicked`
- success rate from click to generated result
- average try-on latency
- top failure/block reasons
- guest vs logged-in behavior
- whether users open the generated result after success

## Phase 2: Review Beta Signal Before Building History

Only move to history if at least one of these becomes true:

- users explicitly ask for saved looks/history
- repeat usage becomes common enough that re-finding results is a real problem
- support/debugging needs an audit trail beyond event metadata
- retention appears limited by lack of persistence

Questions to review:

- are users returning after first try-on?
- are users logging in mainly for more credits, or asking for saved outputs?
- is there enough success volume to justify result storage costs?

## Phase 3: Build Real History Only If Usage Justifies It

### Scope

Add a real saved-looks backend for authenticated users.

### Requirements

- persist result metadata and ownership
- store generated images in object storage, not MongoDB
- save `resultImageUrl`
- add API to fetch a user's try-on history
- replace mock data in `src/app/beta/components/beta-history-panel.tsx`

### Suggested History Record

```ts
{
  _id: ObjectId,
  userId: ObjectId,
  tryonId: string,
  createdAt: Date,
  status: "success" | "failed" | "blocked",
  resultImageUrl: string | null,
  garmentPrompt: string | null,
  entryPoint: "beta_try_on" | "main_product_card"
}
```

## Non-Goals For Beta

Do not build these before outreach unless user feedback forces it:

- full saved history UI backed by persistent image storage
- download/share tracking before download/share exists as a real product action
- storage of raw selfie uploads in MongoDB
- storage of raw garment uploads in MongoDB
- over-detailed analytics that are expensive to maintain

## Suggested Implementation Order

1. Outreach now
2. Hide or clearly label mock history if needed
3. Add minimal event logging
4. Collect beta feedback and usage data
5. Decide whether history is truly a top-three next feature
6. If yes, build persistent result storage and real history UI

## Definition Of Done For Phase 1

Phase 1 is done when:

- every beta session gets a `sessionId`
- every try-on attempt gets a `tryonId`
- success, failure, and blocked outcomes are logged
- latency is captured for successful generations
- event data is queryable enough to review funnel and failure reasons
