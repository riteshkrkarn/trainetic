import { auth } from '../../../../server/auth';
import { appOrigin, cloudMode } from '../../../../server/config';

export const runtime = 'nodejs';

async function handler(request: Request) {
  if (!cloudMode() || request.headers.get('host') !== new URL(appOrigin()).host) {
    return new Response(null, { status: 404 });
  }
  return auth().handler(request);
}

export { handler as GET, handler as POST };
