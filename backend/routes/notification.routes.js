import express from 'express'
import * as notificationService from '../controller/notification.controller.js'
import { protectedMiddleware } from '../middleware/protectedMiddleware.js'

const notificationRoutes = express.Router()

notificationRoutes.use(protectedMiddleware)
notificationRoutes.get('/', notificationService.getNotifications)
notificationRoutes.put('/read-all', notificationService.markAllNotificationsRead)
notificationRoutes.put('/:notificationId/read', notificationService.markNotificationRead)

export default notificationRoutes
