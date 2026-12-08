// Sends pull request review and build results to Attest's CI web trigger, the way
// a pipeline does (see .github/workflows/attest-evidence.example.yml).
//
//   node scripts/send-ci-evidence.mjs PAY-1 '{"id":"payments-api#142","author":"arjun.k","approvers":["meera.n"],"buildStatus":"SUCCESSFUL"}'
//   node scripts/send-ci-evidence.mjs --demo keys.json   # keys.json: { "<summary>": "<issue key>" } from seed-site.js
//
// Reads ATTEST_WEBTRIGGER_URL and ATTEST_CI_TOKEN from the environment or from .env.
import { existsSync, readFileSync } from 'node:fs';
import { ITEMS } from './demo-data.mjs';

if (existsSync('.env')) process.loadEnvFile('.env');
const url = process.env.ATTEST_WEBTRIGGER_URL;
const token = process.env.ATTEST_CI_TOKEN;
if (!url || !token) {
  console.error('Set ATTEST_WEBTRIGGER_URL and ATTEST_CI_TOKEN (forge webtrigger create; forge variables set --encrypt ATTEST_CI_TOKEN).');
  process.exit(2);
}

async function send(issueKey, pullRequest) {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({ issueKey, pullRequest }),
  });
  const body = await res.json().catch(() => ({}));
  console.log(`${issueKey} ${pullRequest.id}: ${res.status} ${body.message ?? ''}`);
  return res.ok;
}

const [first, second] = process.argv.slice(2);
let ok = true;
if (first === '--demo') {
  const keys = JSON.parse(readFileSync(second, 'utf8'));
  for (const item of ITEMS) {
    if (!item.pullRequest) continue;
    const key = keys[item.summary];
    if (!key) {
      console.error(`No issue key for "${item.summary}"`);
      ok = false;
      continue;
    }
    ok = (await send(key, item.pullRequest)) && ok;
  }
} else if (first && second) {
  ok = await send(first.toUpperCase(), JSON.parse(second));
} else {
  console.error('Usage: send-ci-evidence.mjs <issueKey> <pullRequest JSON> | --demo <keys.json>');
  process.exit(2);
}
process.exit(ok ? 0 : 1);
