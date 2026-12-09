# Devpost submission draft (Codegeist 2026)

Fields still open: YouTube link, final review by the entrant.

- **Repository:** https://github.com/yugrajmangate-dev/attest (public, MIT)
- **Installation link:** production, "Sharing with anyone", for Jira and Confluence (enabled 2026-12-10). Copy it with the copy icon on the developer console's Distribution page for the app.

- **Project name:** Attest
- **Tagline:** A Rovo agent that checks audit evidence for every Jira change and drafts the Confluence evidence page.
- **Category:** Apps for Specialized Industries
- **Bonus prize:** Best use of Rovo agents (rovo:agent, rovo:action, rovo:skill)
- **Built with:** forge, rovo, jira, confluence, ui-kit, javascript, node.js, github-actions

## Inspiration
Fintech and healthtech teams ship under SOC 2, ISO 27001 and HIPAA. Before every audit someone has to prove that each production change was reviewed, tested, approved and documented. That evidence lives in Jira, pull requests, CI and Confluence, so it is gathered by hand weeks later, and the gaps show up when they can no longer be fixed. We wanted the check to happen while the work is still open.

## What it does
- Ask Rovo "Is PAY-1 ready for audit?" or "Which items in release PAY 2.4.0 are missing evidence?". Attest answers with a verdict, a readiness score and every gap with its fix and the controls it supports.
- A Jira issue panel shows the same check on every work item, with sign-off buttons for release approvers and security reviewers. The assignee cannot sign off their own work.
- CI reports pull request reviews and test results to a token-protected web trigger (GitHub Actions example included).
- On request, and after confirmation, Attest drafts the audit evidence page in Confluence: summary, status per work item, gaps, and evidence grouped by control.

Seven requirements are checked: traceable code, independent review, passing tests, release approval, rollback plan, security review for sensitive changes (payments, PII, PHI, auth, encryption) and a linked design or runbook. Each maps to SOC 2, ISO 27001 and HIPAA references.

## How we built it
- Forge app with a Rovo agent, three Rovo actions (check work item, check release, draft evidence page) and a rovo:skill that tells Rovo how to run an audit-readiness review.
- UI Kit issue panel with a resolver; a web trigger for CI with a bearer token in an encrypted Forge variable, compared in constant time.
- A pure evidence engine: each requirement declares when it applies, how it is checked, what counts as evidence and how to fix the gap. Jira and Confluence clients take an injected transport, so the same code runs in Forge and in 29 Node tests.
- Agent actions and the panel call Jira and Confluence as the current user, so Attest sees only what that user can see. Evidence is stored in a Jira issue property; the app has no external storage or egress, and uses only Forge function compute.

## Challenges we ran into
- Pull requests can arrive from the Jira development panel and from CI; we merge them by id so approvals are not lost or counted twice.
- The development panel API is not dependable for apps, so CI evidence became the primary source.
- Self-approval: a review counts only if someone other than the author approved it.
- Forge platform changes during the build: Developer Spaces, the new `app.rovo` metadata for skills, and lint rules that type-check every file.

## Accomplishments that we're proud of
- One evidence model drives the agent, the panel and the Confluence page, so they always agree.
- The demo runs on real Jira and Confluence data, end to end, including CI evidence through the web trigger.

## What we learned
Rovo actions work best when they return compact, verdict-first data and leave the wording to the agent; the skill then keeps the agent from inventing evidence.

## What's next for Attest
Per-control evidence exports for auditors, Bitbucket and GitHub app integrations instead of a CI step, configurable requirement sets per framework, and Marketplace listing.

## Notes for the form
- Control references are illustrative, not audit or legal advice (stated in the app and on the evidence page).
- Test instructions for judges: install via the link, create a work item with labels `production` and `payments`, open the Audit evidence panel, then ask Rovo (agent Attest) "Is <key> ready for audit?".
