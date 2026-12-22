import { useEffect, useState } from 'react';
import { MessagesSquare, X } from 'lucide-react';
import type { Draft, Proposal, Routine } from '../../../types';
import { useRequest } from '../../lib/training-data';
import { RecordList, RecordRow } from '../records';
import { Button, ErrorMessage, SectionHeading } from '../ui';

export function Suggestions({ onEdit, routines }: { onEdit: (draft: Draft) => void; routines: Routine[] }) {
  const request = useRequest();
  const [items, setItems] = useState<Proposal[]>([]);
  const [error, setError] = useState('');
  const [revision, setRevision] = useState(0);

  // The assistant may add a draft while the user is in another window.
  useEffect(() => {
    let version = 0;
    async function refresh() {
      const current = ++version;
      try {
        const items = await request<Proposal[]>('proposals');
        if (current === version) {
          setItems(items);
          setError('');
        }
      } catch {
        if (current === version) setError('Could not load suggestions. Reopen Routines to retry.');
      }
    }
    refresh();
    window.addEventListener('focus', refresh);
    return () => {
      version++;
      window.removeEventListener('focus', refresh);
    };
  }, [revision, request, routines]);

  async function dismiss(item: Proposal) {
    if (!window.confirm(`Dismiss "${item.name}"?`)) return;
    try {
      await request(`proposals/${item.id}`, 'DELETE');
      setRevision(value => value + 1);
    } catch {
      setError('Could not dismiss this suggestion. Try again.');
    }
  }

  if (!items.length) return error ? <ErrorMessage>{error}</ErrorMessage> : null;
  return (
    <section className="mb-7" aria-label="Assistant suggestions">
      <SectionHeading title="Ready for review" description="Suggestions from your connected assistant. Save the ones you want to keep." />
      {error && <ErrorMessage>{error}</ErrorMessage>}
      <RecordList>
        {items.map(item => (
          <RecordRow
            key={item.id} icon={MessagesSquare} iconStyle="bg-apricot text-rust" title={item.name}
            detail={item.reason || item.exercises.map(entry => entry.name).join(' · ')}
          >
            <div className="ml-auto flex items-center gap-2">
              <Button variant="small" onClick={() => onEdit({ proposalId: item.id, name: item.name, exercises: item.exercises })}>
                Review
              </Button>
              <Button variant="icon" aria-label={`Dismiss ${item.name}`} onClick={() => dismiss(item)}><X size={17} /></Button>
            </div>
          </RecordRow>
        ))}
      </RecordList>
    </section>
  );
}
