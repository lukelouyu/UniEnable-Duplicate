import http from 'node:http';
import { randomUUID } from 'node:crypto';
import { changeDb, loadDb } from './db.js';
import { priorityScore, sortActivities, validateActivity } from './activities.js';

function send(res, status, body) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET,POST,PATCH,DELETE,OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type'
  });
  res.end(JSON.stringify(body));
}

const fail = (status, message) => Object.assign(new Error(message), { status });

async function readJson(req) {
  let text = '';
  for await (const chunk of req) {
    text += chunk;
    if (text.length > 32768) throw fail(413, 'Payload too large');
  }
  let value;
  try { value = JSON.parse(text || '{}'); } catch { throw fail(400, 'Invalid JSON'); }
  if (value === null || typeof value !== 'object' || Array.isArray(value)) throw fail(400, 'Expected a JSON object');
  return value;
}

const withPriority = (a) => ({ ...a, priorityScore: priorityScore(a) });

export function createServer() {
  return http.createServer(async (req, res) => {
    const url = new URL(req.url || '/', 'http://localhost');
    const { pathname } = url;
    const method = req.method;
    if (method === 'OPTIONS') return send(res, 204, {});

    try {
      if (method === 'GET' && pathname === '/api/health') return send(res, 200, { ok: true });

      // ----- Tasks -----
      if (method === 'GET' && pathname === '/api/activities') {
        const order = url.searchParams.get('order') || 'chronological';
        return send(res, 200, { items: sortActivities(loadDb().activities, order).map(withPriority) });
      }
      if (method === 'POST' && pathname === '/api/activities') {
        const input = await readJson(req);
        const error = validateActivity(input);
        if (error) return send(res, 400, { error });
        const item = {
          id: randomUUID(), name: input.name.trim(), date: input.date, startTime: input.startTime, endTime: input.endTime,
          demand: input.demand, importance: input.importance ?? null, urgency: input.urgency ?? null, commitment: input.commitment ?? null,
          durationMin: input.durationMin, energy: input.energy, sensory: input.sensory, completed: false
        };
        changeDb((db) => db.activities.push(item));
        return send(res, 201, { item: withPriority(item) });
      }
      const one = /^\/api\/activities\/([^/]+)$/.exec(pathname);
      if (one && method === 'PATCH') {
        const input = await readJson(req);
        if (typeof input.completed !== 'boolean') return send(res, 400, { error: 'completed must be true or false' });
        const item = changeDb((db) => {
          const found = db.activities.find((a) => a.id === one[1]);
          if (found) found.completed = input.completed;
          return found;
        });
        return item ? send(res, 200, { item: withPriority(item) }) : send(res, 404, { error: 'Task not found' });
      }
      if (one && method === 'DELETE') {
        const deleted = changeDb((db) => {
          const before = db.activities.length;
          db.activities = db.activities.filter((a) => a.id !== one[1]);
          return db.activities.length < before;
        });
        return deleted ? send(res, 200, { deleted: true }) : send(res, 404, { error: 'Task not found' });
      }

      // ----- Talk -----
      if (method === 'GET' && pathname === '/api/phrases') return send(res, 200, { items: loadDb().phrases });

      return send(res, 404, { error: 'Endpoint not found', path: pathname });
    } catch (error) {
      return send(res, error.status || 500, { error: error.status ? error.message : 'Unexpected server error' });
    }
  });
}
