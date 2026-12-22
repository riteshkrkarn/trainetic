import { readJson, withStore } from '../../../server/api';

export const runtime = 'nodejs';
type Context = { params: Promise<{ kind: string }> };

export async function GET(request: Request, { params }: Context) {
  const { kind } = await params;
  return withStore(request, async store => store.list(kind));
}

export async function POST(request: Request, { params }: Context) {
  const { kind } = await params;
  return withStore(request, async store => store.save(kind, await readJson(request)));
}
