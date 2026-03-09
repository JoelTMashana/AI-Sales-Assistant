# Technical Debt Register

This document tracks the current technical debt in the repository based on the code as it exists today. The goal is to separate:

- prototype decisions that were useful to ship quickly
- debt that now blocks productization, reliability, or maintainability

## Priority Scale

- `P0` - blocks safe production rollout or multi-client/product expansion
- `P1` - high-value debt to address in the next delivery cycle
- `P2` - important cleanup once the main product flows are stable

## Debt Register

### P0. Catalogue and store scoping are not implemented end-to-end

**Why this matters**

The product is named like a reusable AI sales assistant, but the data model is still effectively single-store. That makes multi-client onboarding risky and creates the chance of cross-store catalogue contamination.

**Evidence**

- `src/app/api/import/route.ts` hard-codes `const storeId = "demo-store"`
- `src/app/client-portal/client-portal-core.tsx` submits `storeId`, but the backend ignores it
- `src/lib/searchProductsCore.ts` queries `products` with no `storeId` filter
- `src/config/brand-config.ts` and the chat prompts assume one brand, one catalogue, and one embed target

**Impact**

- Imported data is not safely partitioned by client/store
- Search can only scale cleanly for one catalogue
- Client portal routes imply multi-store support that the backend does not actually provide

**Recommended fix**

- Make `storeId` and `brandId` first-class across import, search, chat, and embed flows
- Include store scoping in Mongo queries and index design
- Move brand prompts/config out of source code and into data/config

### P0. Embed and cart integration are hard-coded to one environment

**Why this matters**

The assistant currently behaves like a single deployment embedded into a single storefront. That is brittle for local development, staging, self-hosting, or reuse across multiple client sites.

**Evidence**

- `public/widget.js` hard-codes the iframe URL
- `src/config/brand-config.ts` hard-codes both iframe URL and parent origin
- `src/app/controllers/useShoppingAssistantController.ts` checks a literal origin string instead of a shared config source
- `src/app/api/cart/add/route.ts` is only a stub that logs the request and returns success

**Impact**

- Embed setup changes require code edits instead of configuration
- Cart behavior is not production-ready
- Environment drift is likely between widget, frontend config, and host storefront integration

**Recommended fix**

- Move iframe URL, allowed origins, and integration settings into environment-aware config
- Define a typed `postMessage` contract shared by widget, assistant, and host storefront
- Replace the cart stub with an adapter or a real backend integration path

### P0. Expensive and auth-sensitive routes are missing production hardening

**Why this matters**

Several routes call paid external services or handle authentication, but the codebase does not yet have real abuse protection or operational controls around them.

**Evidence**

- `src/app/api/chat/route.ts` calls OpenAI with no visible rate limiting
- `src/app/api/try-on/route.ts` calls Gemini with no app-level throttling beyond provider responses
- `src/app/api/auth/login/route.ts` and `src/app/api/auth/register/route.ts` have no visible brute-force protection
- `src/app/api/import/route.ts` can trigger bulk embedding work without visible safeguards
- `src/app/api/test/rate-limit/route.ts` exists as a simulation, but there is no real limiter wired into production routes
- Debug logging is scattered across server and client code

**Impact**

- Cost spikes from abuse or accidental traffic
- Brute-force and spam risk on auth endpoints
- Noisy logs and weak observability under failure

**Recommended fix**

- Add per-IP and per-session throttling for auth, chat, try-on, and import
- Add structured request logging and request IDs
- Strip or gate debug logging outside explicit debug mode
- Add provider-level timeout and retry policy where appropriate

### P1. There is no automated test coverage for critical flows

**Why this matters**

The main user journeys are API- and integration-heavy, but there is no automated safety net in the repository for refactors or production fixes.

**Evidence**

- No test or spec files are present in `src/` or `scripts/`
- Critical flows depend on multiple services and state transitions:
  - auth
  - CSV import
  - vector search
  - try-on
  - iframe/cart messaging

**Impact**

- Regressions are likely during feature work
- Refactoring high-risk areas is expensive
- Production behavior has to be validated manually

**Recommended fix**

- Add API integration tests for auth, import, search, and try-on
- Add one or two end-to-end tests for the primary shopping flow and beta auth flow
- Add fixture-based tests for search filter parsing and catalogue import normalization

### P1. Beta try-on history exists in schema only, not in product behavior

**Why this matters**

The backend creates a `tryon_events` collection and the frontend shows a history panel, but the two are not connected. This is debt because the UI implies a capability that the backend does not support.

**Evidence**

- `scripts/init-beta-schema.mjs` creates `tryon_events` and related indexes
- `src/app/beta/components/beta-history-panel.tsx` renders `mockLooks`
- `src/app/api/try-on/route.ts` consumes credits but does not persist event history for later retrieval

**Impact**

