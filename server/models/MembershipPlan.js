import mongoose from 'mongoose';

const membershipPlanSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80,
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    durationMonths: {
      type: Number,
      required: true,
      min: 1,
      max: 60,
    },
    price: {
      type: Number,
      required: true,
      min: 1,
    },
    originalPrice: {
      type: Number,
      default: null,
    },
    currency: {
      type: String,
      default: 'INR',
      uppercase: true,
    },
    description: {
      type: String,
      trim: true,
      default: '',
    },
    discountLabel: {
      type: String,
      trim: true,
      default: '',
    },
    benefits: {
      type: [String],
      default: [],
    },
    isPopular: {
      type: Boolean,
      default: false,
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
    displayOrder: {
      type: Number,
      default: 1,
      min: 0,
    },
    rules: {
      type: String,
      trim: true,
      maxlength: 600,
      default: '',
    },
  },
  { timestamps: true }
);

membershipPlanSchema.index({ isActive: 1, displayOrder: 1, durationMonths: 1, price: 1 });

const MembershipPlan = mongoose.model('MembershipPlan', membershipPlanSchema);
export default MembershipPlan;
