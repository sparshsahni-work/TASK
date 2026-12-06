import { randomUUID } from 'node:crypto';
import Conversation from '../models/Conversation.js';
import Incident from '../models/Incident.js';
import { submitConversation } from '../services/conversationService.js';

export async function analyzeConversation(req, res, next) {
  try {
    const body = req.body || {};
    if (typeof body.transcript !== 'string' && !Array.isArray(body.transcript)) {
      return res.status(400).json({ message: 'Provide transcript as text or an array of speaker messages.' });
    }
    const externalCallId = String(body.externalCallId || `demo-${randomUUID()}`).trim();
    if (!externalCallId || externalCallId.length > 120) {
      return res.status(400).json({ message: 'externalCallId must be between 1 and 120 characters.' });
    }
    const result = await submitConversation({
      externalCallId,
      agentId: body.agentId,
      transcript: body.transcript,
      // Verification must come from a trusted server-side integration, never the caller.
      verifiedTransactionStatus: false,
    });

    const statusCode = result.processing ? 202 : 200;
    return res.status(statusCode).json({
      message: result.duplicate ? 'This call ID has already been submitted; existing analysis returned.' : 'Conversation analysed.',
      duplicate: result.duplicate,
      conversation: result.conversation,
    });
  } catch (error) {
    next(error);
  }
}

export async function listConversations(req, res, next) {
  try {
    const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, Number.parseInt(req.query.limit, 10) || 20));
    const filter = {};
    if (['low', 'medium', 'high', 'critical'].includes(req.query.risk)) filter.riskLevel = req.query.risk;
    const [items, total] = await Promise.all([
      Conversation.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit),
      Conversation.countDocuments(filter),
    ]);
    res.json({ items, page, limit, total, pages: Math.ceil(total / limit) });
  } catch (error) {
    next(error);
  }
}

export async function getConversation(req, res, next) {
  try {
    const conversation = await Conversation.findById(req.params.id);
    if (!conversation) return res.status(404).json({ message: 'Conversation not found.' });
    const incidents = await Incident.find({ conversationId: conversation._id }).sort({ createdAt: 1 });
    res.json({ conversation, incidents });
  } catch (error) {
    next(error);
  }
}

export async function getDashboardSummary(_req, res, next) {
  try {
    const [totalCalls, safeCalls, flaggedCalls, openIncidents, severityRows, latestCalls] = await Promise.all([
      Conversation.countDocuments({ status: 'completed' }),
      Conversation.countDocuments({ status: 'completed', violationCount: 0 }),
      Conversation.countDocuments({ status: 'completed', violationCount: { $gt: 0 } }),
      Incident.countDocuments({ status: 'open' }),
      Incident.aggregate([{ $group: { _id: '$severity', count: { $sum: 1 } } }]),
      Conversation.find({ status: 'completed' }).sort({ createdAt: -1 }).limit(6).select('externalCallId agentId riskLevel violationCount createdAt'),
    ]);
    const bySeverity = { critical: 0, high: 0, medium: 0, low: 0 };
    for (const row of severityRows) bySeverity[row._id] = row.count;
    res.json({
      totalCalls,
      safeCalls,
      flaggedCalls,
      openIncidents,
      riskRate: totalCalls ? Number(((flaggedCalls / totalCalls) * 100).toFixed(1)) : 0,
      bySeverity,
      latestCalls,
    });
  } catch (error) {
    next(error);
  }
}
