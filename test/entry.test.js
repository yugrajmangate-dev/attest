import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { route } from '@forge/api';
import * as entry from '../src/index.js';
import { makeConfluenceClient, makeJiraClient } from '../src/adapters/clients.js';

test('every handler named in the manifest is exported', () => {
  const manifest = readFileSync(new URL('../manifest.yml', import.meta.url), 'utf8');
  const handlers = [...manifest.matchAll(/handler: index\.(\w+)/g)].map((m) => m[1]);
  assert.equal(handlers.length, 5);
  for (const h of handlers) assert.ok(entry[h], `src/index.js does not export ${h}`);
});

test('every client path passes the real Forge route tag', async () => {
  const paths = [];
  const request = async (path, init = {}) => {
    paths.push(`${init.method || 'GET'} ${path.value_}`);
    return { status: 404, ok: false, text: async () => '' };
  };
  const jira = makeJiraClient({ request, route });
  const confluence = makeConfluenceClient({ request, route });
  await jira.getIssue('PAY-101');
  await jira.getRemoteLinks('PAY-101');
  await jira.getEvidence('PAY-101');
  await jira.setEvidence('PAY-101', { approvals: [] });
  await jira.searchKeys('project = PAY');
  await jira.getMyself();
  await jira.getDevStatus('10001');
  await confluence.getSpaceId('COMP');
  await assert.rejects(confluence.createPage({ spaceId: '1', title: 't', storage: '' }), { status: 404 });
  assert.deepEqual(paths, [
    'GET /rest/api/3/issue/PAY-101?fields=summary,description,labels,assignee,reporter,status,fixVersions',
    'GET /rest/api/3/issue/PAY-101/remotelink',
    'GET /rest/api/3/issue/PAY-101/properties/attest.evidence',
    'PUT /rest/api/3/issue/PAY-101/properties/attest.evidence',
    'POST /rest/api/3/search/jql',
    'GET /rest/api/3/myself',
    'GET /rest/dev-status/latest/issue/summary?issueId=10001',
    'GET /wiki/api/v2/spaces?keys=COMP',
    'POST /wiki/api/v2/pages',
  ]);
});

test('the CI web trigger checks the token before touching Jira', async () => {
  const saved = process.env.ATTEST_CI_TOKEN;
  try {
    delete process.env.ATTEST_CI_TOKEN;
    assert.equal((await entry.ciEvidenceWebtrigger({ headers: {}, body: '{}' })).statusCode, 503);
    process.env.ATTEST_CI_TOKEN = 'expected-token';
    const res = await entry.ciEvidenceWebtrigger({ headers: { authorization: ['Bearer wrong-token'] }, body: '{}' });
    assert.equal(res.statusCode, 401);
    assert.deepEqual(res.headers, { 'Content-Type': ['application/json'] });
  } finally {
    if (saved === undefined) delete process.env.ATTEST_CI_TOKEN;
    else process.env.ATTEST_CI_TOKEN = saved;
  }
});
