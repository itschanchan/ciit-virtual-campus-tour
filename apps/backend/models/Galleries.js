import mongoose from 'mongoose'

// One gallery document per tour location. Uploaded photos are stored as data
// URLs so the backend can serve them without a separate file-storage service.
const GalleryImageSchema = new mongoose.Schema(
  {
    src: { type: String, required: true, trim: true },
    alt: { type: String, required: true, trim: true },
    caption: { type: String, default: '', trim: true },
    order: { type: Number, required: true, min: 0 },
  },
  {
    _id: false,
  },
)

const GallerySchema = new mongoose.Schema(
  {
    locationId: { type: String, required: true, unique: true, trim: true },
    images: { type: [GalleryImageSchema], default: [] },
  },
  {
    timestamps: true,
  },
)

export const Gallery =
  mongoose.models.Gallery || mongoose.model('Gallery', GallerySchema)

export default Gallery
