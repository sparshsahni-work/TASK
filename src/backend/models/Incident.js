import mongoose from 'mongoose';

const incidentSchema = new mongoose.Schema(
  {
    conversationId: { type: mongoose.Schema.Types.ObjectId, ref: 'Conversation', required: true },
    externalCallId: { type: String, required: true, index: true },
    agentId: { type: String, required: true },
    policyId: { type: String, required: true },
    policyName: { type: String, required: true },
    category: { type: String, required: true },
    severity: { type: String, enum: ['low', 'medium', 'high', 'critical'], required: true },
    description: { type: String, required: true },
    evidence: { type: String, required: true, maxlength: 500 },
    messageIndex: { type: Number, required: true },
    status: { type: String, enum: ['open', 'reviewed', 'resolved'], default: 'open', index: true },
    resolvedAt: { type: Date },
  },
  { timestamps: true, versionKey: false },
);

// A call can create at most one incident for a given policy, even on retries.
incidentSchema.index({ conversationId: 1, policyId: 1 }, { unique: true });
incidentSchema.index({ status: 1, severity: 1, createdAt: -1 });

export default mongoose.model('Incident', incidentSchema);
