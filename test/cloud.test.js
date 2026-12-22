import { test } from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { generateCodeChallenge } from 'better-auth/oauth2';
import { Client, StreamableHTTPClientTransport } from '@modelcontextprotocol/client';
import { cloudFixture } from '../scripts/cloud-fixture.mjs';

test('cloud accounts, synchronization and delegated MCP access', { timeout: 120000 }, async () => {
  const fixture = await cloudFixture();
  const { db, origin } = fixture;
  const mcpUrl = origin + '/api/mcp';
  const authUrl = origin + '/api/auth';
  function send(url, data, headers = {}) {
    return fetch(url, {
      method: 'POST', redirect: 'manual', headers: { origin, 'content-type': 'application/json', ...headers },
      body: JSON.stringify(data),
    });
  }
  async function json(response) {
    const text = await response.text();
    assert.ok(response.ok, response.status + ' ' + (response.ok ? '' : text.slice(0, 350)));
    return JSON.parse(text);
  }
  async function account(name) {
    const response = await send(authUrl + '/sign-up/email', {
      email: name + '@example.com', name, password: randomBytes(24).toString('hex'),
    });
    const { user } = await json(response);
    const cookie = response.headers.getSetCookie().map(value => value.split(';')[0]).join('; ');
    const headers = { cookie, 'x-trainetic-account': user.id };
    return {
      id: user.id, headers,
      get: path => fetch(origin + '/api/' + path, { headers }),
      post: (path, data) => send(origin + '/api/' + path, data, headers),
    };
  }
  try {
    await fixture.start();
    assert.equal((await fetch(origin + '/api/workouts')).status, 401);
    const alice = await account('alice');
    const bob = await account('bob');
    const first = await json(await alice.post('workouts', { name: 'Morning', status: 'completed' }));
    const edited = await json(await alice.post('workouts', { ...first, name: 'Evening' }));
    assert.notEqual(edited.version, first.version);
    assert.equal((await alice.post('workouts', { ...first, name: 'Old edit' })).status, 409);
    assert.deepEqual(await json(await bob.get('workouts')), []);
    assert.equal((await bob.post('workouts', edited)).status, 404);
    assert.equal((await send(origin + '/api/workouts', { name: 'Wrong tab' }, {
      ...bob.headers, 'x-trainetic-account': alice.id,
    })).status, 403);
    const otherDelete = await fetch(origin + '/api/workouts/' + first.id, { method: 'DELETE', headers: bob.headers });
    assert.deepEqual(await json(otherDelete), { deleted: false });
    assert.equal((await json(await alice.get('workouts')))[0].name, 'Evening');
    const custom = { name: 'Wall movement', category: 'Strength' };
    await json(await alice.post('exercises', custom));
    assert.equal((await json(await bob.get('exercises'))).length, 896);
    await json(await bob.post('exercises', custom));
    const hidden = await db.query('SELECT * FROM trainetic.records');
    assert.equal(hidden.rows.length, 0, 'The pool must clear transaction-local identity');
    const challenge = await fetch(mcpUrl, { headers: alice.headers });
    assert.equal(challenge.status, 401);
    const resource = await json(await fetch(challenge.headers.get('www-authenticate').match(/resource_metadata="([^"]+)"/)[1]));
    assert.equal(resource.resource, mcpUrl);
    assert.deepEqual(resource.authorization_servers, [authUrl]);
    const metadata = await json(await fetch(origin + '/.well-known/oauth-authorization-server/api/auth'));
    assert.equal(metadata.issuer, authUrl);
    const redirect = 'http://127.0.0.1:31770/callback';
    const scope = 'training:read training:write';
    const registration = await json(await send(metadata.registration_endpoint, {
      client_name: 'Test assistant', redirect_uris: [redirect], token_endpoint_auth_method: 'none',
      grant_types: ['authorization_code'], response_types: ['code'], scope,
    }));
    async function authorize(scopes, accept = true) {
      const verifier = randomBytes(48).toString('base64url');
      const params = new URLSearchParams({
        client_id: registration.client_id, response_type: 'code', redirect_uri: redirect,
        state: 'test-state', resource: mcpUrl, scope: scopes, prompt: 'consent',
        code_challenge: await generateCodeChallenge(verifier), code_challenge_method: 'S256',
      });
      const start = await fetch(metadata.authorization_endpoint + '?' + params, { headers: alice.headers, redirect: 'manual' });
      const consent = new URL(start.status === 302 ? start.headers.get('location') : (await json(start)).url, origin);
      assert.equal(consent.pathname, '/consent', consent.searchParams.get('error_description') ?? consent.pathname);
      const page = await fetch(consent, { headers: alice.headers });
      assert.ok((await page.text()).includes('Allow access'), 'Consent must display a verified request');
      const decision = await json(await send(authUrl + '/oauth2/consent', {
        accept, oauth_query: consent.search.slice(1),
      }, alice.headers));
      const callback = new URL(decision.url);
      assert.equal(callback.searchParams.get('state'), 'test-state');
      if (!accept) return assert.equal(callback.searchParams.get('error'), 'access_denied');
      const code = callback.searchParams.get('code');
      const tokenResponse = await fetch(metadata.token_endpoint, { method: 'POST', body: new URLSearchParams({
        grant_type: 'authorization_code', client_id: registration.client_id, redirect_uri: redirect,
        code, code_verifier: verifier, resource: mcpUrl,
      }) });
      return (await json(tokenResponse)).access_token;
    }
    await authorize('training:read', false);
    for (const permission of ['training:read', scope]) {
      const token = await authorize(permission);
      const headers = { Authorization: 'Bearer ' + token };
      const client = new Client({ name: 'cloud-check', version: '1' });
      try {
        const transport = new StreamableHTTPClientTransport(new URL(mcpUrl), { requestInit: { headers } });
        await client.connect(transport);
        const names = (await client.listTools()).tools.map(tool => tool.name);
        const writable = permission === scope;
        assert.equal(names.includes('save_workout'), writable);
        assert.equal(names.includes('propose_routine'), writable);
        const listed = await client.callTool({ name: 'list_workouts', arguments: {} });
        assert.deepEqual(listed.structuredContent.items.map(item => item.id), [first.id]);
        const proposed = await client.callTool({ name: 'propose_routine', arguments: {
          record: { name: 'Short day', exercises: [{ name: 'Squat', sets: 2, reps: 8 }] },
        } }).catch(err => ({ isError: true, message: err.message }));
        if (!writable) assert.equal(proposed.isError, true);
        assert.equal((await json(await alice.get('proposals'))).length, writable ? 1 : 0);
        assert.deepEqual(await json(await bob.get('proposals')), []);
        const [grant] = await json(await alice.get('auth/oauth2/get-consents'));
        const revoke = authUrl + '/oauth2/delete-consent';
        assert.ok(!(await send(revoke, { id: grant.id }, bob.headers)).ok);
        assert.ok((await send(revoke, { id: grant.id }, alice.headers)).ok);
        assert.equal((await fetch(mcpUrl, { headers })).status, 401);
      } finally {
        await client.close();
      }
    }
    await json(await send(authUrl + '/sign-out', {}, alice.headers));
    assert.equal((await alice.get('workouts')).status, 401);
  } finally {
    await fixture.close();
  }
});
