import mongoose from 'mongoose';

const emailLogSchema = new mongoose.Schema(
  {
    to: { type: String, required: true, trim: true, lowercase: true, index: true },
    cc: { type: [String], default: [] },
    from: { type: String, trim: true, default: '' },
    replyTo: { type: String, trim: true, default: '' },
    subject: { type: String, required: true, trim: true, maxlength: 240 },
    templateKey: { type: String, trim: true, default: 'custom', index: true },
    textBody: { type: String, default: '' },
    htmlBody: { type: String, default: '' },
    status: {
      type: String,
      enum: ['queued', 'sent', 'failed'],
      default: 'queued',
      index: true,
    },
    attempts: { type: Number, default: 0, min: 0 },
    maxAttempts: { type: Number, default: 3, min: 1 },
    nextRetryAt: { type: Date, default: null, index: true },
    lastError: { type: String, default: '', maxlength: 600 },
    messageId: { type: String, default: '' },
    relatedModel: { type: String, default: '' },
    relatedId: { type: String, default: '' },
    triggeredBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: true }
);

emailLogSchema.index({ status: 1, nextRetryAt: 1, createdAt: -1 });

const EmailLog = mongoose.model('EmailLog', emailLogSchema);
export default EmailLog;
