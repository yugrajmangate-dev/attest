import { test } from 'node:test';
import assert from 'node:assert/strict';
import { adfToText, toWorkItem } from '../src/adapters/jira.js';
import { evaluateItem } from '../src/engine/evaluate.js';

const issue = {
  key: 'PAY-101',
  fields: {
    summary: 'UPI refunds',
    labels: ['payments', 'production'],
    description: {
      type: 'doc',
      content: [
        { type: 'paragraph', content: [{ type: 'text', text: 'Adds UPI refunds.' }] },
        { type: 'heading', content: [{ type: 'text', text: 'Rollback' }] },
        { type: 'paragraph', content: [{ type: 'text', text: 'Disable the refunds flag.' }] },
      ],
    },
  },
};

const devStatus = {
  detail: [
    {
      pullRequests: [
        { id: 'PR-7', author: { name: 'yug' }, reviewers: [{ name: 'asha', approved: true }, { name: 'dev', approved: false }] },
      ],
      builds: [{ state: 'SUCCESSFUL' }],
    },
  ],
};

const remoteLinks = [
  { application: { type: 'com.atlassian.confluence' }, object: { title: 'Refunds design', url: 'https://x.atlassian.net/wiki/spaces/PAY/pages/1' } },
  { application: { type: 'com.github' }, object: { title: 'Some repo', url: 'https://github.com/x' } },
];

test('ADF descriptions flatten to readable text', () => {
  const text = adfToText(issue.fields.description);
  assert.match(text, /Adds UPI refunds\./);
  assert.match(text, /Rollback\nDisable the refunds flag\./);
});

test('raw Jira data becomes a complete work item', () => {
  const item = toWorkItem({ issue, remoteLinks, devStatus, evidence: { approvals: [{ by: 'meera', role: 'release-approver' }] } });
  assert.equal(item.environment, 'production');
  assert.deepEqual(item.pullRequests, [{ id: 'PR-7', author: 'yug', approvers: ['asha'], buildStatus: 'SUCCESSFUL' }]);
  assert.deepEqual(item.docs.map((d) => d.title), ['Refunds design']);
  assert.equal(item.approvals.length, 1);
});

test('adapter output feeds the engine end to end', () => {
  const result = evaluateItem(toWorkItem({ issue, remoteLinks, devStatus, evidence: { approvals: [{ by: 'meera', role: 'release-approver' }] } }));
  // Only the security sign-off is missing for this payments change.
  assert.deepEqual(result.checks.filter((c) => !c.passed).map((c) => c.id), ['security-review']);
  assert.equal(result.status, 'gaps');
});

test('missing sources do not break the adapter', () => {
  const item = toWorkItem({ issue: { key: 'OPS-1', fields: {} } });
  assert.equal(item.environment, 'non-production');
  assert.deepEqual(item.pullRequests, []);
  assert.equal(item.description, '');
});
