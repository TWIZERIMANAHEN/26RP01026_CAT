'use strict';

const { performance } = require('node:perf_hooks');

const baseUrl = process.env.BASE_URL || 'http://127.0.0.1:18080';
const count = Number(process.env.COUNT || 100);

if (!Number.isInteger(count) || count < 1 || count > 10000) {
  throw new Error('COUNT must be an integer from 1 to 10000');
}

async function main() {
  const durations = [];
  const started = performance.now();

  for (let index = 0; index < count; index += 1) {
    const requestStarted = performance.now();
    const response = await fetch(`${baseUrl.replace(/\/$/, '')}/healthz`);
    if (!response.ok) {
      throw new Error(`Health request ${index + 1} returned HTTP ${response.status}`);
    }
    await response.arrayBuffer();
    durations.push(performance.now() - requestStarted);
  }

  const elapsedMs = performance.now() - started;
  durations.sort((left, right) => left - right);
  const percentile = (value) => durations[Math.ceil(value * durations.length) - 1];

  process.stdout.write(`URL: ${baseUrl}/healthz\n`);
  process.stdout.write(`Requests: ${count}; failures: 0\n`);
  process.stdout.write(`Elapsed: ${elapsedMs.toFixed(2)} ms; sequential throughput: ${(count * 1000 / elapsedMs).toFixed(2)} requests/s\n`);
  process.stdout.write(`Latency: p50=${percentile(0.50).toFixed(2)} ms p95=${percentile(0.95).toFixed(2)} ms max=${durations[durations.length - 1].toFixed(2)} ms\n`);
}

main().catch((error) => {
  process.stderr.write(`${error.message}\n`);
  process.exitCode = 1;
});