- Users cannot see actual prior try-ons
- Support/debugging lacks an audit trail
- Analytics around usage, failures, and credit burn are missing

**Recommended fix**

- Persist try-on attempts and outcomes to `tryon_events`
- Add an API to fetch user history
- Replace mock history cards with real data
- Decide what image/result metadata is safe to retain and for how long

Reference plan:

- `TRYON_EVENTS_AND_HISTORY_PLAN.md`

### P1. Brand behavior is deeply hard-coded

**Why this matters**

The project is currently a productized prototype for one brand, but the codebase presents itself as a general assistant. Brand identity, prompts, and commerce behavior are embedded directly in source code.

**Evidence**

- `src/config/brand-config.ts` is fixed to The Episodes Project
- `src/app/api/chat/prompts/prompts.ts` is strongly tailored to a specific brand voice and product narrative
- Default search queries and welcome copy are brand-specific

**Impact**

- Any new brand onboarding requires code edits and redeploys
- Prompt updates are coupled to frontend/backend releases
- It is difficult to separate platform logic from brand logic

**Recommended fix**

- Introduce a brand pack model for prompts, copy, search defaults, and embed settings
- Load brand configuration by `brandId` or `storeId`
- Keep platform logic generic and isolate brand-specific content

### P1. Search and import quality are brittle and under-validated

**Why this matters**

The search pipeline works for the current catalogue shape, but several parts are manual or narrow enough that they will become hard to maintain as data or brand requirements expand.

**Evidence**

- `src/app/api/import/route.ts` validates CSV headers but not full row schema quality
- `src/app/api/import/route.ts` contains a mojibake currency string (`Â£`) in embedding text generation
- `src/lib/searchProductsCore.ts` parses `gender` but never applies it to the Mongo filter
- `src/lib/searchProductsCore.ts` relies on a narrow hard-coded color vocabulary and category synonym map
- Product vector index creation is manual rather than bootstrapped alongside the rest of the database setup

**Impact**

- Search relevance will degrade as catalogue diversity grows
- Bad data can enter the catalogue more easily than it should
- Onboarding a new store requires hidden operational knowledge

**Recommended fix**

- Add row-level schema validation and import error reporting
- Normalize product attributes into consistent enums/fields
- Apply intended structured filters consistently
- Script the `products` collection/index bootstrap path
- Add search relevance test fixtures against representative catalogue data

### P2. The voice stack is half-built and not productized

**Why this matters**

There is significant code for recording, transcription, playback, and orchestration, but the voice UI is not mounted in the shipped pages and the audio modules still carry TODO markers.

**Evidence**

- TODO markers in:
  - `src/app/audio/voice-flow.ts`
  - `src/app/audio/recorder.ts`
  - `src/app/audio/player.ts`
  - `src/app/utils/audio.ts`
- `src/app/components/voice-panel.tsx` exists, but no route currently mounts it
- Voice-related files contain extensive debug logging

**Impact**

- Dead or half-shipped code increases maintenance cost
- The product surface is unclear for future contributors
- Debug output adds noise without delivering a live feature

**Recommended fix**

- Decide explicitly whether voice is shipping soon
- If yes, finish it behind a feature flag and add tests
- If not, remove or isolate the code from the main product surface

### P2. API surface and product polish need consolidation

**Why this matters**

There are a few overlapping or unfinished surfaces that are not severe on their own, but together they create friction for future maintenance and onboarding.

**Evidence**

- Both `src/app/api/me/route.ts` and `src/app/api/auth/me/route.ts` exist with overlapping responsibilities
- `src/app/layout.tsx` still uses default app metadata
- `src/app/client-portal/client-portal-core.tsx` contains a "coming soon" placeholder area
- `src/app/beta/try-on/page.tsx` is intentionally mobile-only and shows a desktop placeholder

**Impact**

- API responsibilities are less clear than they should be
- The application surface feels partially unfinished
- Small inconsistencies accumulate into higher cognitive load

**Recommended fix**

- Consolidate overlapping profile/session endpoints
- Set real metadata and cleanup remaining placeholder text
- Define which surfaces are intentionally unsupported versus unfinished

## Suggested Implementation Order

1. Fix store scoping and brand/config isolation
2. Replace hard-coded embed/cart integration with environment-aware adapters
3. Add real rate limiting and operational controls
4. Add automated tests around auth, search, import, and try-on
5. Persist try-on events and replace mock history
6. Tighten import/search validation and bootstrap
7. Make a ship/remove decision on voice

## Definition Of Done For This Debt Pass

A meaningful first debt-reduction milestone would look like this:

- `storeId` is real and enforced across import/search/chat
- embed/cart config is not hard-coded in source
- auth/chat/try-on/import routes have real throttling
- at least one automated test covers each critical flow
- beta history is backed by real persisted data
- brand logic is configurable instead of source-bound
