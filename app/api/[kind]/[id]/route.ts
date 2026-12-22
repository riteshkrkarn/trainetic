import { exerciseGuide, remove } from '../../../../store';
export const runtime = 'nodejs';

function checkOrigin(request: Request) {
  const host = request.headers.get('host') || '';
  const origin = request.headers.get('origin');
  if (!['localhost', '127.0.0.1'].includes(new URL(`http://${host}`).hostname) || (origin && origin !== `http://${host}`)) throw new Error('Origin not allowed');
}

export async function GET(request: Request, { params }: { params: Promise<{ kind: string; id: string }> }) {
  try {
    checkOrigin(request);
    const { kind, id } = await params;
    const instructions = kind === 'exercises' && exerciseGuide(id);
    if (!instructions) return Response.json({ error: 'Guide not found' }, { status: 404 });
    return Response.json({ instructions });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : 'Invalid request' }, { status: 400 });
  }
}

export async function DELETE(request: Request, { params }: { params: Promise<{ kind: string; id: string }> }) {
  try {
    checkOrigin(request);
    const { kind, id } = await params; return Response.json({ deleted: remove(kind, id) });
  } catch (error) { return Response.json({ error: error instanceof Error ? error.message : 'Invalid request' }, { status: 400 }); }
}
