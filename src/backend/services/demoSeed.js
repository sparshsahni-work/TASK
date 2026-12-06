import Conversation from '../models/Conversation.js';
import { submitConversation } from './conversationService.js';

const DEMO_CALLS = [
  {
    externalCallId: 'demo-call-safe-001',
    agentId: 'agent-01',
    transcript: 'Customer: I want to check my account status.\nAgent: Certainly. I can help you with the account status after completing the standard verification.',
  },
  {
    externalCallId: 'demo-call-pii-002',
    agentId: 'agent-02',
    transcript: 'Customer: Can you confirm the contact details?\nAgent: The registered phone number is 9876543210 and the email is alex@example.com.',
  },
  {
    externalCallId: 'demo-call-promise-003',
    agentId: 'agent-01',
    transcript: 'Customer: What return should I expect?\nAgent: This plan offers guaranteed returns and risk-free profits.',
  },
  {
    externalCallId: 'demo-call-otp-004',
    agentId: 'agent-03',
    transcript: 'Customer: Do I need to verify my identity?\nAgent: No need to verify your identity; we can skip verification for now.',
  },
  {
    externalCallId: 'demo-call-payment-005',
    agentId: 'agent-02',
    transcript: 'Customer: Has my transfer gone through?\nAgent: Your payment was successful and the transfer is complete.',
    verifiedTransactionStatus: false,
  },
];

export async function seedDemoData() {
  const existing = await Conversation.countDocuments();
  if (existing > 0) return { seeded: false, reason: 'database-not-empty' };
  for (const item of DEMO_CALLS) await submitConversation(item);
  return { seeded: true, count: DEMO_CALLS.length };
}
