import { headers } from 'next/headers';
import { notFound } from 'next/navigation';
import { verifyOAuthQueryParams } from '@better-auth/oauth-provider';
import { auth, readScope, writeScope, resourceUrl } from '../../server/auth';
import { cloudMode } from '../../server/config';
import { AccessLayout } from '../components/auth/access-layout';
import { ConsentActions } from '../components/auth/access-forms';

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export const dynamic = 'force-dynamic';

export default async function Consent({ searchParams }: Props) {
  if (!cloudMode()) notFound();
  const params = new URLSearchParams();
  for (const [key, values] of Object.entries(await searchParams)) {
    if (values) for (const value of [values].flat()) params.append(key, value);
  }
  const incoming = await headers();
  const session = await auth().api.getSession({ headers: incoming });
  const client = params.get('client_id');
  const redirect = params.get('redirect_uri');
  const scopes = params.get('scope')?.split(' ') ?? [];
  if (!session || !client || !redirect || !scopes.includes(readScope) ||
    params.get('resource') !== resourceUrl() || !await verifyOAuthQueryParams(params.toString(), (await auth().$context).secret)) {
    return <AccessLayout><p role="alert">This request is invalid or has expired. Reconnect from your assistant.</p></AccessLayout>;
  }
  const details = await auth().api.getOAuthClientPublic({ headers: incoming, query: { client_id: client } });
  return (
    <AccessLayout>
      <div className="grid gap-5 wrap-anywhere">
        <h1 className="font-display text-5xl font-bold">Connect an assistant<span className="text-accent">?</span></h1>
        <p>Only approve a connection you started. Check the destination before sharing data from <strong>{session.user.email}</strong>.</p>
        <div className="rounded-r-lg border-l-4 border-accent bg-cobalt-light p-4 text-xs">
          {details.client_name && <><p>Client-provided name</p><strong className="mb-3 block">{details.client_name}</strong></>}
          <p>Return address</p><strong>{redirect}</strong>
          <p className="mt-3">Client ID</p><strong>{client}</strong>
        </div>
        <ul className="list-disc space-y-2 pl-5 marker:text-accent">
          <li>Read your exercises, routines, notes, workout history and training insights.</li>
          {scopes.includes('offline_access') && <li>Keep accessing your account while you are away.</li>}
        </ul>
        <ConsentActions requested={scopes} writeScope={writeScope} />
      </div>
    </AccessLayout>
  );
}
