import mongoose from 'mongoose';

const transcriptMessageSchema = new mongoose.Schema(
  {
    speaker: { type: String, enum: ['agent', 'customer'], required: true },
    text: { type: String, required: true, maxlength: 5000 },
  },
  { _id: false },
);

const violationSchema = new mongoose.Schema(
  {
    policyId: { type: String, required: true },
    policyName: { type: String, required: true },
    category: { type: String, required: true },
    severity: { type: String, enum: ['low', 'medium', 'high', 'critical'], required: true },
    description: { type: String, required: true },
    evidence: { type: String, required: true, maxlength: 500 },
    messageIndex: { type: Number, required: true },
  },
  { _id: false },
);

const conversationSchema = new mongoose.Schema(
  {
    externalCallId: { type: String, required: true, unique: true, index: true, maxlength: 120 },
    agentId: { type: String, required: true, default: 'agent-demo', maxlength: 120 },
    transcript: { type: [transcriptMessageSchema], required: true },
    status: { type: String, enum: ['processing', 'completed', 'failed'], default: 'processing', index: true },
    violations: { type: [violationSchema], default: [] },
    violationCount: { type: Number, default: 0 },
    riskLevel: { type: String, enum: ['low', 'medium', 'high', 'critical'], default: 'low', index: true },
    policyVersion: { type: String, default: 'unknown' },
    verifiedTransactionStatus: { type: Boolean, default: false },
    analyzedAt: { type: Date },
    processingError: { type: String, select: false },
  },
  { timestamps: true, versionKey: false },
);

conversationSchema.index({ createdAt: -1 });
conversationSchema.index({ agentId: 1, createdAt: -1 });

export default mongoose.model('Conversation', conversationSchema);
