import { WebStandardStreamableHTTPServerTransport } from '@modelcontextprotocol/server';
import { createLocalJWKSet, jwtVerify } from 'jose';
import { activeGrant, auth, readScope, resourceUrl, writeScope } from '../../../server/auth';
import { appOrigin, cloudMode, isTrusted } from '../../../server/config';
import { cloudStore } from '../../../server/cloud-store';
import { createMcpServer } from '../../../server/mcp-server';

export const runtime = 'nodejs';

function challenge(status: 401 | 403) {
  const metadata = appOrigin() + '/.well-known/oauth-protected-resource/api/mcp';
  const error = status === 403 ? ', error="insufficient_scope"' : '';
  return new Response(null, {
    status,
    headers: {
      'WWW-Authenticate': `Bearer resource_metadata="${metadata}", scope="${readScope} ${writeScope}"${error}`,
      'Cache-Control': 'no-store',
    },
  });
}

async function handle(request: Request) {
  if (!cloudMode()) return new Response(null, { status: 404 });
  if (!isTrusted(request)) return new Response(null, { status: 403 });
  const token = /^Bearer (\S+)$/i.exec(request.headers.get('authorization') ?? '')?.[1];
  if (!token) return challenge(401);
  let account: string;
  let canWrite: boolean;
  try {
    const jwks = await auth().api.getJwks();
    const { payload } = await jwtVerify(token, createLocalJWKSet(jwks), {
      issuer: appOrigin() + '/api/auth',
      audience: resourceUrl(),
      typ: 'at+jwt',
      requiredClaims: ['exp', 'sub', 'client_id', 'scope'],
    });
    if (!payload.sub || payload.cnf || typeof payload.scope !== 'string' || typeof payload.client_id !== 'string') return challenge(401);
    const consent = await activeGrant(payload.sub, payload.client_id);
    if (!consent || !consent.resources?.includes(resourceUrl())) return challenge(401);
    const granted = payload.scope.split(' ');
    if (!granted.includes(readScope) || !consent.scopes.includes(readScope)) return challenge(403);
    account = payload.sub;
    canWrite = granted.includes(writeScope) && consent.scopes.includes(writeScope);
  } catch {
    return challenge(401);
  }
  if (request.method !== 'POST') return new Response(null, { status: 405, headers: { Allow: 'POST' } });
  const server = createMcpServer(cloudStore(account), canWrite);
  const transport = new WebStandardStreamableHTTPServerTransport({
    sessionIdGenerator: undefined, enableJsonResponse: true, maxRequestBodySize: 1_000_000,
  });
  await server.connect(transport);
  try {
    return await transport.handleRequest(request);
  } finally {
    await server.close();
  }
}

export { handle as POST, handle as GET, handle as DELETE };
