import mongoose from 'mongoose';

export const CONTACT_FORM_TYPES = [
  'contact',
  'membership',
  'trainer',
  'personal-training',
  'feedback',
];

export const CONTACT_STATUSES = [
  'New',
  'Read',
  'Contacted',
  'In Progress',
  'Resolved',
  'Archived',
];

const internalNoteSchema = new mongoose.Schema(
  {
    note: { type: String, required: true, trim: true, maxlength: 1000 },
    authorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    authorName: { type: String, trim: true, default: 'Admin' },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: true }
);

const contactMessageSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80,
    },
    email: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
    },
    phone: {
      type: String,
      trim: true,
      default: '',
    },
    formType: {
      type: String,
      enum: CONTACT_FORM_TYPES,
      default: 'contact',
      index: true,
    },
    sourcePage: {
      type: String,
      trim: true,
      maxlength: 140,
      default: '/contact',
    },
    metadata: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    subject: {
      type: String,
      required: true,
      trim: true,
      maxlength: 140,
    },
    message: {
      type: String,
      required: true,
      trim: true,
      maxlength: 2000,
    },
    status: {
      type: String,
      enum: CONTACT_STATUSES,
      default: 'New',
      index: true,
    },
    assignedTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true,
    },
    internalNotes: {
      type: [internalNoteSchema],
      default: [],
    },
    emailDeliveryStatus: {
      type: String,
      enum: ['pending', 'sent', 'failed', 'disabled'],
      default: 'pending',
    },
    emailError: {
      type: String,
      default: '',
      maxlength: 400,
    },
    emailLogId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'EmailLog',
      default: null,
    },
    lastNotifiedAt: {
      type: Date,
      default: null,
    },
    resolvedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

contactMessageSchema.index({ createdAt: -1, status: 1, formType: 1 });

const ContactMessage = mongoose.model('ContactMessage', contactMessageSchema);
export default ContactMessage;
