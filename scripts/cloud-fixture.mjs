import { PGlite } from '@electric-sql/pglite';
import { PGLiteSocketServer } from '@electric-sql/pglite-socket';
import { randomBytes } from 'node:crypto';
import { spawn } from 'node:child_process';
import { once } from 'node:events';

export async function cloudFixture() {
  const db = await PGlite.create();
  await db.exec('CREATE ROLE trainetic_app LOGIN; CREATE SCHEMA trainetic AUTHORIZATION trainetic_app; SET ROLE trainetic_app;');
  const server = new PGLiteSocketServer({ db, host: '127.0.0.1', port: 31863 });
  await server.start();
  const origin = 'http://127.0.0.1:31862';
  const env = {
    ...process.env, TRAINETIC_MODE: 'cloud', TRAINETIC_ALLOW_SIGNUP: 'true', TRAINETIC_ORIGIN: origin,
    TRAINETIC_DATABASE_URL: 'postgres://trainetic_app@127.0.0.1:31863/postgres',
    BETTER_AUTH_SECRET: randomBytes(32).toString('hex'),
  };
  let web;
  async function close() {
    if (web && web.exitCode === null) {
      const exit = once(web, 'exit');
      web.kill();
      await exit;
    }
    await server.stop();
    await db.close();
  }
  try {
    for (let i = 0; i < 2; i++) {
      const proc = spawn(process.execPath, ['--import', 'tsx', 'scripts/migrate.ts'], { env, stdio: 'inherit' });
      const [code] = await once(proc, 'exit');
      if (code !== 0) throw new Error('Migration failed');
    }
    return {
      db, close, origin,
      async start() {
        web = spawn(process.execPath, ['node_modules/next/dist/bin/next', 'start', '-H', '127.0.0.1', '-p', '31862'], {
          env, stdio: 'inherit',
        });
        for (let i = 0; i < 100 && web.exitCode === null; i++) {
          try { if ((await fetch(origin + '/api/auth/ok')).ok) return; } catch {}
          await new Promise(resolve => setTimeout(resolve, 200));
        }
        throw new Error('Could not start the test cloud app');
      },
    };
  } catch (err) {
    await close();
    throw err;
  }
}
