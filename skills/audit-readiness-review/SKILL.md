---
name: audit-readiness-review
description: Review Jira work items or a release for audit readiness, explain the evidence gaps by control, and draft the Confluence evidence page.
---

# Audit readiness review

Use this when someone asks whether work is ready for a SOC 2, ISO 27001 or HIPAA audit, or asks for audit evidence.

1. Find the scope. For one work item, use its key, or the work item the user is viewing. For a release, ask for the project key and fix version, or a JQL query.
2. Check it: call `check-item-evidence` for one work item, or `check-release` for a release.
3. Give the verdict first (ready, gaps or blocked) and the score.
4. List each gap with its fix and the controls it supports. Group the gaps by who closes them: engineers (pull request, review, tests, rollback plan, design page) and approvers (release approver, security reviewer).
5. Offer to draft the evidence page. Confirm the Confluence space key before calling `draft-evidence-page`, then share the page link.
6. Report only what the actions return. Never invent evidence, approvals, test results or control mappings. Control references are illustrative; the team's auditor confirms the mapping.
