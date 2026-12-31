import mongoose from 'mongoose'
import { unlink } from 'node:fs/promises'
import Conversation from '../model/conversation.model.js'
import Connection from '../model/connection.model.js'
import Message from '../model/message.model.js'
import { User } from '../model/user.model.js'
import { deleteCloudinaryAsset, uploadFileToCloudinary } from '../utils/Cloudinary.js'
import { notifyUser } from '../utils/notifyUser.js'

const toId = (value) => String(value)

const removeTemporaryUploads = async (files) => {
    const results = await Promise.allSettled(files.map((file) => unlink(file.path)))
    results.forEach((result) => {
        if (result.status === 'rejected' && result.reason?.code !== 'ENOENT') {
            console.error('Could not remove a temporary chat upload:', result.reason)
        }
    })
}

const getOrderedParticipants = (firstId, secondId) => {
    const ordered = [toId(firstId), toId(secondId)].sort()
    return {
        participantOne: ordered[0],
        participantTwo: ordered[1]
    }
}

const getOrderedConnectionPair = (firstId, secondId) => {
    const ordered = [toId(firstId), toId(secondId)].sort()
    return {
        userOne: ordered[0],
        userTwo: ordered[1]
    }
}

const isConnected = async (firstId, secondId) => {
    if (!mongoose.isValidObjectId(firstId) || !mongoose.isValidObjectId(secondId) ||
        toId(firstId) === toId(secondId)) {
        return false
    }

    return Boolean(await Connection.exists({
        ...getOrderedConnectionPair(firstId, secondId),
        status: 'accepted'
    }))
}

const getConnectedPartner = async (userId, partnerId) => {
    if (!(await isConnected(userId, partnerId))) {
        return null
    }

    const partner = await User.findById(partnerId)
        .select('name email avatar')
        .lean()

    return partner ?? null
}

const getConversationForUser = async (conversationId, userId) => {
    if (!mongoose.isValidObjectId(conversationId)) return null
    const conversation = await Conversation.findOne({
        _id: conversationId,
        $or: [{ participantOne: userId }, { participantTwo: userId }]
    })
        .populate('participantOne', 'name email avatar')
        .populate('participantTwo', 'name email avatar')
    return conversation?.participantOne && conversation?.participantTwo
        ? conversation
        : null
}

export const requireConnectedConversation = async (req, res, next) => {
    try {
        const conversation = await getConversationForUser(req.params.conversationId, req.user._id)
        if (!conversation) {
            return res.status(404).json({ message: 'Conversation not found.' })
        }

        const partner = toId(conversation.participantOne._id) === toId(req.user._id)
            ? conversation.participantTwo
            : conversation.participantOne
        if (!(await isConnected(req.user._id, partner._id))) {
            return res.status(403).json({ message: 'Chat is available only between approved connections.' })
        }

        return next()
    } catch (error) {
        console.error('Authorize chat upload error:', error)
        return res.status(500).json({ message: 'Could not authorize this conversation.' })
    }
}

export const getConversations = async (req, res) => {
    try {
        const userId = req.user._id
        const [conversations, acceptedConnections] = await Promise.all([
            Conversation.find({
                $or: [{ participantOne: userId }, { participantTwo: userId }]
            })
                .populate('participantOne', 'name email avatar')
                .populate('participantTwo', 'name email avatar')
                .populate({
                    path: 'lastMessage',
                    select: 'text attachments sender createdAt',
                    populate: { path: 'sender', select: 'name avatar' }
                })
                .sort({ updatedAt: -1 })
                .limit(100)
                .lean(),
            Connection.find({
                status: 'accepted',
                $or: [{ userOne: userId }, { userTwo: userId }]
            }).select('userOne userTwo').lean()
        ])
        const connectedUserIds = new Set(acceptedConnections.map((connection) => (
            toId(connection.userOne) === userId
                ? toId(connection.userTwo)
                : toId(connection.userOne)
        )))

        const activeConversations = conversations.flatMap((conversation) => {
            if (!conversation.participantOne || !conversation.participantTwo) return []

            const partner = toId(conversation.participantOne._id) === toId(userId)
                ? conversation.participantTwo
                : conversation.participantOne

            if (!connectedUserIds.has(toId(partner._id))) return []

            return [{
                _id: conversation._id,
                partner: {
                    _id: partner._id,
                    name: partner.name,
                    email: partner.email,
                    avatar: partner.avatar
                },
                lastMessage: conversation.lastMessage,
                updatedAt: conversation.updatedAt
            }]
        })

        return res.json({ conversations: activeConversations })
    } catch (error) {
        console.error('Get conversations error:', error)
        return res.status(500).json({ message: 'Could not load conversations.' })
    }
}

