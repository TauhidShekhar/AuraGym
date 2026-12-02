import mongoose from 'mongoose';

const trainerCategorySchema = new mongoose.Schema(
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
      trim: true,
      lowercase: true,
      unique: true,
    },
    description: {
      type: String,
      trim: true,
      maxlength: 300,
      default: '',
    },
    icon: {
      type: String,
      trim: true,
      maxlength: 50,
      default: 'Dumbbell',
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

trainerCategorySchema.index({ isActive: 1, displayOrder: 1 });

const TrainerCategory = mongoose.model('TrainerCategory', trainerCategorySchema);
export default TrainerCategory;
