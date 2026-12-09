# Attest privacy policy

Last updated: December 9, 2026

Attest is a Forge app for Jira and Confluence. It runs entirely on Atlassian's Forge platform.

## What Attest reads
- Jira work items you ask it to check: summary, description, labels, assignee, reporter, status, fix versions, remote links and linked pull requests, to find audit evidence such as reviews, tests and approvals.
- The account ID and display name of the person using it, to record who signed off.
- Confluence space details, to create the evidence page you ask for.

## What Attest stores, and where
- Sign-offs and CI evidence are saved as Jira issue properties on the work item, in your own Jira site.
- Evidence pages are created as ordinary Confluence pages in the space you choose, in your own Confluence site.
- Attest keeps no database of its own and does not copy your data to any system outside your Atlassian site. It makes no requests to services outside Atlassian.

## What Attest does not do
- No tracking, analytics, advertising or sale of data.
- No access to data you do not ask it to check, beyond the Jira and Confluence permissions it declares.

## Rovo
When you use the Attest agent in Rovo, your messages are handled by Atlassian Rovo under Atlassian's own terms and privacy policy. Attest receives only the action inputs (work item key, release or space) and returns its results.

## Removing data
Uninstalling Attest stops all access. Sign-offs and CI evidence stay in Jira as issue properties and evidence pages stay in Confluence until you delete them, like any other content on your site.

## Contact
Questions or issues: open an issue in this repository.
