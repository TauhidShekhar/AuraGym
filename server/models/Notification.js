import mongoose from 'mongoose';

const notificationSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: [
        'inquiry',
        'member',
        'payment_success',
        'payment_failed',
        'refund',
        'expiry',
        'email_failed',
        'system',
        'admin',
        'pt_inquiry',
        'pt_enrollment',
        'pt_booking',
        'pt_session',
        'pt_payment',
      ],
      default: 'system',
      index: true,
    },
    title: { type: String, required: true, trim: true, maxlength: 140 },
    message: { type: String, required: true, trim: true, maxlength: 400 },
    severity: {
      type: String,
      enum: ['info', 'success', 'warning', 'error'],
      default: 'info',
    },
    link: { type: String, trim: true, default: '/admin' },
    targetRoles: {
      type: [String],
      default: ['super_admin', 'admin', 'staff'],
    },
    targetUserId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true,
    },
    readBy: {
      type: [mongoose.Schema.Types.ObjectId],
      ref: 'User',
      default: [],
    },
    metadata: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
  },
  { timestamps: true }
);

notificationSchema.index({ createdAt: -1 });

const Notification = mongoose.model('Notification', notificationSchema);
export default Notification;
