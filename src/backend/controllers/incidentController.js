import Incident from '../models/Incident.js';

export async function listIncidents(req, res, next) {
  try {
    const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, Number.parseInt(req.query.limit, 10) || 50));
    const filter = {};
    if (['open', 'reviewed', 'resolved'].includes(req.query.status)) filter.status = req.query.status;
    if (['critical', 'high', 'medium', 'low'].includes(req.query.severity)) filter.severity = req.query.severity;
    const [items, total] = await Promise.all([
      Incident.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).populate('conversationId', 'externalCallId agentId riskLevel'),
      Incident.countDocuments(filter),
    ]);
    res.json({ items, page, limit, total, pages: Math.ceil(total / limit) });
  } catch (error) {
    next(error);
  }
}

export async function updateIncidentStatus(req, res, next) {
  try {
    const { status } = req.body || {};
    if (!['open', 'reviewed', 'resolved'].includes(status)) {
      return res.status(400).json({ message: 'Status must be open, reviewed, or resolved.' });
    }
    const incident = await Incident.findByIdAndUpdate(
      req.params.id,
      { $set: { status, resolvedAt: status === 'resolved' ? new Date() : null } },
      { new: true, runValidators: true },
    );
    if (!incident) return res.status(404).json({ message: 'Incident not found.' });
    res.json({ incident });
  } catch (error) {
    next(error);
  }
}
