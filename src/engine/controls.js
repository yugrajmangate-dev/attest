// Evidence requirements and the framework controls they support.
// Mappings are illustrative references for demo purposes, not audit or legal advice.

export const FRAMEWORKS = {
  SOC2: 'SOC 2',
  ISO27001: 'ISO/IEC 27001:2022',
  HIPAA: 'HIPAA Security Rule',
};

// Labels that mark a work item as touching sensitive data or systems.
export const SENSITIVE_LABELS = ['security', 'pii', 'phi', 'payments', 'auth', 'encryption'];

export const REQUIREMENTS = [
  {
    id: 'traceable-change',
    title: 'Change is traceable to code',
    controls: ['SOC2 CC8.1', 'ISO27001 A.8.32'],
    appliesTo: () => true,
    check: (item) => item.pullRequests.length > 0,
    evidence: (item) => `${item.pullRequests.length} linked pull request(s)`,
    fix: 'Link the pull request or commit that implements this change.',
  },
  {
    id: 'independent-review',
    title: 'Code reviewed by someone other than the author',
    controls: ['SOC2 CC8.1', 'ISO27001 A.8.28'],
    appliesTo: (item) => item.pullRequests.length > 0,
    check: (item) =>
      item.pullRequests.every((pr) => pr.approvers.some((a) => a !== pr.author)),
    evidence: (item) =>
      item.pullRequests.map((pr) => `${pr.id} approved by ${pr.approvers.join(', ') || 'nobody'}`).join('; '),
    fix: 'Get an approval from a reviewer who is not the pull request author.',
  },
  {
    id: 'tests-passed',
    title: 'Automated tests passed',
    controls: ['SOC2 CC8.1', 'ISO27001 A.8.29'],
    appliesTo: (item) => item.pullRequests.length > 0,
    check: (item) => item.pullRequests.every((pr) => pr.buildStatus === 'SUCCESSFUL'),
    evidence: (item) => item.pullRequests.map((pr) => `${pr.id}: build ${pr.buildStatus || 'unknown'}`).join('; '),
    fix: 'Run the CI pipeline and make sure the build and tests pass.',
  },
  {
    id: 'release-approval',
    title: 'Production release approved',
    controls: ['SOC2 CC8.1', 'ISO27001 A.8.32'],
    appliesTo: (item) => item.environment === 'production',
    check: (item) => item.approvals.some((a) => a.role === 'release-approver'),
    evidence: (item) => item.approvals.filter((a) => a.role === 'release-approver').map((a) => a.by).join(', '),
    fix: 'Ask a release approver to approve this change before it ships.',
  },
  {
    id: 'rollback-plan',
    title: 'Rollback plan documented',
    controls: ['ISO27001 A.8.32'],
    appliesTo: (item) => item.environment === 'production',
    check: (item) => /rollback|roll back|revert plan/i.test(item.description || ''),
    evidence: () => 'Rollback section found in the description',
    fix: 'Add a short "Rollback" section to the description.',
  },
  {
    id: 'security-review',
    title: 'Security review for sensitive changes',
    controls: ['SOC2 CC7.1', 'ISO27001 A.8.25', 'HIPAA 164.308(a)(1)'],
    appliesTo: (item) => item.labels.some((l) => SENSITIVE_LABELS.includes(l.toLowerCase())),
    check: (item) => item.approvals.some((a) => a.role === 'security-reviewer'),
    evidence: (item) => item.approvals.filter((a) => a.role === 'security-reviewer').map((a) => a.by).join(', '),
    fix: 'Request a sign-off from the security team because this change touches sensitive data.',
  },
  {
    id: 'design-doc',
    title: 'Design or runbook linked',
    controls: ['ISO27001 A.5.37'],
    appliesTo: (item) => item.environment === 'production',
    check: (item) => item.docs.length > 0,
    evidence: (item) => item.docs.map((d) => d.title).join(', '),
    fix: 'Link the Confluence design page or runbook for this change.',
  },
];
