# Demo video script (target 4:30, limit 5:00)

Recorded on the demo site https://one-atlas-itti.atlassian.net with the seeded release PAY 2.4.0. Narration is in quotes; read it in your own words.

## Before recording (5 minutes)
- Sign in to the demo site in Chrome; close other tabs; zoom the browser to 110%.
- PAY-1 must still be missing its security sign-off. If it was signed off during practice, ask me to reset it.
- Keep a Terminal ready in the project folder for scene 5 (font size 18).
- In Rovo, pick "Attest" (the purple icon) once, so it is ready.

## 1. The problem (0:00 to 0:25)
Screen: the PAY board in Jira.
"Before an audit, a payments team has to prove that every production change was reviewed, tested, approved and documented. That evidence is spread across Jira, pull requests, CI and Confluence, and teams usually collect it by hand weeks later. Attest is a Rovo agent that checks the evidence while the work happens."

## 2. Release check in Rovo (0:25 to 1:20)
Screen: Ask Rovo, agent Attest. Type: "Which items in release PAY 2.4.0 are missing audit evidence?"
"Release 2.4.0 adds partial refunds for UPI payments. Attest checks each work item against seven change-management requirements and maps them to SOC 2, ISO 27001 and HIPAA controls."
Point at: 69% average readiness, 2 of 5 ready; PAY-1 has gaps, PAY-3 and PAY-5 are blocked.
Type: "Why is PAY-3 blocked?"
"PAY-3's pull request was approved only by its own author, the build failed, and there is no rollback plan. Each gap comes with the fix and the control it supports."

## 3. Sign-off in the issue panel (1:20 to 2:10)
Screen: open PAY-1, scroll to the Audit evidence panel.
"Inside Jira, every work item shows the same check. PAY-1 has a reviewed pull request, passing tests, a release approval, a rollback plan and a linked design page. It is missing one thing: this change touches payments, so it needs a security review."
Click "Sign off as security reviewer".
"The sign-off is recorded with my name and time. The assignee cannot sign off their own work. PAY-1 is now audit-ready."

## 4. Evidence from CI (2:10 to 2:50)
Screen: Terminal. Run:
`node scripts/send-ci-evidence.mjs PAY-5 '{"id":"payments-api#151","author":"sana.r","approvers":["arjun.k"],"buildStatus":"SUCCESSFUL"}'`
"Pull request reviews and test results come from CI. A GitHub Actions step posts them to Attest's web trigger with a token kept in an encrypted Forge variable."
Screen: refresh PAY-5's panel.
"PAY-5 now has linked code, an independent review and passing tests. It still needs its approvals, and Attest says so."

## 5. Evidence page in Confluence (2:50 to 3:50)
Screen: Rovo. Type: "Draft the audit evidence page for release PAY 2.4.0 in space COMP". Confirm.
"Attest asks before it creates anything. Then it writes the evidence page."
Screen: open the page.
"The page has the summary, each work item with its status and gaps, and the evidence grouped by control. This is what the auditor gets, and it is generated from live Jira data."

## 6. How it is built (3:50 to 4:30)
Screen: README architecture diagram, or the manifest.
"Attest is a Forge app: a Rovo agent with three actions and an audit-readiness skill, a Jira issue panel, and a web trigger for CI. Agent actions and the panel run as the current user, so Attest only sees what that user can see. Evidence stays in Jira; the app has no external storage and calls no outside services."
"Attest: audit evidence, checked as you ship."

## After recording
- Upload to YouTube as Public (or Unlisted if the rules allow), title "Attest: audit evidence for Jira releases (Codegeist 2026)".
- Send me the link for the Devpost form.
