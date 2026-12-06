import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildEvidencePage, controlLabel, controlMatrix, escapeXml } from '../src/confluence/page.js';
import { evaluateItem } from '../src/engine/evaluate.js';

const complete = {
  key: 'PAY-101',
  summary: 'UPI refunds <beta> & fees',
  environment: 'production',
  labels: ['payments'],
  description: 'Rollback: disable the refunds flag.',
  pullRequests: [{ id: 'PR-7', author: 'yug', approvers: ['asha'], buildStatus: 'SUCCESSFUL' }],
  approvals: [
    { by: 'Meera', role: 'release-approver' },
    { by: 'Ravi', role: 'security-reviewer' },
  ],
  docs: [{ title: 'Refund design' }],
};
const missingSecurity = { ...complete, key: 'PAY-102', summary: 'Refund limits', approvals: [{ by: 'Meera', role: 'release-approver' }] };
const bare = { key: 'PAY-103', summary: 'Hotfix', environment: 'production' };

const results = [complete, missingSecurity, bare].map(evaluateItem);
const page = buildEvidencePage({
  scope: 'PAY 2.4.0',
  results,
  generatedAt: new Date('2026-12-20T10:00:00Z'),
  siteUrl: 'https://acme.atlassian.net/',
});

// Every opened tag must be closed in order, or Confluence rejects the storage format.
function assertBalanced(xml) {
  const stack = [];
  for (const [, closing, name, selfClosing] of xml.matchAll(/<(\/?)([a-zA-Z][\w:-]*)[^>]*?(\/?)>/g)) {
    if (selfClosing) continue;
    if (closing) assert.equal(stack.pop(), name, `unexpected </${name}>`);
    else stack.push(name);
  }
  assert.deepEqual(stack, [], 'unclosed tags');
}

test('page title names the scope and the date', () => {
  assert.equal(page.title, 'Audit evidence: PAY 2.4.0 (2026-12-20)');
});

test('storage format is well formed and escapes Jira text', () => {
  assertBalanced(page.storage);
  assert.match(page.storage, /UPI refunds &lt;beta&gt; &amp; fees/);
  assert.doesNotMatch(page.storage, /<beta>/);
  assert.equal(escapeXml(`"a" & 'b'`), '&quot;a&quot; &amp; &#39;b&#39;');
});

test('summary counts ready items and open gaps', () => {
  // PAY-101 ready; PAY-102 misses the security sign-off; PAY-103 misses 4 of 4 checks.
  assert.match(page.storage, /<strong>1 of 3<\/strong> work items are audit-ready/);
  assert.match(page.storage, /<strong>5<\/strong> open gaps/);
});

test('statuses get their colours and gaps list their fixes', () => {
  assert.match(page.storage, /colour">Green<\/ac:parameter><ac:parameter ac:name="title">READY/);
  assert.match(page.storage, /colour">Yellow<\/ac:parameter><ac:parameter ac:name="title">GAPS/);
  assert.match(page.storage, /colour">Red<\/ac:parameter><ac:parameter ac:name="title">BLOCKED/);
  assert.match(page.storage, /<strong>PAY-102<\/strong>: Security review for sensitive changes\. Request a sign-off from the security team/);
});

test('work items link to Jira and controls use framework names', () => {
  assert.match(page.storage, /<a href="https:\/\/acme\.atlassian\.net\/browse\/PAY-101">PAY-101<\/a>/);
  assert.equal(controlLabel('SOC2 CC8.1'), 'SOC 2 CC8.1');
  assert.equal(controlLabel('ISO27001 A.8.32'), 'ISO/IEC 27001:2022 A.8.32');
  assert.equal(controlLabel('CUSTOM X'), 'CUSTOM X');
  const controls = controlMatrix(results).map(([c]) => c);
  assert.deepEqual(controls, [...controls].sort((a, b) => a.localeCompare(b)));
  assert.ok(controls.includes('HIPAA 164.308(a)(1)'));
});

test('the disclaimer is always on the page', () => {
  assert.match(page.storage, /not audit or legal advice/);
  const empty = buildEvidencePage({ scope: 'nothing', results: [] });
  assert.match(empty.storage, /not audit or legal advice/);
  assertBalanced(empty.storage);
});
