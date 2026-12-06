# Status: 1-codegeist-2026 (Attest)

Submit by Tue Dec 22 (deadline Wed Dec 23, 1:30 AM IST).

## Done
- 2026-12-07: registration form prefilled (user ticks 2 agreement boxes + Register).
- 2026-12-07: evidence engine (`src/engine/`) and Jira adapter (`src/adapters/jira.js`).
- 2026-12-07: Forge app layer, written and tested locally, not yet deployed:
  - `manifest.yml`: Rovo agent "Attest", 3 actions (check-item-evidence, check-release, draft-evidence-page), a rovo:skill (`skills/audit-readiness-review`), Jira issue panel (UI Kit), CI web trigger. Passes the Forge CLI's own validator offline (`npm run validate`).
  - `src/service.js` use cases, `src/adapters/clients.js` (Jira v3, JQL search, issue properties, Confluence v2), `src/confluence/page.js` evidence page, `src/index.js` Forge handlers, `src/frontend/index.jsx` issue panel with sign-off buttons.
  - 28/28 tests passing (`npm test`); the UI type-checks against the real @forge/react types (`npm run typecheck`).

## Waiting on user
- Atlassian developer account + free developer site (Jira + Confluence) + API token, then `forge login` in Terminal. Any time now: deploying early leaves time to fix surprises.

## Next (me), once logged in
1. `forge register` (replaces the placeholder app id), `forge deploy`, `forge install` on the developer site. Verify in the real product what tests cannot: rovo:skill availability, dev panel access, Node 26 vs the CLI's supported 22/24.
2. `forge variables set --encrypt ATTEST_CI_TOKEN`, plus a GitHub Actions example that posts PR and build evidence to the web trigger.
3. Demo data seeding script: project PAY, release 2.4.0, 4–5 work items with mixed evidence, Confluence space COMP.
4. Demo video script (under 5 min), Devpost text, installation link for judges.
