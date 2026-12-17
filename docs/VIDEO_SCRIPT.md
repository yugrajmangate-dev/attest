# Demo video script (target 2:45, limit 3:00)

One recording serves both events: Arbiter Hacks allows 2 to 3 minutes at most, and Codegeist allows up to 5.
Recorded on the demo site https://one-atlas-itti.atlassian.net with the seeded release PAY 2.4.0. Narration is in quotes; read it in your own words, at a normal pace. Stop the timer at 3:00 whatever happens.

## Before recording (5 minutes)
- Sign in to the demo site in Chrome; close other tabs; zoom the browser to 110%.
- PAY-1 must still be missing its security sign-off. If it was signed off during practice, ask me to reset it.
- Keep a Terminal ready in the project folder for scene 4 (font size 18), with the command already typed.
- In Rovo, pick "Attest" (the purple icon) once, so it is ready.
- Do one practice run with a timer. If it goes over 3:00, shorten scene 5's narration first.

## 1. The problem (0:00 to 0:15)
Screen: the PAY board in Jira.
"Before an audit, a payments team has to prove every production change was reviewed, tested, approved and documented. Teams collect that by hand, weeks later. Attest is a Rovo agent that checks the evidence while the work happens."

## 2. Release check in Rovo (0:15 to 0:55)
Screen: Ask Rovo, agent Attest. Type: "Which items in release PAY 2.4.0 are missing audit evidence?"
"Attest checks each work item against seven change-management requirements, mapped to SOC 2, ISO 27001 and HIPAA."
Point at: 69% readiness, 2 of 5 ready; PAY-3 and PAY-5 blocked.
Type: "Why is PAY-3 blocked?"
"Its pull request was approved only by its own author, the build failed, and there is no rollback plan. Every gap comes with the fix."

## 3. Sign-off in the issue panel (0:55 to 1:30)
Screen: open PAY-1, scroll to the Audit evidence panel.
"Inside Jira, every item shows the same check. PAY-1 touches payments, so it needs a security review, and that is the only thing missing."
Click "Sign off as security reviewer".
"The sign-off is recorded with my name and time, and the assignee can't sign off their own work. PAY-1 is now audit-ready."

## 4. Evidence from CI (1:30 to 1:55)
Screen: Terminal, press Enter on:
`node scripts/send-ci-evidence.mjs PAY-5 '{"id":"payments-api#151","author":"sana.r","approvers":["arjun.k"],"buildStatus":"SUCCESSFUL"}'`
Screen: refresh PAY-5's panel.
"Reviews and test results come straight from CI through a token-protected web trigger. PAY-5 now has an independent review and passing tests."

## 5. Evidence page in Confluence (1:55 to 2:30)
Screen: Rovo. Type: "Draft the audit evidence page for release PAY 2.4.0 in space COMP". Confirm.
"Attest asks before it creates anything."
Screen: open the page.
"The auditor gets this page: a summary, each item with its gaps, and evidence grouped by control, all from live Jira data."

## 6. How it is built (2:30 to 2:50)
Screen: README architecture diagram.
"It is a Forge app: a Rovo agent with three actions, a Jira panel and a CI web trigger. It runs as the current user, stores nothing outside Jira and calls no outside services. Attest: audit evidence, checked as you ship."

## After recording
- Upload to YouTube as Public, title "Attest: audit evidence for Jira releases".
- Check the link opens in a private window, then send it to me: it goes into both the Codegeist and the Arbiter Hacks entries.
