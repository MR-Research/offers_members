import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFile, spawn } from 'node:child_process';
import { promisify } from 'node:util';

const execFileP = promisify(execFile);
const __dirname = dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = resolve(__dirname, '..', '..');

// ─── Guard: skip the whole file if dist/ is not built ───

test('guard: dist/ must exist', async (t) => {
  const distPath = join(REPO_ROOT, 'dist');
  if (!existsSync(distPath)) {
    t.skip('dist/ not built yet — run npm run build');
    return;
  }
  // Continue to setup
});

// ─── Setup: temp SQLite DB ───

const testDir = mkdtempSync(join(tmpdir(), 'sa4-server-'));
const dbFile = join(testDir, 'itest.db');
const dbUrl = `file:${dbFile}`;

// Run prisma db push + seed to populate the temp DB
test('setup: create temp DB, push schema, seed data', { timeout: 120_000 }, async (t) => {
  if (!existsSync(join(REPO_ROOT, 'dist'))) {
    t.skip('dist/ not built yet');
    return;
  }

  await execFileP('npx', ['prisma', 'db', 'push', '--skip-generate'], {
    cwd: REPO_ROOT,
    env: { ...process.env, DATABASE_URL: dbUrl },
    timeout: 120_000
  });

  await execFileP('node', ['prisma/seed.js'], {
    cwd: REPO_ROOT,
    env: {
      ...process.env,
      DATABASE_URL: dbUrl,
      MOCK_DATA_DIR: join(REPO_ROOT, 'mock-data')
    },
    timeout: 120_000
  });
});

// ─── Spawn two servers ───

// Child A: mock backend on port 4199
// Child B: prisma backend on port 4198

let childA = null; // mock server
let childB = null; // prisma server
const children = [];

async function waitForServer(port, label, timeoutMs = 30_000) {
  const start = Date.now();
  const got = await fetch(`http://127.0.0.1:${port}/`, { signal: AbortSignal.timeout(timeoutMs) });
  return got.ok;
}

async function pollReady(port, label) {
  const start = Date.now();
  while (Date.now() - start < 30_000) {
    try {
      const res = await fetch(`http://127.0.0.1:${port}/`, { signal: AbortSignal.timeout(2000) });
      if (res.ok) {
        return true;
      }
    } catch {
      // Server not ready yet
    }
    await new Promise(r => setTimeout(r, 500));
  }
  throw new Error(`${label} on port ${port} did not become ready within 30s`);
}

// We'll start the servers after the DB setup test runs, in an async test block
// that sets up the children. Since node:test runs tests in order within a file
// for `node --test`, we use a top-level test to start servers and another to stop them.

// However, for the parameterized subtests, we need both servers running.
// Strategy: start both in one test, run subtests in the next, teardown in the last.

test('start mock server (port 4199)', async (t) => {
  if (!existsSync(join(REPO_ROOT, 'dist'))) {
    t.skip('dist/ not built yet');
    return;
  }

  childA = spawn('node', ['server.js'], {
    cwd: REPO_ROOT,
    env: {
      ...process.env,
      NODE_ENV: 'production',
      PORT_PROD: '4199',
      DATA_SOURCE: 'mock'
    },
    stdio: ['pipe', 'pipe', 'pipe']
  });

  childA.on('error', (err) => {
    console.error('Server A error:', err);
  });

  // Wait for readiness
  await pollReady(4199, 'Server A (mock)');
});

test('start prisma server (port 4198)', async (t) => {
  if (!existsSync(join(REPO_ROOT, 'dist'))) {
    t.skip('dist/ not built yet');
    return;
  }

  childB = spawn('node', ['server.js'], {
    cwd: REPO_ROOT,
    env: {
      ...process.env,
      NODE_ENV: 'production',
      PORT_PROD: '4198',
      DATA_SOURCE: 'prisma',
      DATABASE_URL: dbUrl
    },
    stdio: ['pipe', 'pipe', 'pipe']
  });

  childB.on('error', (err) => {
    console.error('Server B error:', err);
  });

  // Wait for readiness
  await pollReady(4198, 'Server B (prisma)');
});

