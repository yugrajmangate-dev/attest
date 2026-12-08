import { test } from 'node:test';
import assert from 'node:assert/strict';
import { evaluateItem, evaluateRelease } from '../src/engine/evaluate.js';

const complete = {
  key: 'PAY-101',
  environment: 'production',
  labels: ['payments'],
  description: 'Adds UPI refunds.\n\nRollback: disable the refunds feature flag.',
  pullRequests: [{ id: 'PR-7', author: 'yug', approvers: ['asha'], buildStatus: 'SUCCESSFUL' }],
  approvals: [
    { by: 'meera', role: 'release-approver' },
    { by: 'ravi', role: 'security-reviewer' },
  ],
  docs: [{ title: 'Refunds design' }],
};

test('a fully evidenced production change is ready', () => {
  const r = evaluateItem(complete);
  assert.equal(r.score, 100);
  assert.equal(r.status, 'ready');
  assert.equal(r.checks.length, 7);
});

test('self-approval does not count as an independent review', () => {
  const r = evaluateItem({
    ...complete,
    pullRequests: [{ id: 'PR-7', author: 'yug', approvers: ['yug'], buildStatus: 'SUCCESSFUL' }],
  });
  const review = r.checks.find((c) => c.id === 'independent-review');
  assert.equal(review.passed, false);
  assert.match(review.fix, /not the pull request author/);
  assert.equal(r.status, 'gaps');
});

test('sensitive labels require a security sign-off', () => {
  const r = evaluateItem({ ...complete, approvals: [{ by: 'meera', role: 'release-approver' }] });
  const sec = r.checks.find((c) => c.id === 'security-review');
  assert.equal(sec.passed, false);
  assert.deepEqual(sec.controls, ['SOC2 CC7.1', 'ISO27001 A.8.25', 'HIPAA 164.308(a)(1)']);
});

test('non-production items only need the code-level checks', () => {
  const r = evaluateItem({ key: 'DEV-1', pullRequests: [{ id: 'PR-1', author: 'a', approvers: ['b'], buildStatus: 'SUCCESSFUL' }] });
  assert.deepEqual(r.checks.map((c) => c.id), ['traceable-change', 'independent-review', 'tests-passed']);
  assert.equal(r.status, 'ready');
});

test('an item with no evidence at all is blocked, and missing fields do not crash', () => {
  const r = evaluateItem({ key: 'OPS-9', environment: 'production' });
  assert.equal(r.status, 'blocked');
  assert.ok(r.checks.every((c) => c.passed === false));
});

test('release summary lists every gap with its fix', () => {
  const s = evaluateRelease([complete, { key: 'OPS-9', environment: 'production' }]);
  assert.equal(s.total, 2);
  assert.equal(s.ready, 1);
  assert.ok(s.gaps.length >= 4);
  assert.ok(s.gaps.every((g) => g.key === 'OPS-9' && g.fix));
});

test('each sign-off is listed only under its own requirement', () => {
  const r = evaluateItem(complete);
  assert.equal(r.checks.find((c) => c.id === 'release-approval').evidence, 'meera');
  assert.equal(r.checks.find((c) => c.id === 'security-review').evidence, 'ravi');
});
