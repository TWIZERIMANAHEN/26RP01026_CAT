'use strict';

const http = require('node:http');

const MAX_BODY_BYTES = 8192;
const CATEGORIES = new Set(['academic', 'facilities', 'it', 'wellbeing']);

function jsonResponse(response, statusCode, payload) {
  const body = JSON.stringify(payload);
  response.writeHead(statusCode, {
    'content-type': 'application/json; charset=utf-8',
    'content-length': Buffer.byteLength(body),
    'cache-control': 'no-store',
    'x-content-type-options': 'nosniff'
  });
  response.end(body);
}

function readBody(request) {
  return new Promise((resolve, reject) => {
    let body = '';
    let size = 0;
    let tooLarge = false;

    request.on('data', (chunk) => {
      size += chunk.length;
      if (size > MAX_BODY_BYTES) {
        tooLarge = true;
      } else if (!tooLarge) {
        body += chunk;
      }
    });

    request.on('end', () => {
      if (tooLarge) {
        reject(Object.assign(new Error('Request body exceeds 8192 bytes'), { statusCode: 413 }));
        return;
      }
      resolve(body);
    });

    request.on('error', reject);
  });
}

function validateTicket(payload) {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    return 'Request body must be a JSON object';
  }
  if (typeof payload.title !== 'string' || payload.title.trim().length < 3 || payload.title.trim().length > 80) {
    return 'title must contain 3 to 80 characters';
  }
  if (!CATEGORIES.has(payload.category)) {
    return 'category must be academic, facilities, it, or wellbeing';
  }
  if (typeof payload.description !== 'string' || payload.description.trim().length < 5 || payload.description.trim().length > 500) {
    return 'description must contain 5 to 500 characters';
  }
  return null;
}

function createServer() {
  const tickets = [
    { id: 'CH-0001', title: 'Library access request', category: 'facilities', status: 'open' },
    { id: 'CH-0002', title: 'Course portal assistance', category: 'it', status: 'in_progress' }
  ];

  return http.createServer(async (request, response) => {
    try {
      const url = new URL(request.url, 'http://localhost');

      if (request.method === 'GET' && url.pathname === '/healthz') {
        jsonResponse(response, 200, { status: 'ok' });
        return;
      }

      if (request.method === 'GET' && url.pathname === '/readyz') {
        jsonResponse(response, 200, { status: 'ready' });
        return;
      }

      if (request.method === 'GET' && url.pathname === '/') {
        jsonResponse(response, 200, {
          service: 'CampusHelp Student Support API',
          endpoints: ['/healthz', '/readyz', '/api/tickets']
        });
        return;
      }

      if (request.method === 'GET' && url.pathname === '/api/tickets') {
        jsonResponse(response, 200, { total: tickets.length, items: tickets });
        return;
      }

      if (request.method === 'POST' && url.pathname === '/api/tickets') {
        const contentType = request.headers['content-type'] || '';
        if (!contentType.toLowerCase().startsWith('application/json')) {
          jsonResponse(response, 415, { error: 'Content-Type must be application/json' });
          return;
        }

        const body = await readBody(request);
        let payload;
        try {
          payload = JSON.parse(body);
        } catch {
          jsonResponse(response, 400, { error: 'Request body is not valid JSON' });
          return;
        }

        const validationError = validateTicket(payload);
        if (validationError) {
          jsonResponse(response, 400, { error: validationError });
          return;
        }

        const ticket = {
          id: `CH-${String(tickets.length + 1).padStart(4, '0')}`,
          title: payload.title.trim(),
          category: payload.category,
          status: 'open'
        };
        tickets.push(ticket);
        jsonResponse(response, 201, ticket);
        return;
      }

      jsonResponse(response, 404, { error: 'Not found' });
    } catch (error) {
      if (error.statusCode === 413) {
        jsonResponse(response, 413, { error: error.message });
        return;
      }
      process.stderr.write(`Request failed: ${error.message}\n`);
      jsonResponse(response, 500, { error: 'Internal server error' });
    }
  });
}

if (require.main === module) {
  const port = Number(process.env.PORT || 8080);
  const host = process.env.HOST || '0.0.0.0';
  const server = createServer();
  server.listen(port, host, () => {
    process.stdout.write(`CampusHelp API listening on http://${host}:${port}\n`);
  });
}

module.exports = { createServer };
