'use strict';

const assert = require('node:assert/strict');
const { once } = require('node:events');
const test = require('node:test');
const { createServer } = require('./server');

async function withServer(run) {
  const server = createServer();
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const address = server.address();
  try {
    await run(`http://127.0.0.1:${address.port}`);
  } finally {
    server.close();
    await once(server, 'close');
  }
}

test('health and readiness endpoints report success', async () => {
  await withServer(async (baseUrl) => {
    for (const path of ['/healthz', '/readyz']) {
      const response = await fetch(`${baseUrl}${path}`);
      assert.equal(response.status, 200);
      assert.deepEqual(await response.json(), { status: path === '/healthz' ? 'ok' : 'ready' });
    }
  });
});

test('ticket collection returns seeded records', async () => {
  await withServer(async (baseUrl) => {
    const response = await fetch(`${baseUrl}/api/tickets`);
    const payload = await response.json();
    assert.equal(response.status, 200);
    assert.equal(payload.total, 2);
    assert.equal(payload.items[0].id, 'CH-0001');
  });
});

test('a valid support request is accepted', async () => {
  await withServer(async (baseUrl) => {
    const response = await fetch(`${baseUrl}/api/tickets`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        title: 'Reset portal access',
        category: 'it',
        description: 'Please help me regain portal access.'
      })
    });
    const payload = await response.json();
    assert.equal(response.status, 201);
    assert.equal(payload.id, 'CH-0003');
    assert.equal(payload.status, 'open');
  });
});

test('invalid input, oversized bodies, and unknown routes are rejected', async () => {
  await withServer(async (baseUrl) => {
    const invalid = await fetch(`${baseUrl}/api/tickets`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ title: 'x', category: 'other', description: 'x' })
    });
    assert.equal(invalid.status, 400);

    const malformed = await fetch(`${baseUrl}/api/tickets`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: '{'
    });
    assert.equal(malformed.status, 400);

    const oversized = await fetch(`${baseUrl}/api/tickets`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        title: 'Oversized request',
        category: 'it',
        description: 'x'.repeat(9000)
      })
    });
    assert.equal(oversized.status, 413);

    const missing = await fetch(`${baseUrl}/does-not-exist`);
    assert.equal(missing.status, 404);
  });
});
