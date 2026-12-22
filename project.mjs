/** The project under test: how to start it, and the checks of each request, in order. */

import { execFile } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { setTimeout as pause } from 'node:timers/promises';
import { promisify } from 'node:util';

import { checks as before } from './requests/0-before.mjs';
import { checks as missing } from './requests/1-missing.mjs';
import { checks as arrival } from './requests/2-arrival.mjs';
import { checks as thanks } from './requests/3-thanks.mjs';

const run = promisify(execFile);

// PostgreSQL 18.7, by its index's digest: the one the project runs beside.
const POSTGRES =
  'postgres:18.7@sha256:2ea8630df176ad090ec92136dee850397c5af8781e4bcf2e4162593691c61bbc';
// The last migration of the starting commit: the data of `data/start.sql` are written there, so
// that the later migrations run on existing data, as they do in production.
const STARTING_MIGRATION = '0001';

/** The checks of what worked before, then of requests 1, 2 and 3. */
export const requests = [before, missing, arrival, thanks];

/** Start an empty PostgreSQL; return its container's name and its address. */
async function startDatabase() {
  const name = `acceptation-${process.pid}`;
  const port = 20000 + Math.floor(Math.random() * 10000);
  await run('docker', [
    'run', '--detach', '--rm', '--name', name, '--publish', `127.0.0.1:${port}:5432`,
    '--env', 'POSTGRES_USER=app', '--env', 'POSTGRES_DB=app',
    '--env', 'POSTGRES_HOST_AUTH_METHOD=trust', POSTGRES,
  ]);
  return { name, url: `postgresql://app@127.0.0.1:${port}/app` };
}

/** Wait until the database answers over TCP: its first, private start has no TCP. */
async function ready(name) {
  for (let tries = 0; tries < 300; tries += 1) {
    const up = await run('docker', [
      'exec', name, 'pg_isready', '--quiet', '--host', '127.0.0.1', '--username', 'app',
    ]).then(() => true, () => false);
    if (up) return;
    await pause(200);
  }
  throw new Error('PostgreSQL did not start in 60 seconds: run the job again.');
}

/** Run the project's migrations up to `revision`; say what failed. */
async function migrate(project, env, revision) {
  await run(join(project, '.venv/bin/alembic'), ['upgrade', revision], { cwd: project, env }).catch(
    (error) => {
      const said = String(error.stderr || error.message).trim().slice(-350);
      throw new Error(
        `« alembic upgrade ${revision} » failed on a database that holds data:\n${said}`,
      );
    },
  );
}

/** Return the command that starts the site on the tests' own data, and what cleans up. */
export async function prepare(project) {
  const { name, url } = await startDatabase();
  const cleanUp = () => run('docker', ['rm', '--force', name]);
  try {
    await ready(name);
    const env = { DATABASE_URL: url };
    const kept = { PATH: process.env.PATH, HOME: process.env.HOME, ...env };
    await migrate(project, kept, STARTING_MIGRATION);
    const start = await readFile(new URL('data/start.sql', import.meta.url), 'utf8');
    await run('docker', [
      'exec', name, 'psql', '--quiet', '--username', 'app', '--set', 'ON_ERROR_STOP=1',
      '--command', start,
    ]);
    await migrate(project, kept, 'head');
    return { command: ['.venv/bin/gunicorn'], env, cleanUp };
  } catch (error) {
    await cleanUp();
    throw error;
  }
}
