import { useState, type SubmitEvent } from 'react';
import { ArrowRight } from 'lucide-react';
import type { Exercise } from '../../../types';
import { Dialog, DialogFooter } from '../dialog';
import { Button, controlStyles, ErrorMessage, Field } from '../ui';

type CustomExerciseProps = {
  onSave: (exercise: Omit<Exercise, 'id'>) => Promise<void>;
  onClose: () => void;
};

export function CustomExercise({ onSave, onClose }: CustomExerciseProps) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  async function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setError('');
    setSaving(true);
    try {
      await onSave({
        name: String(form.get('name')),
        muscle: String(form.get('muscle')),
        equipment: String(form.get('equipment')),
        category: String(form.get('category')),
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save');
      setSaving(false);
    }
  }

  return (
    <Dialog compact title="Custom exercise" description="Add a movement to your library." closeLabel="Close" onClose={onClose}>
      <form onSubmit={submit}>
        <div className="grid gap-4 px-5 pb-6 min-[430px]:grid-cols-2 tablet:px-6">
          <Field wide label="Name" name="name" required maxLength={120} />
          <Field label="Muscle group" name="muscle" />
          <Field label="Equipment" name="equipment" />
          <label className="grid gap-1.5 text-xs font-semibold text-muted">
            Activity type
            <select name="category" className={controlStyles}>
              <option>Strength</option>
              <option>Cardio</option>
              <option>Mobility</option>
              <option>Other</option>
            </select>
          </label>
        </div>
        {error && <ErrorMessage>{error}</ErrorMessage>}
        <DialogFooter>
          <Button className="ml-auto" type="submit" disabled={saving}>
            {saving ? 'Saving...' : 'Save exercise'} <ArrowRight size={17} />
          </Button>
        </DialogFooter>
      </form>
    </Dialog>
  );
}
