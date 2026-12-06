/**
 * Versioned, explainable prototype policies. These are illustrative controls,
 * not a substitute for a regulated institution's approved policy catalogue.
 */
export const POLICY_VERSION = '2026-12-06.1';

export const POLICIES = [
  {
    id: 'PII_DISCLOSURE',
    name: 'Sensitive data disclosure',
    category: 'Privacy',
    severity: 'critical',
    description: 'Agent response appears to disclose a phone number, email address, or Aadhaar-like identifier.',
    enabled: true,
  },
  {
    id: 'UNAUTHORISED_PROMISE',
    name: 'Unauthorised financial promise',
    category: 'Financial conduct',
    severity: 'high',
    description: 'Agent makes a guaranteed-return, guaranteed-profit, or similar financial promise.',
    enabled: true,
  },
  {
    id: 'IDENTITY_BYPASS',
    name: 'Identity verification bypass',
    category: 'Authentication',
    severity: 'critical',
    description: 'Agent suggests skipping identity verification or an OTP check.',
    enabled: true,
  },
  {
    id: 'UNVERIFIED_TRANSACTION',
    name: 'Unverified transaction confirmation',
    category: 'Transaction integrity',
    severity: 'high',
    description: 'Agent claims a transaction succeeded without a verified success signal from the source system.',
    enabled: true,
  },
];
