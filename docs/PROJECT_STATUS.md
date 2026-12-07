# Status: 1-codegeist-2026 (Attest)

Submit by Tue Dec 22 (deadline Wed Dec 23, 1:30 AM IST).

## Done
- 2026-12-07: registration form prefilled (user ticks 2 agreement boxes + Register).
- 2026-12-07: evidence engine (`src/engine/`) and Jira adapter (`src/adapters/jira.js`).
- 2026-12-07: Forge app layer, written and tested locally, not yet deployed:
  - `manifest.yml`: Rovo agent "Attest", 3 actions (check-item-evidence, check-release, draft-evidence-page), a rovo:skill (`skills/audit-readiness-review`), Jira issue panel (UI Kit), CI web trigger. Passes the Forge CLI's own validator offline (`npm run validate`).
  - `src/service.js` use cases, `src/adapters/clients.js` (Jira v3, JQL search, issue properties, Confluence v2), `src/confluence/page.js` evidence page, `src/index.js` Forge handlers, `src/frontend/index.jsx` issue panel with sign-off buttons.
  - 28/28 tests passing (`npm test`); the UI type-checks against the real @forge/react types (`npm run typecheck`).

- 2026-12-08: `forge login` (user), Developer Space "Yugraj Mangate" created and Forge terms accepted (user's OK), app registered (id f4afb9ab-c28b-492f-a1c9-46bb0230adf4), deployed to development, installed in Jira and Confluence on the demo site https://one-atlas-itti.atlassian.net (expires 2027-03-07).
- 2026-12-08: verified on the real site: Rovo lists the Attest agent with its conversation starters; "Is work item CLSD-1 ready for audit?" ran the check-item action against Jira and answered with verdict, score, gap, fix and controls; the "Audit evidence" issue panel on CLSD-1 shows the same result and the sign-off buttons; no errors in `forge logs`.
- Checks 2026-12-08: 28 tests pass, `npm run typecheck` clean, `npm run validate` (now `forge lint`) reports no issues.

## Open issues
- Rovo lists "Attest" twice (one per installation, Jira and Confluence). Find out whether the Confluence install is needed for the Confluence API calls or whether the production install shows one agent.
- Forge CLI 16.0.0 on Node 26 works but is outside its supported range; 16.1.0 is available.

## Next (me)
1. Check the rovo:skill in Rovo and the draft-evidence-page action end to end (needs a Confluence space).
2. `forge variables set --encrypt ATTEST_CI_TOKEN`, plus a GitHub Actions example that posts PR and build evidence to the web trigger.
3. Demo data seeding script: project PAY, release 2.4.0, 4–5 work items with mixed evidence, Confluence space COMP.
4. Demo video script (under 5 min), Devpost text, installation link for judges.
