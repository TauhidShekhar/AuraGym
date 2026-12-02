import mongoose from 'mongoose';

const webhookEventSchema = new mongoose.Schema({
  eventId: {
    type: String,
    required: true,
    unique: true,
    trim: true,
  },
  eventType: {
    type: String,
    required: true,
    trim: true,
  },
  payloadHash: {
    type: String,
    required: true,
  },
  status: {
    type: String,
    enum: ['Processing', 'Processed', 'Ignored', 'Failed'],
    default: 'Processing',
  },
  processingStartedAt: {
    type: Date,
    default: null,
  },
  processingToken: {
    type: String,
    default: '',
  },
  attemptCount: {
    type: Number,
    default: 1,
    min: 1,
  },
  processedAt: {
    type: Date,
    default: null,
  },
});

webhookEventSchema.index({ status: 1, processingStartedAt: 1 });

const WebhookEvent = mongoose.model('WebhookEvent', webhookEventSchema);
export default WebhookEvent;
