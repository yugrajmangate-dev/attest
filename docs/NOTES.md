# Notes: Codegeist 2026 ("Attest")

## Why this idea
- Category "Apps for Specialized Industries" (regulated fintech/healthtech) is likely less crowded than Software Teams.
- Built around a Rovo agent with actions, to qualify for the "Best Agents" bonus ($1,500 x 6). Stretch: expose the actions over MCP (MCP bonus).

## Architecture (planned)
- `src/engine/`: pure evidence engine (done, tested). Requirements map to SOC 2 / ISO 27001 / HIPAA references (illustrative, not legal advice).
- Forge modules: `rovo:agent` "Attest" with actions `check-item-evidence`, `check-release`, `draft-evidence-page`; `jira:issuePanel` (UI Kit) with readiness score, checklist and fixes.
- Data: Jira REST (fields, labels, links, approvals via issue properties), dev info for PRs/builds, Confluence REST to create the evidence page.
- Demo story: a fintech team ships UPI refunds; Attest flags a missing security sign-off and rollback plan; the agent drafts the SOC 2 evidence page in Confluence.

## Log
- 2026-12-07: Forge CLI 16.0.0 installed globally. Engine + 6 node:test tests passing (`npm test`).
