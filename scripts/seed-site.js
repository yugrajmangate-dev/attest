// Creates the demo project, release, work items, Confluence space and design page
// on an Atlassian site. Runs in the browser on the site while signed in as a site
// admin (it uses the session, so no API token is needed). Safe to run twice: it
// reuses what already exists.
//
// Usage: open https://<site>.atlassian.net, then in the console:
//   await seedAttestDemo(DATA)   // DATA = the exports of scripts/demo-data.mjs
// Returns { keys: { <summary>: <issue key> }, log: [...] }.

async function seedAttestDemo(data) {
  const log = [];
  const headers = { 'Content-Type': 'application/json', Accept: 'application/json', 'X-Atlassian-Token': 'no-check' };

  async function call(method, path, body, okStatuses = []) {
    const res = await fetch(path, { method, headers, credentials: 'same-origin', body: body === undefined ? undefined : JSON.stringify(body) });
    const text = await res.text();
    const json = text ? (() => { try { return JSON.parse(text); } catch { return { raw: text.slice(0, 300) }; } })() : null;
    if (!res.ok && !okStatuses.includes(res.status)) {
      throw new Error(`${method} ${path} failed with ${res.status}: ${JSON.stringify(json).slice(0, 400)}`);
    }
    return { status: res.status, json };
  }

  const me = (await call('GET', '/rest/api/3/myself')).json;

  // Jira project
  let project = (await call('GET', `/rest/api/3/project/${data.PROJECT.key}`, undefined, [404])).json;
  if (!project?.id) {
    const templates = [
      'com.pyxis.greenhopper.jira:gh-simplified-kanban-classic',
      'com.pyxis.greenhopper.jira:gh-simplified-scrum-classic',
    ];
    let lastError;
    for (const projectTemplateKey of templates) {
      try {
        await call('POST', '/rest/api/3/project', {
          key: data.PROJECT.key,
          name: data.PROJECT.name,
          description: data.PROJECT.description,
          projectTypeKey: 'software',
          projectTemplateKey,
          leadAccountId: me.accountId,
          assigneeType: 'UNASSIGNED',
        });
        lastError = null;
        log.push(`Created project ${data.PROJECT.key} (${projectTemplateKey})`);
        break;
      } catch (err) {
        lastError = err;
      }
    }
    if (lastError) throw lastError;
    project = (await call('GET', `/rest/api/3/project/${data.PROJECT.key}`)).json;
  } else {
    log.push(`Project ${data.PROJECT.key} exists`);
  }

  // Release
  const versions = (await call('GET', `/rest/api/3/project/${data.PROJECT.key}/versions`)).json || [];
  if (!versions.some((v) => v.name === data.RELEASE.name)) {
    await call('POST', '/rest/api/3/version', { name: data.RELEASE.name, description: data.RELEASE.description, projectId: Number(project.id) });
    log.push(`Created release ${data.RELEASE.name}`);
  }

  // Issue type: Story if the project has it, otherwise Task
  const meta = (await call('GET', `/rest/api/3/issue/createmeta/${data.PROJECT.key}/issuetypes`)).json;
  const types = (meta.issueTypes || meta.values || []).filter((t) => !t.subtask);
  const issueType = types.find((t) => t.name === 'Story') || types.find((t) => t.name === 'Task') || types[0];
  if (!issueType) throw new Error('No issue type found in the project.');

  // Confluence space and design page
  let space = (await call('GET', `/wiki/api/v2/spaces?keys=${data.SPACE.key}`)).json?.results?.[0];
  if (!space) {
    await call('POST', '/wiki/rest/api/space', {
      key: data.SPACE.key,
      name: data.SPACE.name,
      description: { plain: { value: data.SPACE.description, representation: 'plain' } },
    });
    space = (await call('GET', `/wiki/api/v2/spaces?keys=${data.SPACE.key}`)).json.results[0];
    log.push(`Created Confluence space ${data.SPACE.key}`);
  }
  const title = encodeURIComponent(data.DESIGN_PAGE.title);
  let page = (await call('GET', `/wiki/api/v2/spaces/${space.id}/pages?title=${title}`)).json?.results?.[0];
  if (!page) {
    page = (await call('POST', '/wiki/api/v2/pages', {
      spaceId: space.id,
      status: 'current',
      title: data.DESIGN_PAGE.title,
      body: { representation: 'storage', value: data.DESIGN_PAGE.storage },
    })).json;
    log.push(`Created page "${data.DESIGN_PAGE.title}"`);
  }
  const pageUrl = `${location.origin}/wiki${page._links.webui}`;

  // Work items
  const existing = (await call('POST', '/rest/api/3/search/jql', {
    jql: `project = ${data.PROJECT.key} ORDER BY created ASC`,
    fields: ['summary'],
    maxResults: 100,
  })).json.issues || [];
  const keys = {};
  for (const item of data.ITEMS) {
    let key = existing.find((i) => i.fields.summary === item.summary)?.key;
    if (!key) {
      key = (await call('POST', '/rest/api/3/issue', {
        fields: {
          project: { key: data.PROJECT.key },
          issuetype: { id: issueType.id },
          summary: item.summary,
          labels: item.labels,
          fixVersions: [{ name: data.RELEASE.name }],
          description: {
            type: 'doc',
            version: 1,
            content: item.description.map((text) => ({ type: 'paragraph', content: [{ type: 'text', text }] })),
          },
        },
      })).json.key;
      log.push(`Created ${key}: ${item.summary}`);
    }
    keys[item.summary] = key;

    if (item.linkDesignPage) {
      await call('POST', `/rest/api/3/issue/${key}/remotelink`, {
        globalId: `attest-demo-design-${page.id}`,
        application: { type: 'com.atlassian.confluence', name: 'Confluence' },
        relationship: 'Wiki Page',
        object: { url: pageUrl, title: data.DESIGN_PAGE.title },
      });
    }

    if (item.signOffs.length) {
      const current = (await call('GET', `/rest/api/3/issue/${key}/properties/attest.evidence`, undefined, [404])).json;
      const evidence = current?.value || {};
      const others = (evidence.approvals || []).filter((a) => !(a.accountId === me.accountId && item.signOffs.includes(a.role)));
      const mine = item.signOffs.map((role) => ({ by: me.displayName, accountId: me.accountId, role, at: new Date().toISOString() }));
      await call('PUT', `/rest/api/3/issue/${key}/properties/attest.evidence`, { ...evidence, approvals: [...others, ...mine] });
      log.push(`${key}: signed off as ${item.signOffs.join(' and ')}`);
    }
  }

  return { keys, spaceKey: data.SPACE.key, pageUrl, log };
}
