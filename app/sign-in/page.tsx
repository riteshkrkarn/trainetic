import { notFound } from 'next/navigation';
import { cloudMode } from '../../server/config';
import { AccessLayout } from '../components/auth/access-layout';
import { SignIn } from '../components/auth/access-forms';

export const dynamic = 'force-dynamic';

export default function SignInPage() {
  if (!cloudMode()) notFound();
  return (
    <AccessLayout>
      <SignIn allowSignup={process.env.TRAINETIC_ALLOW_SIGNUP === 'true'} />
    </AccessLayout>
  );
}
