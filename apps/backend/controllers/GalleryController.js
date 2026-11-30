import galleryService from '../services/GalleryService.js'

function isValidLocationId(value) {
  return typeof value === 'string' && value.trim().length > 0
}

function normalizeImage(image, index) {
  if (!image || typeof image !== 'object') {
    return null
  }

  const src = typeof image.src === 'string' ? image.src.trim() : ''
  const alt = typeof image.alt === 'string' ? image.alt.trim() : ''

  if (!src || !alt) {
    return null
  }

  const caption = typeof image.caption === 'string' ? image.caption.trim() : ''

  return {
    src,
    alt,
    caption: caption || alt,
    order: index,
  }
}

function normalizeImages(value) {
  if (!Array.isArray(value)) {
    return null
  }

  const images = []

  for (let index = 0; index < value.length; index += 1) {
    const image = normalizeImage(value[index], index)

    if (!image) {
      return null
    }

    images.push(image)
  }

  return images
}

function sendInvalidImages(res) {
  return res.status(400).json({
    status: 'error',
    message: 'Each gallery image needs a source and alt text.',
  })
}

const galleryController = {
  listGalleries: async (req, res) => {
    try {
      const galleries = await galleryService.listGalleries()
      res.status(200).json({ status: 'success', data: galleries })
    } catch (error) {
      res.status(500).json({ status: 'error', message: error.message })
    }
  },

  getGallery: async (req, res) => {
    const { locationId } = req.params

    if (!isValidLocationId(locationId)) {
      return res.status(400).json({ status: 'error', message: 'A location id is required.' })
    }

    try {
      const gallery = await galleryService.getGallery(locationId)

      if (!gallery) {
        return res.status(404).json({ status: 'error', message: 'Gallery not found.' })
      }

      return res.status(200).json({ status: 'success', data: gallery })
    } catch (error) {
      return res.status(500).json({ status: 'error', message: error.message })
    }
  },

  saveGallery: async (req, res) => {
    const { locationId } = req.params
    const images = normalizeImages(req.body?.images)

    if (!isValidLocationId(locationId)) {
      return res.status(400).json({ status: 'error', message: 'A location id is required.' })
    }

    if (!images) {
      return sendInvalidImages(res)
    }

    try {
      const gallery = await galleryService.saveGallery(locationId, images)
      return res.status(200).json({ status: 'success', data: gallery })
    } catch (error) {
      return res.status(500).json({ status: 'error', message: error.message })
    }
  },

  deleteGallery: async (req, res) => {
    const { locationId } = req.params

    if (!isValidLocationId(locationId)) {
      return res.status(400).json({ status: 'error', message: 'A location id is required.' })
    }

    try {
      await galleryService.deleteGallery(locationId)
      return res.status(200).json({ status: 'success', message: 'Gallery reset successfully.' })
    } catch (error) {
      return res.status(500).json({ status: 'error', message: error.message })
    }
  },
}

export default galleryController
