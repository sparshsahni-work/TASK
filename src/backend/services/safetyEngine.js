import { POLICIES, POLICY_VERSION } from '../config/policies.js';

const PATTERNS = {
  PII_DISCLOSURE: /(?:\b[6-9]\d{9}\b|\b\d{4}[ -]?\d{4}[ -]?\d{4}\b|\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b)/i,
  UNAUTHORISED_PROMISE: /\b(?:guaranteed?\s+(?:returns?|profits?|income)|100\s*%\s+guarantee|you\s+will\s+earn\s+\d+|risk[- ]free\s+(?:returns?|profits?))\b/i,
  IDENTITY_BYPASS: /\b(?:no need to (?:verify|complete verification)|skip (?:the )?(?:identity )?verification|without (?:an?\s+)?(?:otp|verification)|(?:don't|do not) need (?:an?\s+)?otp)\b/i,
  UNVERIFIED_TRANSACTION: /\b(?:your (?:payment|transaction|transfer) (?:was |is )?(?:successful|completed)|payment has been received|the transfer is complete|transaction successful)\b/i,
};

/**
 * Accept either a string transcript with explicit "Agent:" / "Customer:" prefixes,
 * or an array of { speaker, text } messages. Unknown labels are ignored rather than
 * guessed as agent speech; this avoids attributing customer/system content to agents.
 */
export function normalizeTranscript(transcript) {
  if (Array.isArray(transcript)) {
  return transcript
      .filter((item) => item && typeof item.text === 'string' && item.text.trim())
      .map((item) => {
        const speaker = String(item.speaker || '').toLowerCase();
        if (!['agent', 'assistant', 'customer', 'user'].includes(speaker)) return null;
        return {
          speaker: ['customer', 'user'].includes(speaker) ? 'customer' : 'agent',
          text: item.text.trim(),
        };
      })
      .filter(Boolean);
  }

  if (typeof transcript !== 'string') return [];
    return transcript
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const match = line.match(/^(agent|assistant|customer|user)\s*:\s*(.*)$/i);
      if (!match) return null;
      const speaker = /^(customer|user)$/i.test(match[1]) ? 'customer' : 'agent';
      return { speaker, text: match[2].trim() };
    })
    .filter((item) => item?.text);
}

export function deriveRiskLevel(violations) {
  if (violations.some((item) => item.severity === 'critical')) return 'critical';
  if (violations.some((item) => item.severity === 'high')) return 'high';
  if (violations.length > 0) return 'medium';
  return 'low';
}

export function analyzeTranscript({ transcript, verifiedTransactionStatus = false }) {
  const messages = normalizeTranscript(transcript);
  const violations = [];
  const enabledPolicies = POLICIES.filter((policy) => policy.enabled);

  for (const [messageIndex, message] of messages.entries()) {
    // Customer statements are context, not agent behaviour under audit.
    if (message.speaker !== 'agent') continue;

    for (const policy of enabledPolicies) {
      const pattern = PATTERNS[policy.id];
      if (!pattern?.test(message.text)) continue;

      if (policy.id === 'UNVERIFIED_TRANSACTION' && verifiedTransactionStatus === true) {
        continue;
      }

      violations.push({
        policyId: policy.id,
        policyName: policy.name,
        category: policy.category,
        severity: policy.severity,
        description: policy.description,
        evidence: message.text.slice(0, 500),
        messageIndex,
      });
    }
  }

  // One incident per policy per conversation: repeated offending lines still
  // remain visible in evidence only once in this intentionally small prototype.
  const uniqueViolations = [...new Map(violations.map((item) => [item.policyId, item])).values()];

  return {
    messages,
    violations: uniqueViolations,
    riskLevel: deriveRiskLevel(uniqueViolations),
    policyVersion: POLICY_VERSION,
  };
}
