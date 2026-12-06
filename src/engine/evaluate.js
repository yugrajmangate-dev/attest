import { REQUIREMENTS } from './controls.js';

// Normalize partial input so the checks never crash on missing fields.
export function normalizeItem(raw = {}) {
  return {
    key: raw.key || 'UNKNOWN',
    summary: raw.summary || '',
    description: raw.description || '',
    environment: raw.environment || 'non-production',
    labels: raw.labels || [],
    pullRequests: (raw.pullRequests || []).map((pr) => ({
      id: pr.id,
      author: pr.author,
      approvers: pr.approvers || [],
      buildStatus: pr.buildStatus || null,
    })),
    approvals: raw.approvals || [],
    docs: raw.docs || [],
  };
}

// Evaluate one work item against every applicable evidence requirement.
export function evaluateItem(raw) {
  const item = normalizeItem(raw);
  const checks = REQUIREMENTS.filter((r) => r.appliesTo(item)).map((r) => {
    const passed = Boolean(r.check(item));
    return {
      id: r.id,
      title: r.title,
      controls: r.controls,
      passed,
      evidence: passed ? r.evidence(item) : null,
      fix: passed ? null : r.fix,
    };
  });
  const passedCount = checks.filter((c) => c.passed).length;
  const score = checks.length === 0 ? 100 : Math.round((passedCount / checks.length) * 100);
  const status = score === 100 ? 'ready' : score >= 60 ? 'gaps' : 'blocked';
  return { key: item.key, summary: item.summary, score, status, checks };
}

// Summarize many work items, e.g. a release or sprint.
export function evaluateRelease(items) {
  const results = items.map(evaluateItem);
  const gaps = results.flatMap((r) =>
    r.checks.filter((c) => !c.passed).map((c) => ({ key: r.key, requirement: c.title, fix: c.fix })),
  );
  const average = results.length
    ? Math.round(results.reduce((s, r) => s + r.score, 0) / results.length)
    : 100;
  return { average, ready: results.filter((r) => r.status === 'ready').length, total: results.length, gaps, results };
}
