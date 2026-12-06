import React, { useCallback, useEffect, useState } from 'react';
import ForgeReconciler, {
  Button,
  ButtonGroup,
  DynamicTable,
  Inline,
  Lozenge,
  ProgressBar,
  SectionMessage,
  Spinner,
  Stack,
  Strong,
  Text,
} from '@forge/react';
import { invoke } from '@forge/bridge';

const STATUS = {
  ready: { label: 'Audit-ready', appearance: 'success' },
  gaps: { label: 'Gaps found', appearance: 'moved' },
  blocked: { label: 'Blocked', appearance: 'removed' },
};

const head = {
  cells: [
    { key: 'requirement', content: 'Requirement' },
    { key: 'result', content: 'Result' },
    { key: 'detail', content: 'Evidence or fix' },
  ],
};

const rowsFor = (checks) =>
  checks.map((c) => ({
    key: c.id,
    cells: [
      { key: 'requirement', content: c.title },
      {
        key: 'result',
        content: <Lozenge appearance={c.passed ? 'success' : 'removed'}>{c.passed ? 'Found' : 'Missing'}</Lozenge>,
      },
      { key: 'detail', content: c.passed ? c.evidence : c.fix },
    ],
  }));

function App() {
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const [notice, setNotice] = useState(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    // The resolver returns an evaluated work item, or { error } with a message to show.
    const r = /** @type {{ error?: string } & Record<string, any>} */ (await invoke('getReadiness'));
    if (r && r.error) {
      setError(r.error);
    } else {
      setError(null);
      setResult(r);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const signOff = async (role) => {
    setBusy(true);
    try {
      setNotice(await invoke('recordApproval', { role }));
      await load();
    } finally {
      setBusy(false);
    }
  };

  if (error) {
    return (
      <SectionMessage appearance="error">
        <Text>{error}</Text>
      </SectionMessage>
    );
  }
  if (!result) return <Spinner label="Checking evidence" />;

  const status = STATUS[result.status];
  const missing = result.checks.filter((c) => !c.passed).length;

  return (
    <Stack space="space.200">
      <Inline space="space.100" alignBlock="center">
        <Lozenge appearance={status.appearance} isBold>
          {status.label}
        </Lozenge>
        <Text>
          <Strong>{result.score}%</Strong> of required evidence found{missing ? `, ${missing} missing` : ''}
        </Text>
      </Inline>
      <ProgressBar value={result.score / 100} appearance={result.status === 'ready' ? 'success' : 'default'} ariaLabel="Audit readiness" />
      {notice ? (
        <SectionMessage appearance={notice.ok ? 'success' : 'warning'}>
          <Text>{notice.message || notice.error}</Text>
        </SectionMessage>
      ) : null}
      <DynamicTable head={head} rows={rowsFor(result.checks)} />
      <ButtonGroup label="Sign-offs">
        <Button onClick={() => signOff('release-approver')} isDisabled={busy}>
          Sign off as release approver
        </Button>
        <Button onClick={() => signOff('security-reviewer')} isDisabled={busy}>
          Sign off as security reviewer
        </Button>
      </ButtonGroup>
      <Text>Control references are illustrative mappings, not audit or legal advice.</Text>
    </Stack>
  );
}

ForgeReconciler.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
