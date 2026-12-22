import { cloudMode, isTrusted } from './config';
import { auth } from './auth';
import { cloudStore, RecordError } from './cloud-store';
import type { TrainingStore } from './record';

function json(body: unknown, status = 200) {
  return Response.json(body, { status, headers: { 'Cache-Control': 'private, no-store' } });
}

export async function withStore(request: Request, action: (store: TrainingStore) => Promise<unknown>) {
  try {
    if (!isTrusted(request)) return json({ error: 'Origin not allowed' }, 400);
    if (!cloudMode()) return json(await action(await import('../store')));
    const session = await auth().api.getSession({ headers: request.headers });
    if (!session) return json({ error: 'Sign in again to access your training.' }, 401);
    // A stale tab must not display or save another account's data after a login switch.
    if (request.headers.get('x-trainetic-account') !== session.user.id) {
      return json({ error: 'Account changed. Reload to continue.' }, 403);
    }
    return json(await action(cloudStore(session.user.id)));
  } catch (err) {
    if (err instanceof RecordError) return json({ error: err.message }, err.status);
    if (cloudMode()) return json({ error: 'Training data unavailable. Try again.' }, 503);
    return json({ error: err instanceof Error ? err.message : 'Invalid request' }, 400);
  }
}

export async function readJson(request: Request) {
  if (!request.body) throw new RecordError('Missing body');
  const reader = request.body.getReader();
  const decoder = new TextDecoder();
  let text = '';
  let size = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.length;
    if (size > 1_000_000) {
      await reader.cancel();
      throw new RecordError('Request too large', 413);
    }
    text += decoder.decode(value, { stream: true });
  }
  try { return JSON.parse(text + decoder.decode()); }
  catch { throw new RecordError('Invalid JSON'); }
}
