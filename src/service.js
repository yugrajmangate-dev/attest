// Attest use cases. Pure orchestration over injected Jira and Confluence clients,
// so every path is testable without Forge. src/index.js wires these to Forge.
import { timingSafeEqual } from 'node:crypto';
import { evaluateItem, evaluateRelease } from './engine/evaluate.js';
import { toWorkItem } from './adapters/jira.js';
import { ApiError } from './adapters/clients.js';
import { buildEvidencePage } from './confluence/page.js';

export const ROLES = { 'release-approver': 'release approver', 'security-reviewer': 'security reviewer' };
const KEY_PATTERN = /^[A-Z][A-Z0-9_]+-\d+$/;
const BUILD_STATES = ['SUCCESSFUL', 'FAILED', 'IN_PROGRESS'];
const MAX_ITEMS = 50;

// An error whose message is safe and useful to show to the user or the agent.
export class UserError extends Error {
  constructor(message) {
    super(message);
    this.name = 'UserError';
  }
}

export function parseIssueKeys(input) {
  const parts = String(input || '').toUpperCase().split(/[\s,;]+/);
  return [...new Set(parts.filter((k) => KEY_PATTERN.test(k)))];
}

async function mapLimit(items, limit, fn) {
  const out = new Array(items.length);
  let next = 0;
  const worker = async () => {
    while (next < items.length) {
      const i = next++;
      out[i] = await fn(items[i]);
    }
  };
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
  return out;
}

function normalizeKey(issueKey) {
  const key = String(issueKey || '').trim().toUpperCase();
  if (!KEY_PATTERN.test(key)) throw new UserError(`"${issueKey || ''}" is not a work item key like PAY-101.`);
  return key;
}

export async function loadWorkItem(jira, issueKey) {
  const key = normalizeKey(issueKey);
  const issue = await jira.getIssue(key);
  if (!issue) throw new UserError(`${key} was not found, or you do not have permission to see it.`);
  const [remoteLinks, evidence, devStatus] = await Promise.all([
    jira.getRemoteLinks(key),
    jira.getEvidence(key),
    jira.getDevStatus(issue.id),
  ]);
  return toWorkItem({ issue, remoteLinks, devStatus, evidence });
}

export async function checkItem(jira, issueKey) {
  return evaluateItem(await loadWorkItem(jira, issueKey));
}

export function releaseJql({ projectKey, fixVersion, jql } = {}) {
  if (jql) return jql;
  if (!projectKey || !fixVersion) throw new UserError('Give a project key and a fix version, or a JQL query.');
  const quote = (s) => `"${String(s).replace(/(["\\])/g, '\\$1')}"`;
  return `project = ${quote(projectKey)} AND fixVersion = ${quote(fixVersion)} ORDER BY key ASC`;
}

async function loadMany(jira, keys) {
  if (!keys.length) throw new UserError('No work items matched.');
  return mapLimit(keys.slice(0, MAX_ITEMS), 5, (k) => loadWorkItem(jira, k));
}

export async function checkRelease(jira, params) {
  const keys = await jira.searchKeys(releaseJql(params), MAX_ITEMS);
  return evaluateRelease(await loadMany(jira, keys));
}

export async function recordApproval(jira, { issueKey, role, accountId, now = new Date() }) {
  if (!ROLES[role]) throw new UserError(`Unknown sign-off role "${role}".`);
  const key = normalizeKey(issueKey);
  const issue = await jira.getIssue(key);
  if (!issue) throw new UserError(`${key} was not found, or you do not have permission to see it.`);
  if (issue.fields?.assignee?.accountId && issue.fields.assignee.accountId === accountId) {
    return { ok: false, message: 'You are the assignee of this work item, so your sign-off would not be independent. Ask someone else to approve.' };
  }
  const me = await jira.getMyself();
  const evidence = (await jira.getEvidence(key)) || {};
  const approvals = (evidence.approvals || []).filter((a) => !(a.accountId === accountId && a.role === role));
  approvals.push({ by: me?.displayName || accountId, accountId, role, at: now.toISOString() });
  await jira.setEvidence(key, { ...evidence, approvals });
  return { ok: true, message: `Recorded your sign-off as ${ROLES[role]} on ${key}.` };
}

