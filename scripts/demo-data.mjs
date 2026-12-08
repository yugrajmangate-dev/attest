// Demo data for the video: a fintech team ships UPI refunds in release PAY 2.4.0.
// Each work item has a different evidence state, so every Attest verdict appears.
// People in pull requests are fictional CI handles.

export const PROJECT = { key: 'PAY', name: 'Payments', description: 'UPI payments and refunds platform' };
export const RELEASE = { name: '2.4.0', description: 'UPI partial refunds' };
export const SPACE = { key: 'COMP', name: 'Compliance', description: 'Audit evidence for SOC 2 and ISO 27001' };

export const DESIGN_PAGE = {
  title: 'UPI refunds 2.4: design and runbook',
  storage: [
    '<h2>Scope</h2><p>Partial refunds for UPI payments, encrypted VPA storage and rate limits on the refund API.</p>',
    '<h2>Design</h2><p>Refunds are created through the payments API, sent to the PSP and reconciled from status webhooks.</p>',
    '<h2>Runbook</h2><ul><li>Dashboards: refund success rate, PSP latency.</li><li>Rollback: disable the <code>partial_refunds</code> flag, then redeploy the previous image.</li></ul>',
  ].join(''),
};

// signOffs: roles recorded in Attest by the person running the seed (as in the issue panel).
// pullRequest: sent through the CI web trigger, like a pipeline would.
export const ITEMS = [
  {
    summary: 'Partial refunds for UPI payments',
    labels: ['production', 'payments'],
    description: [
      'Let merchants refund part of a UPI payment from the dashboard and the API.',
      'Rollback: turn off the partial_refunds flag; full refunds keep working.',
    ],
    linkDesignPage: true,
    signOffs: ['release-approver'],
    pullRequest: { id: 'payments-api#142', author: 'arjun.k', approvers: ['meera.n'], buildStatus: 'SUCCESSFUL' },
    // Expected: at risk, missing the security sign-off for a payments change.
  },
  {
    summary: 'Encrypt stored VPA handles at rest',
    labels: ['production', 'pii', 'encryption'],
    description: [
      'Encrypt UPI VPA handles with the KMS data key before they are stored.',
      'Rollback: the reader accepts both formats, so revert plan is to redeploy the previous writer.',
    ],
    linkDesignPage: true,
    signOffs: ['release-approver', 'security-reviewer'],
    pullRequest: { id: 'payments-api#139', author: 'meera.n', approvers: ['arjun.k', 'sana.r'], buildStatus: 'SUCCESSFUL' },
    // Expected: ready.
  },
  {
    summary: 'Retry refund status webhooks with backoff',
    labels: ['production'],
    description: ['Retry failed PSP status webhooks up to 5 times with exponential backoff.'],
    linkDesignPage: false,
    signOffs: [],
    pullRequest: { id: 'payments-api#145', author: 'kabir.d', approvers: ['kabir.d'], buildStatus: 'FAILED' },
    // Expected: blocked (self-approved, failing build, no rollback plan, no approval, no design link).
  },
  {
    summary: 'Update the refund FAQ in the help center',
    labels: [],
    description: ['Explain partial refunds and their timelines in the merchant help center.'],
    linkDesignPage: false,
    signOffs: [],
    pullRequest: { id: 'help-center#58', author: 'sana.r', approvers: ['meera.n'], buildStatus: 'SUCCESSFUL' },
    // Expected: ready (not a production change).
  },
  {
    summary: 'Rate-limit the refund endpoint',
    labels: ['production', 'payments'],
    description: [
      'Limit refund requests to 20 per merchant per minute.',
      'Rollback: raise the limit in config; no deploy needed.',
    ],
    linkDesignPage: true,
    signOffs: [],
    pullRequest: null,
    // Expected: blocked (no linked code, no approvals).
  },
];