export const openConversation = async (req, res) => {
    try {
        const partner = await getConnectedPartner(req.user._id, req.params.partnerId)
        if (!partner) {
            return res.status(403).json({ message: 'Chat is available only between approved connections.' })
        }

        const pair = getOrderedParticipants(req.user._id, partner._id)
        let conversation = await Conversation.findOne(pair)
        if (!conversation) {
            try {
                conversation = await Conversation.create(pair)
            } catch (error) {
                if (error?.code !== 11000) throw error
                conversation = await Conversation.findOne(pair)
            }
        }

        if (!conversation) {
            return res.status(500).json({ message: 'Could not open this conversation.' })
        }

        return res.json({ conversationId: conversation._id })
    } catch (error) {
        console.error('Open conversation error:', error)
        return res.status(500).json({ message: 'Could not open this conversation.' })
    }
}

export const getMessages = async (req, res) => {
    try {
        const conversation = await getConversationForUser(req.params.conversationId, req.user._id)
        if (!conversation) {
            return res.status(404).json({ message: 'Conversation not found.' })
        }

        const partner = toId(conversation.participantOne._id) === toId(req.user._id)
            ? conversation.participantTwo
            : conversation.participantOne
        if (!(await isConnected(req.user._id, partner._id))) {
            return res.status(403).json({ message: 'Chat is available only between approved connections.' })
        }

        const messages = await Message.find({ conversation: conversation._id })
            .sort({ createdAt: -1 })
            .limit(100)
            .populate('sender', 'name avatar')
            .lean()

        return res.json({ messages: messages.reverse() })
    } catch (error) {
        console.error('Get messages error:', error)
        return res.status(500).json({ message: 'Could not load messages.' })
    }
}

export const sendMessage = async (req, res) => {
    let uploadedAttachments = []
    let messageSaved = false

    try {
        const files = req.files || []
        const conversation = await getConversationForUser(req.params.conversationId, req.user._id)
        if (!conversation) {
            await removeTemporaryUploads(files)
            return res.status(404).json({ message: 'Conversation not found.' })
        }

        const partner = toId(conversation.participantOne._id) === toId(req.user._id)
            ? conversation.participantTwo
            : conversation.participantOne
        if (!(await isConnected(req.user._id, partner._id))) {
            await removeTemporaryUploads(files)
            return res.status(403).json({ message: 'Chat is available only between approved connections.' })
        }

        const text = typeof req.body?.text === 'string' ? req.body.text.trim() : ''
        if (!text && files.length === 0) {
            return res.status(400).json({ message: 'Add a message or attachment before sending.' })
        }
        if (text.length > 2000) {
            await removeTemporaryUploads(files)
            return res.status(400).json({ message: 'Messages cannot exceed 2,000 characters.' })
        }

        const uploadResults = await Promise.allSettled(files.map(async (file) => {
            const upload = await uploadFileToCloudinary(file, { folder: 'chat-attachments' })
            return {
                url: upload.secure_url,
                public_id: upload.public_id,
                resource_type: upload.resource_type,
                filename: file.originalname,
                mimeType: file.mimetype,
                size: file.size
            }
        }))
        uploadedAttachments = uploadResults
            .filter((result) => result.status === 'fulfilled')
            .map((result) => result.value)

        const uploadFailure = uploadResults.find((result) => result.status === 'rejected')
        if (uploadFailure?.status === 'rejected') {
            await cleanupAttachments(uploadedAttachments)
            uploadedAttachments = []
            throw uploadFailure.reason
        }

        let message = await Message.create({
            conversation: conversation._id,
            sender: req.user._id,
            text,
            attachments: uploadedAttachments
        })
        messageSaved = true
        conversation.lastMessage = message._id
        await conversation.save()
        message = await message.populate('sender', 'name avatar')

        const io = req.app.get('io')
        io.to(`user:${req.user._id}`)
            .to(`user:${partner._id}`)
            .emit('chat:message', {
                conversationId: String(conversation._id),
                message: message.toObject()
            })

        await notifyUser(io, {
            recipient: partner._id,
            actor: req.user._id,
            type: 'chat_message',
            conversation: conversation._id,
            message: message._id,
            preview: text || (uploadedAttachments.length ? 'Sent an attachment' : '')
        })

        return res.status(201).json({
            conversationId: conversation._id,
            message: message.toObject()
        })
    } catch (error) {
        if (!messageSaved && uploadedAttachments.length) {
            await cleanupAttachments(uploadedAttachments)
        }
        console.error('Send message error:', error)
        return res.status(500).json({ message: 'Could not send this message.' })
    }
}

const cleanupAttachments = async (attachments) => {
    const cleanupResults = await Promise.allSettled(attachments.map((attachment) => (
        deleteCloudinaryAsset(attachment.public_id, attachment.resource_type)
    )))

    cleanupResults.forEach((result) => {
        if (result.status === 'rejected') {
            console.error('Could not clean up an unused chat attachment:', result.reason)
        }
    })
}
