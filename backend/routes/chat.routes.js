import express from 'express'
import multer from 'multer'
import { unlink } from 'node:fs/promises'
import { chatUpload } from '../config/multer.js'
import * as chatService from '../controller/chat.controller.js'
import { protectedMiddleware } from '../middleware/protectedMiddleware.js'

const chatRoutes = express.Router()

chatRoutes.get('/conversations', protectedMiddleware, chatService.getConversations)
chatRoutes.post('/conversations/:partnerId/open', protectedMiddleware, chatService.openConversation)
chatRoutes.get('/conversations/:conversationId/messages', protectedMiddleware, chatService.getMessages)
chatRoutes.post(
    '/conversations/:conversationId/messages',
    protectedMiddleware,
    chatService.requireConnectedConversation,
    chatUpload.array('attachments', 8),
    chatService.sendMessage
)

chatRoutes.use((error, req, res, next) => {
    const files = Array.isArray(req.files) ? req.files : []
    void Promise.allSettled(files.map((file) => unlink(file.path))).then((results) => {
        results.forEach((result) => {
            if (result.status === 'rejected' && result.reason?.code !== 'ENOENT') {
                console.error('Could not remove a rejected chat upload:', result.reason)
            }
        })
    })

    if (error instanceof multer.MulterError) {
        return res.status(400).json({ message: `Upload error: ${error.message}` })
    }
    if (error) {
        return res.status(400).json({ message: error.message })
    }
    next()
})

export default chatRoutes
