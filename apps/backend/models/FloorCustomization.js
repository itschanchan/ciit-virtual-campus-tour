import mongoose from 'mongoose';

const FloorCustomizationSchema = new mongoose.Schema(
  {
    floorId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      uppercase: true,
      enum: ['LG', 'UG', '1F', '2F', '3F', '4F', '5F', '5M', '6F', '7F', '8F', '9F', '10F', '11F'],
    },
    customName: {
      type: String,
      trim: true,
      maxlength: 100,
    },
    customTranscript: {
      type: String,
      maxlength: 50000,
    },
    isEnabled: {
      type: Boolean,
      default: true,
    },
    updatedBy: {
      type: String,
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

export const FloorCustomization = mongoose.models.FloorCustomization || mongoose.model('FloorCustomization', FloorCustomizationSchema);

export default FloorCustomization;