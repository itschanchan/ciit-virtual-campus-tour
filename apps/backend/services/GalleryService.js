import Gallery from '../models/Galleries.js'

const GalleryService = {
  listGalleries: async () => {
    return await Gallery.find().sort({ locationId: 1 }).lean()
  },

  getGallery: async (locationId) => {
    return await Gallery.findOne({ locationId }).lean()
  },

  saveGallery: async (locationId, images) => {
    return await Gallery.findOneAndUpdate(
      { locationId },
      { locationId, images },
      { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true },
    ).lean()
  },

  deleteGallery: async (locationId) => {
    return await Gallery.findOneAndDelete({ locationId })
  },
}

export default GalleryService
