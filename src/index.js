// Forge entry points. Each handler wires the Forge APIs into src/service.js.
import { asApp, asUser, route } from '@forge/api';
import ResolverModule from '@forge/resolver';
import { makeConfluenceClient, makeJiraClient } from './adapters/clients.js';
import * as attest from './service.js';

// Forge bundles this file, which unwraps the default export; plain Node (the smoke
// test) sees the CommonJS exports object instead.
const Resolver = ResolverModule.default ?? ResolverModule;

// Requests run as the current user, so Attest only sees what that user can see.
const userJira = () => makeJiraClient({ request: (path, init) => asUser().requestJira(path, init), route });
const userConfluence = () =>
  makeConfluenceClient({ request: (path, init) => asUser().requestConfluence(path, init), route });
// CI calls arrive with no user, so the web trigger acts as the app.
const appJira = () => makeJiraClient({ request: (path, init) => asApp().requestJira(path, init), route });

// Errors become a plain message the agent or the panel can show.
async function safely(fn) {
  try {
    return await fn();
  } catch (err) {
    if (err instanceof attest.UserError) return { error: err.message };
    console.error(err);
    return { error: 'Attest could not reach Jira or Confluence just now. Please try again in a minute.' };
  }
}

const contextIssueKey = (payload) => payload?.issueKey || payload?.context?.jira?.issueKey;

// Rovo actions
export const checkItemAction = (payload) =>
  safely(async () => attest.summarizeForAgent(await attest.checkItem(userJira(), contextIssueKey(payload))));

export const checkReleaseAction = (payload) =>
  safely(async () => attest.summarizeReleaseForAgent(await attest.checkRelease(userJira(), payload || {})));

export const draftPageAction = (payload) =>
  safely(() => {
    const releaseScope = payload?.fixVersion || payload?.jql;
    const issueKeys = payload?.issueKeys || (releaseScope ? undefined : contextIssueKey(payload));
    return attest.draftEvidencePage(userJira(), userConfluence(), { ...payload, issueKeys });
  });

// Issue panel resolver
const resolver = new Resolver();
resolver.define('getReadiness', ({ context }) => safely(() => attest.checkItem(userJira(), context.extension.issue.key)));
resolver.define('recordApproval', ({ payload, context }) =>
  safely(() =>
    attest.recordApproval(userJira(), {
      issueKey: context.extension.issue.key,
      role: payload.role,
      accountId: context.accountId,
    }),
  ),
);
export const resolverHandler = resolver.getDefinitions();

// Web trigger for CI: POST JSON with "Authorization: Bearer <ATTEST_CI_TOKEN>".
const respond = (statusCode, body) => ({
  statusCode,
  headers: { 'Content-Type': ['application/json'] },
  body: JSON.stringify(body),
});

export async function ciEvidenceWebtrigger(request) {
  const raw = request?.headers?.authorization;
  const auth = (Array.isArray(raw) ? raw[0] : raw) || '';
  const token = auth.startsWith('Bearer ') ? auth.slice(7) : '';
  try {
    const result = await attest.ingestCiEvidence(appJira(), { token, body: request?.body }, process.env.ATTEST_CI_TOKEN);
    return respond(result.status, { message: result.message });
  } catch (err) {
    console.error(err);
    return respond(500, { message: 'Could not record the evidence.' });
  }
}
