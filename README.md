# Attest

A Rovo agent for software teams in regulated industries: fintech, payments, healthtech. Attest checks Jira work items and releases for change-management evidence (linked code, independent review, passing tests, approvals, rollback plans, design docs), maps each piece to SOC 2, ISO 27001 and HIPAA controls, and drafts the audit evidence page in Confluence.

Built on Atlassian Forge for Codegeist 2026.

![The Audit evidence panel on a Jira work item: six requirements found, the security review missing, with sign-off buttons](docs/media/jira-panel.jpg)

## The problem

Before an audit, someone has to prove that every production change was reviewed, tested, approved and documented. The evidence is scattered across Jira, pull requests, CI and Confluence, so teams collect it by hand weeks later, and find the gaps when it is too late to close them.

## What Attest does

- **Ask Rovo**: "Is PAY-1 ready for audit?" or "Which items in release PAY 2.4.0 are missing evidence?". The agent answers with a verdict (ready, gaps, blocked), a score, and each gap with its fix and the controls it supports.
- **Issue panel**: every work item shows its audit readiness, requirement by requirement, with buttons for release approvers and security reviewers to sign off. The assignee cannot sign off their own work.
- **CI web trigger**: the pipeline reports pull request reviews and test results (see [docs/ci/attest-evidence.yml](docs/ci/attest-evidence.yml) for GitHub Actions). Requests need a bearer token kept in a Forge encrypted variable.
- **Evidence page**: "Draft the audit evidence page for PAY 2.4.0 in space COMP" creates a Confluence page with a summary, each work item's status and gaps, and the evidence grouped by control. Rovo asks for confirmation first.

## Requirements checked

| Requirement | Applies to | Controls (illustrative) |
|---|---|---|
| Change is traceable to code | every work item | SOC 2 CC8.1, ISO 27001 A.8.32 |
| Code reviewed by someone other than the author | items with pull requests | SOC 2 CC8.1, ISO 27001 A.8.28 |
| Automated tests passed | items with pull requests | SOC 2 CC8.1, ISO 27001 A.8.29 |
| Production release approved | production changes | SOC 2 CC8.1, ISO 27001 A.8.32 |
| Rollback plan documented | production changes | ISO 27001 A.8.32 |
| Security review for sensitive changes | labels such as payments, pii, phi, auth, encryption | SOC 2 CC7.1, ISO 27001 A.8.25, HIPAA 164.308(a)(1) |
| Design or runbook linked | production changes | ISO 27001 A.5.37 |

Control references are illustrative mappings to help teams prepare, not audit or legal advice.

## How it works

```mermaid
flowchart LR
  U[User in Rovo chat] --> A[Attest agent + audit-readiness skill]
  A --> ACT[Actions: check item, check release, draft page]
  P[Jira issue panel] --> R[Resolver]
  CI[CI pipeline] -->|bearer token| W[Web trigger]
  ACT --> S[Service layer]
  R --> S
  W --> S
  S --> E[Evidence engine: requirements to controls]
  S --> J[(Jira: fields, labels, remote links, dev panel, issue property)]
  S --> C[(Confluence: evidence page)]
```

- **Evidence engine** (`src/engine/`): pure functions; each requirement says when it applies, how it is checked, what counts as evidence and how to fix a gap.
- **Adapters** (`src/adapters/`): Jira and Confluence REST clients with injected transport, so the same code runs in Forge and in tests.
- **Data stays in Atlassian**: sign-offs and CI evidence are stored in a Jira issue property on the work item; Attest has no external storage or egress. Agent actions and the panel run as the current user, so Attest only sees what that user can see.
- **Cost**: only Forge function compute; no Forge LLM, storage or SQL usage.

## Install and run

Needs Node 22 or 24, the Forge CLI and an Atlassian site (a Forge demo site works: `forge site provision`).

```bash
npm install
forge register            # once, in your Developer Space
forge deploy
forge install -p Jira -s <site>.atlassian.net
forge install -p Confluence -s <site>.atlassian.net
```

CI evidence (optional):

```bash
forge variables set --encrypt ATTEST_CI_TOKEN            # then forge deploy
forge webtrigger create -f ci-evidence -s <site>.atlassian.net -p jira
node scripts/send-ci-evidence.mjs PAY-1 '{"id":"payments-api#142","author":"arjun.k","approvers":["meera.n"],"buildStatus":"SUCCESSFUL"}'
```

Demo data: `scripts/seed-site.js` creates the PAY project, release 2.4.0, five work items (one per verdict), the COMP space and a design page, from the browser while signed in as a site admin; `node scripts/send-ci-evidence.mjs --demo <keys.json>` then sends their pull request evidence.

Checks: `npm test` (29 tests), `npm run typecheck` (issue panel), `npm run validate` (forge lint).

## Limits

- Sign-offs and CI evidence share one issue property, written read-modify-write; simultaneous writers could drop an update. Production use would use per-entry properties or Forge storage with retries.
- The Jira development panel endpoint is best-effort; the CI web trigger is the dependable source for pull requests and builds.

## License

MIT
