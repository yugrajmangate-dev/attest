// Thin REST clients for Jira and Confluence. `request` and `route` are injected so
// the same code runs inside Forge (api.asUser().requestJira plus the route tag from
// @forge/api) and in tests (fakes).

export const EVIDENCE_PROPERTY = 'attest.evidence';
const JSON_HEADERS = { Accept: 'application/json', 'Content-Type': 'application/json' };
const ACCEPT_JSON = { headers: { Accept: 'application/json' } };

export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

// 404 means "not there" (null); other failures throw with the status and a short body.
export async function readJson(res, what) {
  if (res.status === 404) return null;
  if (!res.ok) {
    let detail = '';
    try {
      detail = (await res.text()).slice(0, 300);
    } catch {
      // body unreadable; the status is enough
    }
    throw new ApiError(`${what} failed with HTTP ${res.status}${detail ? `: ${detail}` : ''}`, res.status);
  }
  const text = res.status === 204 ? '' : await res.text();
  return text ? JSON.parse(text) : null;
}

export function makeJiraClient({ request, route }) {
  const get = async (path, what) => readJson(await request(path, ACCEPT_JSON), what);

  return {
    getIssue: (key) =>
      get(route`/rest/api/3/issue/${key}?fields=summary,description,labels,assignee,reporter,status,fixVersions`, `Reading ${key}`),

    async getRemoteLinks(key) {
      return (await get(route`/rest/api/3/issue/${key}/remotelink`, `Reading the links of ${key}`)) || [];
    },

    async getEvidence(key) {
      const prop = await get(route`/rest/api/3/issue/${key}/properties/${EVIDENCE_PROPERTY}`, `Reading the evidence of ${key}`);
      return prop ? prop.value : null;
    },

    async setEvidence(key, value) {
      const res = await request(route`/rest/api/3/issue/${key}/properties/${EVIDENCE_PROPERTY}`, {
        method: 'PUT',
        headers: JSON_HEADERS,
        body: JSON.stringify(value),
      });
      await readJson(res, `Saving the evidence of ${key}`);
    },

    async searchKeys(jql, maxResults = 50) {
      const res = await request(route`/rest/api/3/search/jql`, {
        method: 'POST',
        headers: JSON_HEADERS,
        body: JSON.stringify({ jql, fields: ['summary'], maxResults }),
      });
      const data = await readJson(res, 'Searching work items');
      return ((data && data.issues) || []).map((i) => i.key);
    },

    getMyself: () => get(route`/rest/api/3/myself`, 'Reading your profile'),

    // Pull requests from the development panel. This endpoint is internal to Jira and
    // may be refused for app tokens, so failures mean "no data" rather than an error.
    async getDevStatus(issueId) {
      if (!issueId) return null;
      try {
        const summary = await get(route`/rest/dev-status/latest/issue/summary?issueId=${issueId}`, 'Reading development info');
        const types = Object.keys(summary?.summary?.pullrequest?.byInstanceType || {});
        const detail = [];
        for (const applicationType of types) {
          const d = await get(
            route`/rest/dev-status/latest/issue/detail?issueId=${issueId}&applicationType=${applicationType}&dataType=pullrequest`,
            'Reading pull requests',
          );
          detail.push(...((d && d.detail) || []));
        }
        return { detail };
      } catch {
        return null;
      }
    },
  };
}

export function makeConfluenceClient({ request, route }) {
  return {
    async getSpaceId(spaceKey) {
      const data = await readJson(await request(route`/wiki/api/v2/spaces?keys=${spaceKey}`, ACCEPT_JSON), `Finding space ${spaceKey}`);
      return data?.results?.[0]?.id ?? null;
    },

    async createPage({ spaceId, title, storage }) {
      const res = await request(route`/wiki/api/v2/pages`, {
        method: 'POST',
        headers: JSON_HEADERS,
        body: JSON.stringify({ spaceId, status: 'current', title, body: { representation: 'storage', value: storage } }),
      });
      const page = await readJson(res, 'Creating the evidence page');
      if (!page) throw new ApiError('Creating the evidence page failed with HTTP 404', 404);
      const links = page._links || {};
      return { id: page.id, title: page.title, url: links.webui ? `${links.base || ''}${links.webui}` : null };
    },
  };
}
