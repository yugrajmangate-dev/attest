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
- Done 2026-12-08: Atlassian developer account (developer console works; no Developer Space yet).
- Scoped API token (id.atlassian.com/manage-profile/security/api-tokens, "Create API token with scopes", app "Forge", recommended scopes), then `forge login` in Terminal.
- OK for three account actions: create a Developer Space (its creator is "responsible for any applicable usage charges"; $0 within the free allowance, no card asked), accept the Forge terms in `forge register`, and create the 90-day demo site (`forge site provision`: Jira, Confluence, JSM and Rovo with seeded data).

## Next (me), once logged in
1. `forge register` (replaces the placeholder app id; needs the Developer Space id), `forge site provision`, `forge deploy`, `forge install` on the demo site. Verify in the real product what tests cannot: rovo:skill availability, dev panel access, Node 26 vs the CLI's supported 22/24.
2. `forge variables set --encrypt ATTEST_CI_TOKEN`, plus a GitHub Actions example that posts PR and build evidence to the web trigger.
3. Demo data seeding script: project PAY, release 2.4.0, 4–5 work items with mixed evidence, Confluence space COMP.
4. Demo video script (under 5 min), Devpost text, installation link for judges.
