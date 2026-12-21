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

- 2026-12-08: demo data on the site: project PAY, release 2.4.0, PAY-1 to PAY-5 (one per verdict), Confluence space COMP with the design page; pull request evidence sent through the CI web trigger (token in the encrypted variable ATTEST_CI_TOKEN; URL and token in the git-ignored .env).
- 2026-12-08: verified live: release check (69%, 2 of 5 ready), draft-evidence-page with Rovo's confirmation step (page "Audit evidence: PAY 2.4.0 (2026-12-08)" in COMP renders correctly), sign-off button (PAY-1 to 100%, then reset for the video), web trigger rejects a wrong token (401) and unknown keys (404).
- 2026-12-08: fixed: release-approval evidence listed every sign-off; now only release approvers (test added, 29 pass). Deployed to development.
- 2026-12-08: README, docs/VIDEO_SCRIPT.md, docs/SUBMISSION.md, docs/ci/attest-evidence.yml (GitHub Actions example, YAML and payload checked locally), LICENSE.
- 2026-12-09: deployed to production with the entrant's OK (29 tests pass, `forge lint` clean, app version 2.0.0). `forge eligibility`: not eligible for "Runs on Atlassian" because the CI web trigger can egress data; that program is not a Codegeist bonus category, so nothing changes. PRIVACY.md written for the installation page (data stays in the customer's Jira issue properties and Confluence pages; no egress).

- 2026-12-10: public repository https://github.com/yugrajmangate-dev/attest (MIT, topics set; commits under the entrant's GitHub identity). Distribution: "Sharing with anyone" for Jira and Confluence; Company "Independent developer", support contact = the repo's issues page, privacy policy = PRIVACY.md in the repo, stores personal data: No. Installation link generated (copy from the console's Distribution page).

## Open issues
- Rovo lists "Attest" twice (one per installation, Jira and Confluence; purple icon is the one tested). After the page was drafted, Rovo showed "Something went wrong" below a complete answer; nothing in `forge logs`, so it is on Rovo's side. Recheck before recording.
- The rovo:skill is deployed but Rovo does not show skills separately yet; the agent prompt carries the same rules.
- Forge CLI 16.0.0 on Node 26 works but is outside its supported range; 16.1.0 is available.

## Next
1. Devpost draft from docs/SUBMISSION.md (repository and installation link ready). Video on Dec 21 (script ready).
2. Before recording: recheck the Rovo duplicate and the "Something went wrong" message.

- 2026-12-10: Devpost draft "Attest" created and filled (overview, story, tags, repo link, additional info incl. App ID, category, Best Agents bonus, testing notes, Forge experience). Not submitted. Still open: YouTube video URL, installation link (copy from console), thumbnail/images, AI-tools answer, two survey answers, three eligibility ticks, terms tick, final submit.
- 2026-12-10: Devpost thumbnail (3:2 cover) and gallery (cover, Jira panel on PAY-1) uploaded and saved; images in docs/media, panel screenshot in the README. Draft still open for: video, installation link, AI-tools answer, surveys, eligibility and terms ticks, final submit.
- 2026-12-17: Arbiter Hacks V1 entry created from the existing "Attest" Devpost project (draft, 3 of 4 steps). Left: video link, terms tick, Submit (deadline Mon Dec 21, 10:30 AM IST). Arbiter requires a 2-3 minute video, so docs/VIDEO_SCRIPT.md was cut to 2:45 so one recording serves both events. Video still not recorded (Dec 16 slot missed); new slot Sat Dec 19, 6 PM.
- 2026-12-21: Arbiter Hacks deadline passed without a submission (no video). Codegeist submit still possible until Dec 23, 1:30 AM IST.
- 2026-12-21: demo video made from real screenshots of the demo site with on-screen captions (no voice), 2:53: video/Attest-demo.mp4 (git-ignored; copy on Desktop). Recording changed the demo data: PAY-1 signed off (security), CI evidence payments-api#151 on PAY-5, new Confluence page 'Audit evidence: PAY 2.4.0 (2026-12-21)' in COMP. Not uploaded yet.
- 2026-12-21: video published on YouTube (Public): https://youtu.be/Y7TPydXhl8c. Devpost draft complete (4/5 steps: installation link, AI-tools answer, surveys, eligibility ticks saved). Left: terms tick + Submit by the user.
- 2026-12-21: SUBMITTED to Codegeist 2026 (Devpost shows Submitted). Editable until the deadline.
