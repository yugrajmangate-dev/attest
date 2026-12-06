import { test } from 'node:test';
import assert from 'node:assert/strict';
import { EVIDENCE_PROPERTY, makeConfluenceClient, makeJiraClient } from '../src/adapters/clients.js';
import * as attest from '../src/service.js';

// Stand-in for the route tag from @forge/api: encodes interpolated values.
const route = (strings, ...values) =>
  strings.reduce((out, s, i) => out + s + (i < values.length ? encodeURIComponent(values[i]) : ''), '');

const res = (status, body) => ({
  status,
  ok: status >= 200 && status < 300,
  text: async () => (body === undefined ? '' : JSON.stringify(body)),
});

const adf = (text) => ({ type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text }] }] });

// A small fake Jira + Confluence site that answers the REST calls Attest makes.
function fakeSite({ pageTitleTaken = false } = {}) {
  const issues = {
    'PAY-101': {
      id: '10001',
      key: 'PAY-101',
      fields: { summary: 'UPI refunds', labels: ['payments', 'production'], assignee: { accountId: 'u-yug' }, description: adf('Rollback: turn off the refunds flag.') },
    },
    'PAY-102': { id: '10002', key: 'PAY-102', fields: { summary: 'Refund emails', labels: [], description: adf('Copy changes.') } },
  };
  const properties = {
    'PAY-101': { pullRequests: [{ id: 'PR-7', author: 'yug', approvers: ['asha'], buildStatus: 'SUCCESSFUL' }] },
  };
  const links = {
    'PAY-101': [{ application: { type: 'com.atlassian.confluence' }, object: { title: 'Refund design', url: 'https://acme.atlassian.net/wiki/x' } }],
  };
  const calls = [];
  const pages = [];
  let titleTaken = pageTitleTaken;

  async function request(path, init = {}) {
    const method = init.method || 'GET';
    calls.push(`${method} ${path}`);
    let m;
    if ((m = path.match(/^\/rest\/api\/3\/issue\/([^/?]+)\?fields=/))) {
      return issues[m[1]] ? res(200, issues[m[1]]) : res(404, { errorMessages: ['Issue does not exist'] });
    }
    if ((m = path.match(/^\/rest\/api\/3\/issue\/([^/]+)\/remotelink$/))) return res(200, links[m[1]] || []);
    if ((m = path.match(/^\/rest\/api\/3\/issue\/([^/]+)\/properties\/attest\.evidence$/))) {
      if (method === 'PUT') {
        properties[m[1]] = JSON.parse(init.body);
        return res(200);
      }
      return properties[m[1]] ? res(200, { key: EVIDENCE_PROPERTY, value: properties[m[1]] }) : res(404, {});
    }
    if (path === '/rest/api/3/search/jql') {
      const { jql } = JSON.parse(init.body);
      return res(200, { issues: jql.includes('"PAY"') ? Object.keys(issues).map((key) => ({ key })) : [] });
    }
    if (path === '/rest/api/3/myself') return res(200, { accountId: 'u-meera', displayName: 'Meera Shah' });
    if (path.startsWith('/rest/dev-status/')) return res(401, { message: 'OAuth 2.0 is not enabled for this method.' });
    if (path.startsWith('/wiki/api/v2/spaces')) return res(200, { results: path.includes('keys=COMP') ? [{ id: '98304', key: 'COMP' }] : [] });
    if (path === '/wiki/api/v2/pages') {
      const body = JSON.parse(init.body);
      if (titleTaken) {
        titleTaken = false;
        return res(400, { errors: [{ status: 400, code: 'BAD_REQUEST', title: 'A page with this title already exists: A page already exists with the same TITLE in this space' }] });
      }
      pages.push(body);
      return res(200, { id: '5001', title: body.title, _links: { base: 'https://acme.atlassian.net/wiki', webui: '/spaces/COMP/pages/5001' } });
    }
    return res(500, { message: `unexpected ${method} ${path}` });
  }

  return {
    calls,
    pages,
    properties,
    jira: makeJiraClient({ request, route }),
    confluence: makeConfluenceClient({ request, route }),
  };
}

test('checking a work item reads every source and survives a refused dev panel', async () => {
  const site = fakeSite();
  const result = await attest.checkItem(site.jira, 'pay-101');
  assert.equal(result.key, 'PAY-101');
  assert.equal(result.summary, 'UPI refunds');
  assert.deepEqual(result.checks.filter((c) => !c.passed).map((c) => c.id), ['release-approval', 'security-review']);
  assert.equal(result.score, 71);
  assert.equal(result.status, 'gaps');
  assert.ok(site.calls.some((c) => c.startsWith('GET /rest/dev-status/')), 'dev panel was tried');
});

test('bad and unknown keys give a message the user can act on', async () => {
  const site = fakeSite();
  await assert.rejects(attest.checkItem(site.jira, 'refunds'), { name: 'UserError', message: /not a work item key/ });
  await assert.rejects(attest.checkItem(site.jira, 'PAY-999'), { name: 'UserError', message: /PAY-999 was not found/ });
});