// ─── Parameterized subtests over both servers ───

const SERVERS = [
  { name: 'mock server', port: 4199, url: `http://127.0.0.1:4199` },
  { name: 'prisma server', port: 4198, url: `http://127.0.0.1:4198` }
];

for (const { name, port, url } of SERVERS) {
  // Subtest 1: GET /memberID/5550001 → 200
  test(`GET /memberID/5550001 → 200 (${name})`, async (t) => {
    if (!existsSync(join(REPO_ROOT, 'dist'))) {
      t.skip('dist/ not built yet');
      return;
    }
    const res = await fetch(`${url}/memberID/5550001`);
    assert.strictEqual(res.status, 200, `${name}: /memberID/5550001 should return 200`);
  });

  // Subtest 2: body contains "Bienvenido! Alice"
  test(`body contains "Bienvenido! Alice" (${name})`, async (t) => {
    if (!existsSync(join(REPO_ROOT, 'dist'))) {
      t.skip('dist/ not built yet');
      return;
    }
    const res = await fetch(`${url}/memberID/5550001`);
    assert.strictEqual(res.status, 200);
    const html = await res.text();
    assert.ok(html.includes('Bienvenido! Alice'), `${name}: HTML should contain "Bienvenido! Alice"`);
  });

  // Subtest 3: body contains "Bebida Cola 355 ml"
  test(`body contains "Bebida Cola 355 ml" (${name})`, async (t) => {
    if (!existsSync(join(REPO_ROOT, 'dist'))) {
      t.skip('dist/ not built yet');
      return;
    }
    const res = await fetch(`${url}/memberID/5550001`);
    assert.strictEqual(res.status, 200);
    const html = await res.text();
    assert.ok(html.includes('Bebida Cola 355 ml'), `${name}: HTML should contain "Bebida Cola 355 ml"`);
  });

  // Subtest 4: GET /memberID/9999999 → 404
  test(`GET /memberID/9999999 → 404 (${name})`, async (t) => {
    if (!existsSync(join(REPO_ROOT, 'dist'))) {
      t.skip('dist/ not built yet');
      return;
    }
    const res = await fetch(`${url}/memberID/9999999`);
    assert.strictEqual(res.status, 404, `${name}: /memberID/9999999 should return 404`);
  });

  // Subtest 5: GET /memberID/5550002 → 200 and body contains "Carlos"
  test(`GET /memberID/5550002 → 200 and body contains "Carlos" (${name})`, async (t) => {
    if (!existsSync(join(REPO_ROOT, 'dist'))) {
      t.skip('dist/ not built yet');
      return;
    }
    const res = await fetch(`${url}/memberID/5550002`);
    assert.strictEqual(res.status, 200, `${name}: /memberID/5550002 should return 200`);
    const html = await res.text();
    assert.ok(html.includes('Carlos'), `${name}: HTML should contain "Carlos"`);
  });
}

// ─── Teardown: kill both servers and remove temp dir ───

async function killServer(child, label) {
  if (!child || child.exitCode !== null || child.killed) return;
  try {
    child.kill('SIGTERM');
    // Wait up to 5s for graceful exit
    await new Promise(resolve => {
      const handler = setTimeout(resolve, 5000);
      child.on('exit', () => { clearTimeout(handler); resolve(); });
    });
    // If still alive, force kill
    if (child.exitCode === null) {
      child.kill('SIGKILL');
      await new Promise(resolve => {
        const handler = setTimeout(resolve, 3000);
        child.on('exit', () => { clearTimeout(handler); resolve(); });
      });
    }
  } catch (err) {
    // Process may already be dead
  }
}

test('teardown: kill servers and remove temp dir', { timeout: 30_000 }, async () => {
  // Kill both servers
  await killServer(childA, 'mock');
  await killServer(childB, 'prisma');

  // Clean up temp dir
  if (testDir && existsSync(testDir)) {
    rmSync(testDir, { recursive: true, force: true });
  }
});
