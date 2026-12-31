import express from 'express'
import { getPendingReviews, resolveReview } from '../controller/moderation.controller.js'
import { moderationAdmin } from '../middleware/moderationAdmin.js'
import { protectedMiddleware } from '../middleware/protectedMiddleware.js'

const moderationRoutes = express.Router()
moderationRoutes.use(protectedMiddleware, moderationAdmin)
moderationRoutes.get('/reviews', getPendingReviews)
moderationRoutes.patch('/reviews/:id', resolveReview)

export default moderationRoutes
