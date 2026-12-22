import { withStore } from '../../../../server/api';
import { RecordError } from '../../../../server/cloud-store';

export const runtime = 'nodejs';
type Context = { params: Promise<{ kind: string; id: string }> };

export async function GET(request: Request, { params }: Context) {
  const { kind, id } = await params;
  return withStore(request, async store => {
    const instructions = kind === 'exercises' && await store.exerciseGuide(id);
    if (!instructions) throw new RecordError('Guide not found', 404);
    return { instructions };
  });
}

export async function DELETE(request: Request, { params }: Context) {
  const { kind, id } = await params;
  return withStore(request, async store => ({ deleted: await store.remove(kind, id) }));
}
