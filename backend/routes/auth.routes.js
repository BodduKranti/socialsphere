import express from 'express'
import multer from 'multer'
import * as authServices from '../controller/auth.controller.js'
import { protectedMiddleware } from '../middleware/protectedMiddleware.js'

const authRoutes = express.Router()
const avatarUpload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 5 * 1024 * 1024, files: 1 },
    fileFilter: (req, file, callback) => {
        if (['image/jpeg', 'image/png', 'image/webp'].includes(file.mimetype)) {
            return callback(null, true)
        }
        return callback(new Error('Choose a JPG, PNG, or WebP image.'))
    }
})

authRoutes.post(`/register`, authServices.register)
authRoutes.post(`/login`, authServices.login)
authRoutes.post(`/google`, authServices.googleAuthContrller)

authRoutes.post("/send-otp", authServices.sendOTPemail)
authRoutes.post("/verify-otp", authServices.verifyOTP)
authRoutes.post("/change-password", authServices.ChangePassword)

authRoutes.get('/me', protectedMiddleware, authServices.me)
authRoutes.get('/all-users', protectedMiddleware, authServices.getAllusers)
authRoutes.get('/explore', protectedMiddleware, authServices.getExploreUsers)
authRoutes.put('/me', protectedMiddleware, authServices.UpdateUser)
authRoutes.put('/me/avatar', protectedMiddleware, avatarUpload.single('avatar'), authServices.updateAvatar)

authRoutes.post(`/:id/follow`, protectedMiddleware, authServices.userFollowUnfllow)

export default authRoutes