import { oauthProviderAuthServerMetadata } from '@better-auth/oauth-provider';
import { auth } from '../../../../../server/auth';
import { cloudMode } from '../../../../../server/config';

export async function GET(request: Request) {
  if (!cloudMode()) return new Response(null, { status: 404 });
  return oauthProviderAuthServerMetadata(auth())(request);
}
