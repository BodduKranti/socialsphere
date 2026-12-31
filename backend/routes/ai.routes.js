import express from 'express'
import { rateLimit } from 'express-rate-limit'
import { assistChat, generatePostCopy } from '../controller/ai.controller.js'
import { protectedMiddleware } from '../middleware/protectedMiddleware.js'

const aiRoutes = express.Router()
const aiRateLimit = rateLimit({
    windowMs: 60 * 1000,
    limit: 12,
    keyGenerator: (req) => String(req.user._id),
    standardHeaders: 'draft-7',
    legacyHeaders: false
})

aiRoutes.post('/generate-post', protectedMiddleware, aiRateLimit, generatePostCopy)
aiRoutes.post('/chat-assist', protectedMiddleware, aiRateLimit, assistChat)

export default aiRoutes
