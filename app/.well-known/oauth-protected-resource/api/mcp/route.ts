import { appOrigin, cloudMode } from '../../../../../server/config';
import { resourceUrl, scopes } from '../../../../../server/auth';

export function GET() {
  if (!cloudMode()) return new Response(null, { status: 404 });
  return Response.json({
    resource: resourceUrl(),
    resource_name: 'Trainetic',
    authorization_servers: [appOrigin() + '/api/auth'],
    scopes_supported: scopes,
    bearer_methods_supported: ['header'],
  }, { headers: { 'Access-Control-Allow-Origin': '*' } });
}
