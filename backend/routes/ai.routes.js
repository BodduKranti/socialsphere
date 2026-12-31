import express from 'express'
import { rateLimit } from 'express-rate-limit'
import multer from 'multer'
import { assistChat, assistVoice, generatePostCopy, transcribeVoice } from '../controller/ai.controller.js'
import { protectedMiddleware } from '../middleware/protectedMiddleware.js'

const aiRoutes = express.Router()
const aiRateLimit = rateLimit({
    windowMs: 60 * 1000,
    limit: 12,
    keyGenerator: (req) => String(req.user._id),
    standardHeaders: 'draft-7',
    legacyHeaders: false
})
const audioUpload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 20 * 1024 * 1024, files: 1 },
    fileFilter: (req, file, callback) => {
        if (file.mimetype.startsWith('audio/')) return callback(null, true)
        return callback(new Error('Upload an audio recording.'))
    }
})

const parseAudio = (req, res, next) => {
    audioUpload.single('audio')(req, res, (error) => {
        if (error instanceof multer.MulterError) {
            return res.status(400).json({ message: 'Audio file is too large or could not be uploaded.' })
        }
        if (error) return res.status(400).json({ message: error.message })
        return next()
    })
}

aiRoutes.post('/generate-post', protectedMiddleware, aiRateLimit, generatePostCopy)
aiRoutes.post('/chat-assist', protectedMiddleware, aiRateLimit, assistChat)
aiRoutes.post('/transcribe', protectedMiddleware, aiRateLimit, parseAudio, transcribeVoice)
aiRoutes.post('/voice-assistant', protectedMiddleware, aiRateLimit, assistVoice)

export default aiRoutes
