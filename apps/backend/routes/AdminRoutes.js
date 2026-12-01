import { Router } from 'express'
import verifyToken from '../middleware/verifyToken.js'
import adminController from '../controllers/AdminController.js'

const router = Router()

/*
    AdminRoute.js - serves as the map for all Admin-related API endpoints.
    It defines the routes and associates them with the corresponding controller functions in AdminController.js.
    The middleman between the View and Controller.

    - GET /admins/:id - Get Admin details
    - POST /admins - Create a new Admin
    - PUT /admins/:id - Update Admin information
    - DELETE /admins/:id - Delete a Admin
    - PATCH /admins/:id/activate - Activate a Admin account
*/

router.get('/me', verifyToken, adminController.getMyProfile)
router.get('/:id', verifyToken, adminController.getAdminDetails)
router.post('/', verifyToken, adminController.createAdmin)
router.put('/:id', verifyToken, adminController.updateAdmin)
router.delete('/:id', verifyToken, adminController.deleteAdmin)
router.patch('/:id/activate', verifyToken, adminController.changePassword)

export default router
