# Status: 1-codegeist-2026 (Attest)

Submit by Tue Dec 22 (deadline Wed Dec 23, 1:30 AM IST).

## Done
- 2026-12-07: registration form prefilled (user ticks 2 agreement boxes + Register).
- 2026-12-07: Forge CLI 16.0.0 installed; evidence engine in `src/engine/` with 6 passing tests (`npm test`).
- 2026-12-07: Jira adapter `src/adapters/jira.js` (ADF description to text, dev-panel PRs/builds, Confluence remote links, app evidence property) + 4 tests; 10/10 passing, including adapter-to-engine end to end.

## Waiting on user
- Atlassian developer account, free developer site and API token; then `forge login` in Terminal.

## Next (me)
1. `forge create` (Rovo agent template) or `forge register`, wire manifest: rovo:agent + actions + jira:issuePanel.
2. Wire the adapter to real Jira calls via @forge/api (issue, remotelink, dev-status, issue property).
3. Issue panel UI; release check action; Confluence evidence-page drafting.
4. Demo data seeding script for the developer site; demo video script.
