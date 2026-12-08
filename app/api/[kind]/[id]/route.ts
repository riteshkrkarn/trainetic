import { remove } from '../../../../store';
export const runtime = 'nodejs';
export async function DELETE(request: Request, { params }: { params: Promise<{ kind: string; id: string }> }) {
  try {
    const host = request.headers.get('host') || '';
    const origin = request.headers.get('origin');
    if (!['localhost', '127.0.0.1'].includes(new URL(`http://${host}`).hostname) || (origin && origin !== `http://${host}`)) throw new Error('Origin not allowed');
    const { kind, id } = await params; return Response.json({ deleted: remove(kind, id) });
  } catch (error) { return Response.json({ error: error instanceof Error ? error.message : 'Invalid request' }, { status: 400 }); }
}
