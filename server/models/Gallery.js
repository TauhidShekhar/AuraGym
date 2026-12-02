import mongoose from 'mongoose';

export const GALLERY_CATEGORIES = [
  'Gym Interior',
  'Gym Equipment',
  'Strength Training',
  'Cardio Zone',
  'Personal Training',
  'Workout Sessions',
  'Group Training',
  'Gym Facilities',
  'Trainers',
  'Events & Activities',
  'Other',
];

export const IMAGE_USAGE_SECTIONS = [
  'Gallery',
  'Homepage Hero',
  'About Section',
  'Programs',
  'Trainers',
  'Facilities',
];

const gallerySchema = new mongoose.Schema(
  {
    title: {
      type: String,
      trim: true,
      maxlength: 140,
      default: '',
    },
    seoFilename: {
      type: String,
      trim: true,
      maxlength: 160,
      default: '',
    },
    imageUrl: {
      type: String,
      required: true,
      trim: true,
    },
    thumbnailUrl: {
      type: String,
      trim: true,
      default: '',
    },
    cloudinaryPublicId: {
      type: String,
      trim: true,
      default: '',
    },
    category: {
      type: String,
      trim: true,
      default: 'Gym Facilities',
    },
    usageSection: {
      type: String,
      enum: IMAGE_USAGE_SECTIONS,
      default: 'Gallery',
    },
    caption: {
      type: String,
      required: true,
      trim: true,
      maxlength: 300,
    },
    description: {
      type: String,
      trim: true,
      maxlength: 800,
      default: '',
    },
    altText: {
      type: String,
      trim: true,
      maxlength: 300,
      default: '',
    },
    width: {
      type: Number,
      min: 0,
      default: 0,
    },
    height: {
      type: Number,
      min: 0,
      default: 0,
    },
    tags: {
      type: [String],
      default: [],
    },
    featured: {
      type: Boolean,
      default: false,
      index: true,
    },
    uploadedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true,
    },
    displayOrder: {
      type: Number,
      default: 1,
      min: 0,
      index: true,
    },
    isPublished: {
      type: Boolean,
      default: true,
      index: true,
    },
  },
  { timestamps: true }
);

gallerySchema.index({ isPublished: 1, featured: -1, displayOrder: 1, createdAt: -1 });
gallerySchema.index({ cloudinaryPublicId: 1 }, { sparse: true });
gallerySchema.index({ seoFilename: 1 }, { sparse: true });

const Gallery = mongoose.model('Gallery', gallerySchema);
export default Gallery;
