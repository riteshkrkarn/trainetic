import { list, save } from '../../../store';
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function allowed(request: Request) {
  const host = request.headers.get('host') || '';
  const url = new URL(`http://${host}`);
  const origin = request.headers.get('origin');
  return ['localhost', '127.0.0.1'].includes(url.hostname) && (!origin || origin === `http://${host}`);
}
export async function GET(request: Request, { params }: { params: Promise<{ kind: string }> }) {
  try { if (!allowed(request)) throw new Error('Origin not allowed'); const { kind } = await params; return Response.json(list(kind), { headers: { 'Cache-Control': 'no-store' } }); }
  catch (error) { return Response.json({ error: error instanceof Error ? error.message : 'Invalid request' }, { status: 400 }); }
}
export async function POST(request: Request, { params }: { params: Promise<{ kind: string }> }) {
  try { if (!allowed(request)) throw new Error('Origin not allowed'); const { kind } = await params; const body = await request.text(); if (body.length > 1000000) throw new Error('Request too large'); return Response.json(save(kind, JSON.parse(body))); }
  catch (error) { return Response.json({ error: error instanceof Error ? error.message : 'Invalid request' }, { status: 400 }); }
}
