import { useEffect, useState } from 'react';
import { Unplug } from 'lucide-react';
import { Dialog } from '../dialog';
import { Button, ErrorMessage } from '../ui';
import { useAccount } from '../../lib/account';

type Grant = { id: string; userId: string; clientId: string; scopes: string[] };

export function Connections({ onClose }: { onClose: () => void }) {
  const account = useAccount();
  const [items, setItems] = useState<Grant[]>();
  const [error, setError] = useState('');
  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      const res = await fetch('/api/auth/oauth2/get-consents', { signal: controller.signal, cache: 'no-store' });
      if (!res.ok) throw new Error();
      const grants: Grant[] = await res.json();
      setItems(grants.filter(grant => grant.userId === account?.id));
    }
    load().catch(() => { if (!controller.signal.aborted) setError('Could not load connections.'); });
    return () => controller.abort();
  }, [account]);

  async function disconnect(item: Grant) {
    if (!window.confirm('Disconnect this assistant from your training data?')) return;
    try {
      const response = await fetch('/api/auth/oauth2/delete-consent', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: item.id }),
      });
      if (!response.ok) throw new Error();
      setItems(items => items?.filter(grant => grant.id !== item.id));
      setError('');
    } catch {
      setError('Could not disconnect this assistant. Try again.');
    }
  }

  return (
    <Dialog compact title="Connected assistants" closeLabel="Close connections" onClose={onClose}
      description="Use the client ID from the approval screen to identify a connection.">
      <div className="space-y-4 px-5 pb-6 tablet:px-6">
        {error && <ErrorMessage>{error}</ErrorMessage>}
        {!items && !error && <p role="status">Loading connections...</p>}
        {items?.length === 0 && <p className="text-muted">No assistants connected.</p>}
        {items?.map(item => (
          <section key={item.id} className="border-t border-line pt-4">
            <h3 className="font-bold">{item.scopes.includes('training:write') ? 'Read and write' : 'Read only'}</h3>
            <p className="my-2 font-mono text-xs wrap-anywhere">{item.clientId}</p>
            <Button variant="small" onClick={() => disconnect(item)}><Unplug size={15} /> Disconnect</Button>
          </section>
        ))}
      </div>
    </Dialog>
  );
}