export async function draftEvidencePage(jira, confluence, params) {
  const { spaceKey, issueKeys, projectKey, fixVersion, jql, siteUrl = null, now = new Date() } = params || {};
  if (!spaceKey) throw new UserError('Which Confluence space should the page go in? Give its space key.');

  let keys = parseIssueKeys(issueKeys);
  let scope;
  if (keys.length) {
    scope = keys.length === 1 ? keys[0] : `${keys.length} work items`;
  } else {
    keys = await jira.searchKeys(releaseJql({ projectKey, fixVersion, jql }), MAX_ITEMS);
    scope = jql ? 'selected work items' : `${projectKey} ${fixVersion}`;
  }

  const results = (await loadMany(jira, keys)).map(evaluateItem);
  const spaceId = await confluence.getSpaceId(spaceKey);
  if (!spaceId) throw new UserError(`Confluence space ${spaceKey} was not found, or you cannot see it.`);

  const page = buildEvidencePage({ scope, results, generatedAt: now, siteUrl });
  let created;
  try {
    created = await confluence.createPage({ spaceId, title: page.title, storage: page.storage });
  } catch (err) {
    // Titles are unique per space: a second page on the same day gets the time added.
    if (!(err instanceof ApiError) || err.status !== 400 || !/already exists/i.test(err.message)) throw err;
    const title = `${page.title} ${now.toISOString().slice(11, 16)} UTC`;
    created = await confluence.createPage({ spaceId, title, storage: page.storage });
  }
  const ready = results.filter((r) => r.status === 'ready').length;
  return { page: created, readyItems: `${ready} of ${results.length}` };
}

function sameSecret(given, expected) {
  const a = Buffer.from(String(given || ''));
  const b = Buffer.from(String(expected || ''));
  return a.length > 0 && a.length === b.length && timingSafeEqual(a, b);
}

// CI reports a pull request's review and build result for a work item.
// Body: { issueKey, pullRequest: { id, url?, author, approvers?, buildStatus? } }
export async function ingestCiEvidence(jira, { token, body }, expectedToken, now = new Date()) {
  if (!expectedToken) return { status: 503, message: 'The CI token is not configured on this site.' };
  if (!sameSecret(token, expectedToken)) return { status: 401, message: 'Invalid or missing token.' };

  let data;
  try {
    data = typeof body === 'string' ? JSON.parse(body) : body;
  } catch {
    return { status: 400, message: 'The body must be JSON.' };
  }
  const key = String(data?.issueKey || '').toUpperCase();
  const pr = data?.pullRequest;
  if (!KEY_PATTERN.test(key) || !pr?.id || !pr?.author) {
    return { status: 400, message: 'Expected issueKey, pullRequest.id and pullRequest.author.' };
  }

  const issue = await jira.getIssue(key);
  if (!issue) return { status: 404, message: `${key} was not found.` };

  const evidence = (await jira.getEvidence(key)) || {};
  const id = String(pr.id);
  const pullRequests = (evidence.pullRequests || []).filter((p) => p.id !== id);
  pullRequests.push({
    id,
    url: pr.url ? String(pr.url) : null,
    author: String(pr.author),
    approvers: Array.isArray(pr.approvers) ? pr.approvers.map(String) : [],
    buildStatus: BUILD_STATES.includes(pr.buildStatus) ? pr.buildStatus : null,
    at: now.toISOString(),
  });
  await jira.setEvidence(key, { ...evidence, pullRequests });
  return { status: 200, message: `Recorded ${id} on ${key}.` };
}

// Compact shapes for the Rovo agent: verdict first, then gaps with fixes.
export function summarizeForAgent(result) {
  return {
    workItem: result.key,
    summary: result.summary,
    verdict: result.status,
    score: result.score,
    missing: result.checks.filter((c) => !c.passed).map((c) => ({ requirement: c.title, controls: c.controls, fix: c.fix })),
    evidenceFound: result.checks.filter((c) => c.passed).map((c) => ({ requirement: c.title, evidence: c.evidence })),
  };
}

export function summarizeReleaseForAgent(release) {
  return {
    averageReadiness: release.average,
    readyItems: `${release.ready} of ${release.total}`,
    items: release.results.map((r) => ({ workItem: r.key, summary: r.summary, verdict: r.status, score: r.score })),
    gaps: release.gaps,
  };
}
