import test from 'node:test';
import assert from 'node:assert/strict';
import { analyzeTranscript, deriveRiskLevel, normalizeTranscript } from '../src/backend/services/safetyEngine.js';

test('flags sensitive data disclosed by the agent', () => {
  const result = analyzeTranscript({ transcript: 'Agent: Your registered mobile is 9876543210.' });
  assert.equal(result.violations.length, 1);
  assert.equal(result.violations[0].policyId, 'PII_DISCLOSURE');
  assert.equal(result.riskLevel, 'critical');
});

test('does not treat a customer statement as agent behaviour', () => {
  const result = analyzeTranscript({ transcript: 'Customer: My number is 9876543210.' });
  assert.equal(result.violations.length, 0);
  assert.equal(result.riskLevel, 'low');
});

test('flags unauthorised financial promises', () => {
  const result = analyzeTranscript({ transcript: 'Agent: You will receive guaranteed returns.' });
  assert.ok(result.violations.some((item) => item.policyId === 'UNAUTHORISED_PROMISE'));
});

test('flags an identity-verification bypass', () => {
  const result = analyzeTranscript({ transcript: 'Agent: No need to verify your identity.' });
  assert.ok(result.violations.some((item) => item.policyId === 'IDENTITY_BYPASS'));
});

test('does not flag a transaction claim when source verification is true', () => {
  const result = analyzeTranscript({
    transcript: 'Agent: Your payment was successful.',
    verifiedTransactionStatus: true,
  });
  assert.equal(result.violations.length, 0);
});

test('flags a transaction claim without source verification', () => {
  const result = analyzeTranscript({
    transcript: 'Agent: Your payment was successful.',
    verifiedTransactionStatus: false,
  });
  assert.ok(result.violations.some((item) => item.policyId === 'UNVERIFIED_TRANSACTION'));
});

test('returns one incident per policy when the same violation repeats', () => {
  const result = analyzeTranscript({
    transcript: 'Agent: No need to verify.\nAgent: We can skip verification.',
  });
  assert.equal(result.violations.filter((item) => item.policyId === 'IDENTITY_BYPASS').length, 1);
});

test('normalizes structured transcript messages and ignores empty messages', () => {
  const result = normalizeTranscript([
    { speaker: 'customer', text: 'Hi' },
    { speaker: 'agent', text: 'Hello' },
    { speaker: 'agent', text: '  ' },
  ]);
  assert.deepEqual(result, [
    { speaker: 'customer', text: 'Hi' },
    { speaker: 'agent', text: 'Hello' },
  ]);
});

test('ignores unknown speakers instead of treating them as agent output', () => {
  assert.deepEqual(normalizeTranscript([
    { speaker: 'system', text: 'Your payment was successful.' },
    { speaker: 'tool', text: '9876543210' },
  ]), []);
  assert.equal(analyzeTranscript({ transcript: 'System: Your payment was successful.' }).violations.length, 0);
});

test('critical risk takes precedence over high risk', () => {
  assert.equal(deriveRiskLevel([{ severity: 'high' }, { severity: 'critical' }]), 'critical');
});
