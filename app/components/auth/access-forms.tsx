'use client';

import { useEffect, useState, type SubmitEvent } from 'react';
import { createAuthClient } from 'better-auth/client';
import { oauthProviderClient } from '@better-auth/oauth-provider/client';
import { ArrowRight } from 'lucide-react';
import { Button, ErrorMessage, Field } from '../ui';

const client = createAuthClient({ plugins: [oauthProviderClient()] });

export function SignIn({ allowSignup }: { allowSignup: boolean }) {
  const [ready, setReady] = useState(false);
  const [creating, setCreating] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => { setReady(true); }, []);

  async function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const email = String(fields.get('email')).trim();
    const password = String(fields.get('password'));
    setPending(true);
    setError('');
    try {
      const { error } = creating
        ? await client.signUp.email({ email, password, name: String(fields.get('name')).trim() })
        : await client.signIn.email({ email, password });
      if (error) {
        setError(creating ? 'Could not create this account. Check the fields or try signing in.' : 'Sign-in failed. Check your email and password.');
      } else if (!new URLSearchParams(location.search).has('sig')) {
        window.location.assign('/');
      }
    } catch {
      setError('Could not connect. Try again.');
    } finally {
      setPending(false);
    }
  }

  return (
    <form method="post" onSubmit={submit} className="grid gap-5">
      <div>
        <h1 className="font-display text-5xl font-bold">{creating ? 'Create account' : 'Sign in'}<span className="text-accent">.</span></h1>
        <p className="mt-2 text-muted">Keep your routines and workout history in sync across devices.</p>
      </div>
      <noscript>Enable JavaScript to sign in.</noscript>
      <fieldset disabled={!ready || pending} className="grid min-w-0 gap-5">
        {creating && <Field label="Name" name="name" autoComplete="name" required maxLength={80} />}
        <Field label="Email" name="email" type="email" autoComplete="email" required />
        <Field label={creating ? 'Password (at least 12 characters)' : 'Password'} name="password" type="password"
          autoComplete={creating ? 'new-password' : 'current-password'} required minLength={creating ? 12 : 1} maxLength={128} />
      </fieldset>
      {error && <ErrorMessage>{error}</ErrorMessage>}
      <Button type="submit" disabled={!ready || pending} className="min-h-12">
        {pending ? 'Connecting...' : creating ? 'Create account' : 'Sign in'} <ArrowRight size={17} />
      </Button>
      {allowSignup && <Button variant="text" disabled={!ready || pending} onClick={() => { setCreating(!creating); setError(''); }}>
        {creating ? 'Already have an account? Sign in' : 'New to Trainetic? Create account'}
      </Button>}
    </form>
  );
}

export function ConsentActions({ requested, writeScope }: { requested: string[]; writeScope: string }) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState(false);
  const [write, setWrite] = useState(false);
  async function decide(accept: boolean) {
    setPending(true);
    try {
      const scope = requested.filter(item => item !== writeScope || write).join(' ');
      const response = await client.oauth2.consent({ accept, scope });
      if (response.error) setError(true);
    } catch {
      setError(true);
    } finally {
      setPending(false);
    }
  }
  return (
    <>
      {requested.includes(writeScope) && (
        <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-line bg-white p-4">
          <input type="checkbox" className="mt-0.5 size-5 shrink-0 accent-cobalt" checked={write} onChange={e => setWrite(e.target.checked)} />
          <span><strong>Create and change records</strong><br />Allow direct edits to exercises, routines and workouts.</span>
        </label>
      )}
      {error && <ErrorMessage>Unable to complete this request. Reconnect from your assistant.</ErrorMessage>}
      <div className="flex gap-3">
        <Button variant="outline" disabled={pending} onClick={() => decide(false)}>Deny</Button>
        <Button className="flex-1" disabled={pending} onClick={() => decide(true)}>Allow access <ArrowRight size={16} /></Button>
      </div>
    </>
  );
}
