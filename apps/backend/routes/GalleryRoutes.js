import { Router } from 'express'
import galleryController from '../controllers/GalleryController.js'
import requireAdminSession from '../middleware/requireAdminSession.js'

const router = Router()

// Public read access so the tour can resolve saved galleries.
router.get('/', galleryController.listGalleries)
router.get('/:locationId', galleryController.getGallery)

// Only an authenticated administrator can change gallery content.
router.put('/:locationId', requireAdminSession, galleryController.saveGallery)
router.delete('/:locationId', requireAdminSession, galleryController.deleteGallery)

export default router
