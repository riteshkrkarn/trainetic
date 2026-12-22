import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { auth } from '../server/auth';
import { cloudMode } from '../server/config';
import { AccountProvider } from './lib/account';
import Trainetic from './trainetic';

export const dynamic = 'force-dynamic';

export default async function Page() {
  if (!cloudMode()) return <Trainetic />;
  const session = await auth().api.getSession({ headers: await headers() });
  if (!session) redirect('/sign-in');
  const { id, name, email } = session.user;
  return (
    <AccountProvider account={{ id, name, email }}>
      <Trainetic />
    </AccountProvider>
  );
}
