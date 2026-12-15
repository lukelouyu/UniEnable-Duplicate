import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { priorityScore, validateActivity } from '../src/activities.js';
import { createServer } from '../src/server.js';

// ---------- Priority and checks ----------
test('priority = urgency² × (importance + commitment)', () => {
  assert.equal(priorityScore({ urgency: 5, importance: 4, commitment: 3 }), 175);
});

test('priority is null when a rating is missing or out of range', () => {
  assert.equal(priorityScore({ urgency: 5, importance: null, commitment: 3 }), null);
  assert.equal(priorityScore({ urgency: 6, importance: 4, commitment: 3 }), null);
});

test('a task needs a name, a real date and an end after its start', () => {
  const ok = { name: 'Read', date: '2026-12-15', startTime: '09:00', endTime: '10:00', demand: 'LOW' };
  assert.equal(validateActivity(ok), null);
  assert.match(validateActivity({ ...ok, name: ' ' }), /Name/);
  assert.match(validateActivity({ ...ok, date: '2026-02-30' }), /Date/);
  assert.match(validateActivity({ ...ok, endTime: '08:00' }), /End time/);
});

// ---------- The HTTP API, on a throwaway database ----------
async function withServer(run) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'unienabler-'));
  process.env.DB_PATH = path.join(dir, 'db.json');
  const server = createServer().listen(0, '127.0.0.1');
  await new Promise((r) => server.once('listening', r));
  const base = `http://127.0.0.1:${server.address().port}`;
  try { await run(base); } finally {
    server.close();
    fs.rmSync(dir, { recursive: true, force: true });
    delete process.env.DB_PATH;
  }
}

test('phrases: GET /api/phrases gives the 9 phrase cards', () => withServer(async (base) => {
  const body = await (await fetch(base + '/api/phrases')).json();
  assert.equal(body.items.length, 9);
  assert.equal(body.items[0].label, 'I need help');
}));

test('tasks: add, mark done, delete', () => withServer(async (base) => {
  const json = { 'Content-Type': 'application/json' };
  const created = await fetch(base + '/api/activities', { method: 'POST', headers: json,
    body: JSON.stringify({ name: 'Read chapter 3', date: '2026-12-15', startTime: '09:00', endTime: '10:00', demand: 'LOW', importance: null, urgency: null, commitment: null }) });
  assert.equal(created.status, 201);
  const { item } = await created.json();
  assert.equal(item.completed, false);

  const done = await fetch(`${base}/api/activities/${item.id}`, { method: 'PATCH', headers: json, body: JSON.stringify({ completed: true }) });
  assert.equal((await done.json()).item.completed, true);

  const list = await (await fetch(base + '/api/activities')).json();
  assert.ok(list.items.some((a) => a.id === item.id));

  assert.equal((await fetch(`${base}/api/activities/${item.id}`, { method: 'DELETE' })).status, 200);
  assert.equal((await fetch(`${base}/api/activities/${item.id}`, { method: 'DELETE' })).status, 404);
}));

test('tasks: a bad task is refused with a reason', () => withServer(async (base) => {
  const res = await fetch(base + '/api/activities', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: '' }) });
  assert.equal(res.status, 400);
  assert.match((await res.json()).error, /Name/);
}));
