// Converts raw Jira REST responses into the engine's work-item shape.
// Sources: the issue (fields), its remote links (Confluence pages), the Jira
// development panel (pull requests and builds) and the app's own issue
// property "attest.evidence" (approvals recorded through Attest).

const PRODUCTION_LABELS = ['production', 'prod', 'release'];

// Flatten Atlassian Document Format (ADF) into plain text.
export function adfToText(node) {
  if (!node) return '';
  if (typeof node === 'string') return node;
  if (node.type === 'text') return node.text || '';
  const children = (node.content || []).map(adfToText);
  const blockTypes = ['paragraph', 'heading', 'listItem', 'codeBlock', 'blockquote'];
  return blockTypes.includes(node.type) ? children.join('') + '\n' : children.join('');
}

export function pullRequestsFromDevStatus(devStatus) {
  const detail = devStatus?.detail || [];
  return detail.flatMap((d) =>
    (d.pullRequests || []).map((pr) => ({
      id: pr.id || pr.url,
      author: pr.author?.name || pr.author?.accountId || 'unknown',
      approvers: (pr.reviewers || []).filter((r) => r.approved).map((r) => r.name || r.accountId),
      buildStatus: pr.buildStatus || d.builds?.[0]?.state || null,
    })),
  );
}

// The same pull request can arrive from the development panel and from CI
// (web trigger). Merge by id: union of approvers, a known author and build wins.
export function mergePullRequests(lists) {
  const byId = new Map();
  for (const pr of lists.flat()) {
    const prev = byId.get(pr.id);
    if (!prev) {
      byId.set(pr.id, { ...pr, approvers: pr.approvers || [] });
      continue;
    }
    byId.set(pr.id, {
      ...prev,
      ...pr,
      author: prev.author && prev.author !== 'unknown' ? prev.author : pr.author,
      approvers: [...new Set([...prev.approvers, ...(pr.approvers || [])])],
      buildStatus: pr.buildStatus || prev.buildStatus || null,
    });
  }
  return [...byId.values()];
}

export function toWorkItem({ issue, remoteLinks = [], devStatus = null, evidence = null }) {
  const fields = issue.fields || {};
  const labels = fields.labels || [];
  const environment = labels.some((l) => PRODUCTION_LABELS.includes(l.toLowerCase())) ? 'production' : 'non-production';

  const docs = remoteLinks
    .filter((l) => /confluence/i.test(l.application?.type || '') || /\/wiki\//.test(l.object?.url || ''))
    .map((l) => ({ title: l.object?.title || 'Linked page', url: l.object?.url }));

  const pullRequests = mergePullRequests([
    pullRequestsFromDevStatus(devStatus),
    (evidence && evidence.pullRequests) || [],
  ]);

  return {
    key: issue.key,
    summary: fields.summary || '',
    description: adfToText(fields.description),
    environment,
    labels,
    pullRequests,
    approvals: (evidence && evidence.approvals) || [],
    docs,
  };
}
