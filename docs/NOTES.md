# Notes: Codegeist 2026 ("Attest")

## Why this idea
- Category "Apps for Specialized Industries" (regulated fintech/healthtech) is likely less crowded than Software Teams.
- Built around a Rovo agent with actions, to qualify for the "Best Agents" bonus ($1,500 x 6). Stretch: expose the actions over MCP (MCP bonus).

## Architecture (built 2026-12-07, not yet deployed)
- `src/engine/`: pure evidence engine. Requirements map to SOC 2 / ISO 27001 / HIPAA references (illustrative, not legal advice).
- `src/adapters/jira.js`: raw Jira data (issue, remote links, dev panel, Attest's issue property) to the engine's work item; merges duplicate PRs by id.
- `src/adapters/clients.js`: Jira and Confluence REST clients with injected `request` + `route`, so the same code runs in Forge and in tests.
- `src/service.js`: use cases (check item, check release, record sign-off, draft page, ingest CI evidence) and compact agent outputs.
- `src/confluence/page.js`: evidence page in storage format (summary, work items with status lozenges, gaps with fixes, evidence by control).
- `src/index.js`: Forge handlers (3 Rovo actions, issue panel resolver, CI web trigger). `src/frontend/index.jsx`: UI Kit panel.
- Evidence sources: Jira fields and labels; Confluence links; sign-offs recorded in the panel (issue property `attest.evidence`, with name, account id and time; the assignee cannot sign off); PR reviews and builds pushed by CI to the web trigger (Bearer token from a Forge encrypted variable); the Jira development panel when Jira allows it.
- Demo story: a fintech team ships UPI refunds; Attest flags a missing security sign-off and rollback plan; the agent drafts the SOC 2 evidence page in Confluence.

## Log
- 2026-12-07: Forge CLI 16.0.0 installed globally. Engine + 6 node:test tests passing (`npm test`).
- 2026-12-07: Forge app layer written. The manifest is validated offline with the CLI's bundled `@forge/manifest` validator (`npm run validate`), because `forge lint` needs a login. It caught two rules: module keys must be unique across all module types (function keys now end in `-fn`), and a rovo:skill folder must match its SKILL.md `name`.
- 2026-12-07: `import Resolver from '@forge/resolver'` breaks under plain Node ESM (the default import is the CommonJS exports object); Forge's bundler hides this. Unwrapped with `.default ?? module` so tests can load `src/index.js`.
- 2026-12-07: the dev panel endpoint (`/rest/dev-status`) is internal and may refuse app tokens, so it is best-effort; CI evidence through the web trigger is the dependable path for PRs and builds.
- 2026-12-07: Jira search uses `POST /rest/api/3/search/jql` (the old `/search` endpoints were retired). Confluence pages use v2 `POST /wiki/api/v2/pages`; titles are unique per space, so a same-day rerun appends the time.
- Known limit: evidence updates are read-modify-write on one issue property, so two simultaneous writers could drop an update. Fine for the demo; production would use per-entry properties or Forge storage with retries.
- Forge CLI usage analytics set to off. The CLI warns that it supports Node 22/24 (this Mac has 26); if deploy misbehaves, run forge commands with Node 24.

## Forge platform as of 2026-12-08 (from developer.atlassian.com)
- Every new app must belong to a Developer Space; `forge register -s <id>` (list with `forge developer-spaces list`). Creating one needs only a name; the creator accepts responsibility for usage charges.
- Pricing: free allowance per app per month (200,000 GB-seconds of functions, 0.1 GB KVS reads and writes, 1 GB logs, 1 SQL compute hour; the Forge LLM API and containers have no free allowance). Usage counts in every environment, development included. Within the allowance no payment is needed; charges need a valid payment method, and without one an over-limit space only gets its apps disabled after 14 days. Rovo usage is paid from the customer site's Rovo allowance, not by the developer. Attest uses no Forge LLM, KVS or SQL, only Jira/Confluence REST and function compute, so it stays at $0.
- Developer site: `forge site provision` (or `forge install --demo-site`) creates a demo site with enterprise Jira, Confluence, JSM and Rovo plus seeded data, active 90 days, one per developer. go.atlassian.com/cloud-dev is the older option. The demo site solves Rovo access.
- `forge login` now uses a scoped API token ("Create API token with scopes", app "Forge").
- Runtime: the docs list `nodejs26.x` as recommended, but the installed CLI 16.0.0 (manifest schema 13.9.1) accepts only nodejs20/22/24.x, so the manifest stays on `nodejs24.x`. Revisit after a CLI update.

## First deploy, 2026-12-08: lessons
- `forge lint` (run by `forge deploy`) type-checks every file through the project's tsconfig.json with typescript-eslint, so tsconfig.json must include all of `src`. The strict panel check moved to tsconfig.frontend.json.
- `app.rovo` (tag, description up to 100 chars, keywords up to 50 chars in total) is required for apps with rovo:skill from Jan 5, 2027. The offline validator in CLI 16.0.0 rejects it, but the server accepts it and deploys work, so `npm run validate` is now `forge lint`.
- `forge site provision` reported "temporarily unavailable" but had created the site; running it again printed the existing site.
- Cross-product scopes need one install per product: `forge install -p Jira` and `-p Confluence`. With both installed, Rovo shows the agent twice.
- Signing in to the demo site uses the same Atlassian session as the developer console (no password).
