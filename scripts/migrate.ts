import { readFile } from 'node:fs/promises';
import { getMigrations } from 'better-auth/db/migration';
import { authOptions } from '../server/auth.ts';
import { cloudMode } from '../server/config.ts';
import { database } from '../server/database.ts';

if (!cloudMode()) throw new Error('Set TRAINETIC_MODE=cloud before running the PostgreSQL migration.');
const db = database();
try {
  const { rows: [role] } = await db.query('SELECT rolsuper, rolbypassrls FROM pg_roles WHERE rolname = current_user');
  if (role.rolsuper || role.rolbypassrls) throw new Error('Use a dedicated database role without superuser or BYPASSRLS.');
  const { rows } = await db.query("SELECT current_schema() AS name");
  if (rows[0].name !== 'trainetic') await db.query('CREATE SCHEMA trainetic');
  await db.query('REVOKE ALL ON SCHEMA trainetic FROM PUBLIC');
  const { rows: [schema] } = await db.query('SELECT current_schema() AS name');
  if (schema.name !== 'trainetic') throw new Error('Cannot use the private trainetic schema.');
  const migration = await getMigrations(authOptions(), { throwOnUnsafe: true });
  await migration.runMigrations();
  await db.query(await readFile(new URL('../server/records.sql', import.meta.url), 'utf8'));
  console.log('Trainetic authentication and account storage are ready.');
} finally {
  await db.end();
}
