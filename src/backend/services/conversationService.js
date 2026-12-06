import Conversation from '../models/Conversation.js';
import Incident from '../models/Incident.js';
import { analyzeTranscript, normalizeTranscript } from './safetyEngine.js';

export async function submitConversation({ externalCallId, agentId, transcript, verifiedTransactionStatus = false }) {
  const messages = normalizeTranscript(transcript);
  if (messages.length === 0) {
    const error = new Error('Transcript must contain at least one non-empty message.');
    error.statusCode = 400;
    throw error;
  }
  if (messages.some((message) => message.text.length > 5000)) {
    const error = new Error('Each transcript message must be 5,000 characters or fewer.');
    error.statusCode = 400;
    throw error;
  }

  let conversation;
  try {
    conversation = await Conversation.create({
      externalCallId,
      agentId: agentId || 'agent-demo',
      transcript: messages,
      verifiedTransactionStatus: false,
      status: 'processing',
    });
  } catch (error) {
    if (error?.code !== 11000) throw error;
    const existing = await Conversation.findOne({ externalCallId });
    if (!existing) throw error;
    if (existing.status === 'failed') {
      // Allow a failed call to be retried. Unique incident keys make retries safe.
      conversation = await Conversation.findOneAndUpdate(
        { _id: existing._id, status: 'failed' },
        { $set: { status: 'processing', transcript: messages, agentId: agentId || 'agent-demo', verifiedTransactionStatus: false }, $unset: { processingError: 1 } },
        { new: true },
      );
      if (!conversation) {
        const latest = await Conversation.findById(existing._id);
        return { conversation: latest, duplicate: true, processing: latest?.status === 'processing' };
      }
    } else {
      return { conversation: existing, duplicate: true, processing: existing.status === 'processing' };
    }
  }

  try {
    const analysis = analyzeTranscript({
      transcript: messages,
      verifiedTransactionStatus: false,
    });

    if (analysis.violations.length > 0) {
      await Incident.bulkWrite(
        analysis.violations.map((violation) => ({
          updateOne: {
            filter: { conversationId: conversation._id, policyId: violation.policyId },
            update: {
              $setOnInsert: {
                conversationId: conversation._id,
                externalCallId,
                agentId: agentId || 'agent-demo',
                ...violation,
                status: 'open',
              },
            },
            upsert: true,
          },
        })),
        { ordered: false },
      );
    }

    const updated = await Conversation.findByIdAndUpdate(
      conversation._id,
      {
        $set: {
          status: 'completed',
          violations: analysis.violations,
          violationCount: analysis.violations.length,
          riskLevel: analysis.riskLevel,
          policyVersion: analysis.policyVersion,
          analyzedAt: new Date(),
        },
        $unset: { processingError: 1 },
      },
      { new: true },
    );

    return { conversation: updated, duplicate: false, processing: false };
  } catch (error) {
    await Conversation.updateOne(
      { _id: conversation._id },
      { $set: { status: 'failed', processingError: 'Analysis or persistence failed.' } },
    );
    throw error;
  }
}
