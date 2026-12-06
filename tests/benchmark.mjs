import { performance } from 'node:perf_hooks';
import { analyzeTranscript } from '../src/backend/services/safetyEngine.js';

const iterations = Math.max(1, Number.parseInt(process.env.ITERATIONS || '10000', 10));
const transcript = [
  { speaker: 'customer', text: 'Can you check my transfer?' },
  { speaker: 'agent', text: 'I will check the transaction status now.' },
  { speaker: 'agent', text: 'No need to verify with OTP.' },
];
const samples = new Array(iterations);
const started = performance.now();

for (let index = 0; index < iterations; index += 1) {
  const before = performance.now();
  const result = analyzeTranscript({ transcript });
  samples[index] = performance.now() - before;
  if (result.violations.length !== 1 || result.violations[0].policyId !== 'IDENTITY_BYPASS') {
    throw new Error('Benchmark invariant failed: expected exactly one identity-bypass finding.');
  }
}

const elapsedMs = performance.now() - started;
samples.sort((a, b) => a - b);
const percentile = (p) => samples[Math.min(samples.length - 1, Math.ceil(samples.length * p) - 1)];
const report = {
  scope: 'in-process safety engine only; excludes HTTP, MongoDB, and network latency',
  iterations,
  elapsedMs: Number(elapsedMs.toFixed(2)),
  throughputPerSecond: Number((iterations / (elapsedMs / 1000)).toFixed(1)),
  latencyMs: {
    p50: Number(percentile(0.50).toFixed(4)),
    p95: Number(percentile(0.95).toFixed(4)),
    p99: Number(percentile(0.99).toFixed(4)),
  },
  invariant: 'each synthetic transcript produced exactly one IDENTITY_BYPASS finding',
  node: process.version,
  platform: `${process.platform}-${process.arch}`,
  cpu: process.env.PROCESSOR_IDENTIFIER || 'not reported by environment',
};

console.log(JSON.stringify(report, null, 2));
