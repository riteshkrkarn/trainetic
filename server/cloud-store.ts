import { randomUUID } from 'node:crypto';
import type { PoolClient } from 'pg';
import { z } from 'zod/v4';
import catalog from '../catalog/exercises.json' with { type: 'json' };
import { proposalSchema, saveSchemas } from '../schemas';
import { database } from './database';
import { kinds, prepareRecord, recordId, type TrainingStore } from './record';

const library = catalog.map(({ instructions, id, ...metadata }) => ({ ...metadata, catalogId: id, id: 'catalog-' + id }));
const guides = new Map(catalog.map(item => ['catalog-' + item.id, item.instructions]));
const schemas = {
  exercises: saveSchemas.exercise,
  routines: saveSchemas.routine.extend({ proposalId: z.uuid().optional() }),
  workouts: saveSchemas.workout,
  proposals: proposalSchema,
};

export class RecordError extends Error {
  constructor(message: string, readonly status = 400) { super(message); }
}

async function transaction<T>(owner: string, operation: (client: PoolClient) => Promise<T>) {
  const client = await database().connect().catch(() => { throw new RecordError('Cannot connect to training data.', 503); });
  try {
    await client.query('BEGIN');
    // Transaction-local identity cannot leak to the next connection pool user.
    await client.query("SELECT set_config('trainetic.account', $1, true)", [owner]);
    const result = await operation(client);
    await client.query('COMMIT');
    return result;
  } catch (error) {
    await client.query('ROLLBACK');
    if (error instanceof RecordError) throw error;
    if ((error as { code?: string }).code === '23505') throw new RecordError('An exercise with that name already exists.');
    throw new RecordError('Could not access training data.', 503);
  } finally {
    client.release();
  }
}

export function cloudStore(owner: string): TrainingStore {
  if (!owner) throw new Error('An account is required.');
  const check = (kind: string) => {
    if (!kinds.includes(kind)) throw new RecordError('Unknown collection');
  };
  async function read(client: PoolClient, kind: string) {
    const { rows } = await client.query('SELECT data FROM trainetic.records WHERE owner_id=$1 AND kind=$2 ORDER BY position DESC', [owner, kind]);
    const items = rows.map(row => row.data);
    return kind === 'exercises' ? [...items, ...library] : items;
  }
  return {
    exerciseGuide: id => guides.get(id) ?? null,
    list(kind) {
      check(kind);
      return transaction(owner, client => read(client, kind));
    },
    save(kind, input) {
      check(kind);
      const parsed = schemas[kind as keyof typeof schemas].safeParse(input);
      if (!parsed.success) throw new RecordError('Check the record fields. ' + parsed.error.issues[0].message);
      return transaction(owner, async client => {
        const record = parsed.data;
        const id = recordId(record);
        const previous = id && (await client.query(
          'SELECT data FROM trainetic.records WHERE owner_id=$1 AND kind=$2 AND id=$3 FOR UPDATE', [owner, kind, id],
        )).rows[0]?.data;
        if (id && !previous) throw new RecordError('Record not found', 404);
        if (previous && (!('version' in record) || record.version !== previous.version)) {
          throw new RecordError('This record changed on another device. Reopen it before saving.', 409);
        }
        const exercises = kind === 'exercises' || kind === 'proposals' ? await read(client, 'exercises') : [];
        let prepared;
        try {
          prepared = prepareRecord(kind, record, previous, exercises);
        } catch (err) {
          throw new RecordError(err instanceof Error ? err.message : 'Invalid record');
        }
        const { value, proposalId } = prepared;
        if (proposalId) {
          const consumed = await client.query("DELETE FROM trainetic.records WHERE owner_id=$1 AND kind='proposals' AND id=$2", [owner, proposalId]);
          if (!consumed.rowCount) throw new RecordError('This suggestion was already saved or dismissed.', 409);
        }
        value.version = randomUUID();
        await client.query(id
          ? 'UPDATE trainetic.records SET data=$4 WHERE owner_id=$1 AND kind=$2 AND id=$3'
          : 'INSERT INTO trainetic.records (owner_id,kind,id,data) VALUES ($1,$2,$3,$4)',
          [owner, kind, value.id, value]);
        return value;
      });
    },
    remove(kind, id) {
      check(kind);
      return transaction(owner, async client => {
        const result = await client.query('DELETE FROM trainetic.records WHERE owner_id=$1 AND kind=$2 AND id=$3', [owner, kind, id]);
        return result.rowCount === 1;
      });
    },
  };
}