test('sign-offs are recorded once per person and role, never by the assignee', async () => {
  const site = fakeSite();
  const own = await attest.recordApproval(site.jira, { issueKey: 'PAY-101', role: 'release-approver', accountId: 'u-yug' });
  assert.equal(own.ok, false);

  const now = new Date('2026-12-20T09:00:00Z');
  await attest.recordApproval(site.jira, { issueKey: 'PAY-101', role: 'release-approver', accountId: 'u-meera', now });
  await attest.recordApproval(site.jira, { issueKey: 'PAY-101', role: 'release-approver', accountId: 'u-meera', now });
  await attest.recordApproval(site.jira, { issueKey: 'PAY-101', role: 'security-reviewer', accountId: 'u-meera', now });
  const stored = site.properties['PAY-101'];
  assert.equal(stored.approvals.length, 2);
  assert.deepEqual(stored.approvals[0], { by: 'Meera Shah', accountId: 'u-meera', role: 'release-approver', at: '2026-12-20T09:00:00.000Z' });
  assert.equal(stored.pullRequests.length, 1, 'existing evidence is kept');

  const after = await attest.checkItem(site.jira, 'PAY-101');
  assert.equal(after.status, 'ready');
  await assert.rejects(attest.recordApproval(site.jira, { issueKey: 'PAY-101', role: 'cto', accountId: 'u-meera' }), { name: 'UserError' });
});

test('release JQL quotes its values', () => {
  assert.equal(
    attest.releaseJql({ projectKey: 'PAY', fixVersion: '2.4 "beta"' }),
    'project = "PAY" AND fixVersion = "2.4 \\"beta\\"" ORDER BY key ASC',
  );
  assert.equal(attest.releaseJql({ jql: 'labels = payments' }), 'labels = payments');
  assert.throws(() => attest.releaseJql({ projectKey: 'PAY' }), { name: 'UserError' });
});

test('a release check summarizes every item for the agent', async () => {
  const site = fakeSite();
  const release = await attest.checkRelease(site.jira, { projectKey: 'PAY', fixVersion: '2.4.0' });
  const summary = attest.summarizeReleaseForAgent(release);
  assert.equal(summary.readyItems, '0 of 2');
  assert.deepEqual(summary.items.map((i) => i.workItem), ['PAY-101', 'PAY-102']);
  assert.ok(summary.gaps.some((g) => g.key === 'PAY-102' && g.requirement === 'Change is traceable to code'));
  await assert.rejects(attest.checkRelease(site.jira, { projectKey: 'NONE', fixVersion: '1.0' }), { name: 'UserError', message: /No work items/ });
});

test('the evidence page is created in the space, with a retry when the title is taken', async () => {
  const site = fakeSite({ pageTitleTaken: true });
  const now = new Date('2026-12-20T10:30:00Z');
  const out = await attest.draftEvidencePage(site.jira, site.confluence, { spaceKey: 'COMP', projectKey: 'PAY', fixVersion: '2.4.0', now });
  assert.equal(out.page.url, 'https://acme.atlassian.net/wiki/spaces/COMP/pages/5001');
  assert.equal(out.readyItems, '0 of 2');
  assert.equal(site.pages.length, 1);
  assert.equal(site.pages[0].title, 'Audit evidence: PAY 2.4.0 (2026-12-20) 10:30 UTC');
  assert.equal(site.pages[0].spaceId, '98304');
  assert.equal(site.pages[0].body.representation, 'storage');

  await assert.rejects(attest.draftEvidencePage(site.jira, site.confluence, { spaceKey: 'NOPE', issueKeys: 'PAY-101' }), { message: /space NOPE was not found/ });
  await assert.rejects(attest.draftEvidencePage(site.jira, site.confluence, { issueKeys: 'PAY-101' }), { message: /space key/ });
});

test('CI evidence needs the token and replaces the same pull request', async () => {
  const site = fakeSite();
  const body = JSON.stringify({ issueKey: 'PAY-102', pullRequest: { id: 'PR-9', author: 'dev', approvers: ['asha'], buildStatus: 'FAILED' } });
  assert.equal((await attest.ingestCiEvidence(site.jira, { token: 'wrong', body }, 's3cret')).status, 401);
  assert.equal((await attest.ingestCiEvidence(site.jira, { token: '', body }, undefined)).status, 503);
  assert.equal((await attest.ingestCiEvidence(site.jira, { token: 's3cret', body: '{bad' }, 's3cret')).status, 400);
  assert.equal((await attest.ingestCiEvidence(site.jira, { token: 's3cret', body: '{"issueKey":"PAY-102"}' }, 's3cret')).status, 400);

  const now = new Date('2026-12-20T11:00:00Z');
  assert.equal((await attest.ingestCiEvidence(site.jira, { token: 's3cret', body }, 's3cret', now)).status, 200);
  const rerun = body.replace('FAILED', 'SUCCESSFUL');
  assert.equal((await attest.ingestCiEvidence(site.jira, { token: 's3cret', body: rerun }, 's3cret', now)).status, 200);
  assert.deepEqual(site.properties['PAY-102'].pullRequests, [
    { id: 'PR-9', url: null, author: 'dev', approvers: ['asha'], buildStatus: 'SUCCESSFUL', at: '2026-12-20T11:00:00.000Z' },
  ]);

  const result = await attest.checkItem(site.jira, 'PAY-102');
  assert.equal(result.status, 'ready', 'non-production item with a reviewed, green PR is ready');
});

test('agent summaries lead with the verdict and list fixes', async () => {
  const site = fakeSite();
  const summary = attest.summarizeForAgent(await attest.checkItem(site.jira, 'PAY-101'));
  assert.deepEqual(Object.keys(summary).slice(0, 4), ['workItem', 'summary', 'verdict', 'score']);
  assert.equal(summary.missing.length, 2);
  assert.ok(summary.missing.every((m) => m.fix && m.controls.length));
});

test('issue keys are parsed from free text', () => {
  assert.deepEqual(attest.parseIssueKeys('pay-101, PAY-102;PAY-101 nonsense'), ['PAY-101', 'PAY-102']);
  assert.deepEqual(attest.parseIssueKeys(undefined), []);
});
