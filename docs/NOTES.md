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
