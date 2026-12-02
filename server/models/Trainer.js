import mongoose from 'mongoose';

const trainerSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80,
    },
    slug: {
      type: String,
      trim: true,
      lowercase: true,
      unique: true,
      sparse: true,
    },
    designation: {
      type: String,
      trim: true,
      maxlength: 80,
      default: '',
    },
    image: {
      type: String,
      default: '',
      trim: true,
    },
    gallery: {
      type: [String],
      default: [],
    },
    introVideoUrl: {
      type: String,
      default: '',
      trim: true,
    },
    specialization: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    categories: {
      type: [String],
      default: [],
    },
    shortIntro: {
      type: String,
      trim: true,
      maxlength: 280,
      default: '',
    },
    bio: {
      type: String,
      trim: true,
      maxlength: 3000,
      default: '',
    },
    languages: {
      type: [String],
      default: [],
    },
    qualifications: {
      type: [String],
      default: [],
    },
    certifications: {
      type: [String],
      default: [],
    },
    skills: {
      type: [String],
      default: [],
    },
    achievements: {
      type: [String],
      default: [],
    },
    philosophy: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: '',
    },
    coachingApproach: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: '',
    },
    programs: {
      type: [String],
      default: [],
    },
    experienceYears: {
      type: Number,
      default: 0,
      min: 0,
      max: 60,
    },
    description: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: '',
    },
    availability: {
      type: String,
      trim: true,
      maxlength: 120,
      default: '',
    },
    contactEmail: {
      type: String,
      trim: true,
      maxlength: 120,
      default: '',
    },
    assignedUserId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true,
    },
    autoAssignEnabled: {
      type: Boolean,
      default: true,
    },
    socialLinks: {
      instagram: { type: String, default: '' },
      linkedin: { type: String, default: '' },
      youtube: { type: String, default: '' },
    },
    featured: {
      type: Boolean,
      default: false,
      index: true,
    },
    displayOrder: {
      type: Number,
      default: 1,
      min: 0,
      index: true,
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
  },
  { timestamps: true }
);

trainerSchema.pre('validate', function ensureTrainerSlug(next) {
  if (!this.slug && this.name) {
    const base = String(this.name)
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'trainer';
    this.slug = `${base}-${String(this._id || '').slice(-4) || Math.floor(100 + Math.random() * 900)}`;
  }
  next();
});

trainerSchema.index({ isActive: 1, featured: -1, displayOrder: 1, createdAt: 1 });

const Trainer = mongoose.model('Trainer', trainerSchema);
export default Trainer;
