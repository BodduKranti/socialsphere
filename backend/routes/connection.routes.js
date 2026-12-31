import express from 'express'
import * as connectionService from '../controller/connection.controller.js'
import { protectedMiddleware } from '../middleware/protectedMiddleware.js'

const connectionRoutes = express.Router()

connectionRoutes.get('/', protectedMiddleware, connectionService.getConnections)
connectionRoutes.post('/requests/:userId', protectedMiddleware, connectionService.sendConnectionRequest)
connectionRoutes.post('/:connectionId/accept', protectedMiddleware, connectionService.acceptConnectionRequest)
connectionRoutes.post('/:connectionId/decline', protectedMiddleware, connectionService.declineConnectionRequest)

export default connectionRoutes
