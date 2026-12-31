import mongoose from 'mongoose'
import Connection from '../model/connection.model.js'
import { User } from '../model/user.model.js'
import { notifyUser } from '../utils/notifyUser.js'

const getOrderedPair = (firstId, secondId) => {
    const [userOne, userTwo] = [String(firstId), String(secondId)].sort()
    return { userOne, userTwo }
}

const emitConnectionUpdate = (req, connection) => {
    const io = req.app.get('io')
    const update = {
        connectionId: String(connection._id),
        status: connection.status
    }
    io.to(`user:${connection.userOne}`)
        .to(`user:${connection.userTwo}`)
        .emit('connection:updated', update)
}

export const getConnections = async (req, res) => {
    try {
        const userId = String(req.user._id)
        const records = await Connection.find({
            $or: [{ userOne: userId }, { userTwo: userId }]
        })
            .populate('userOne', 'name email avatar')
            .populate('userTwo', 'name email avatar')
            .sort({ updatedAt: -1 })
            .limit(200)
            .lean()

        const connections = records.flatMap((record) => {
            if (!record.userOne || !record.userTwo) return []

            const partner = String(record.userOne._id) === userId
                ? record.userTwo
                : record.userOne

            return [{
                _id: String(record._id),
                partner: {
                    _id: String(partner._id),
                    name: partner.name,
                    email: partner.email,
                    avatar: partner.avatar
                },
                status: record.status,
                direction: String(record.requestedBy) === userId ? 'outgoing' : 'incoming'
            }]
        })

        return res.json({
            incoming: connections.filter((item) => item.status === 'pending' && item.direction === 'incoming'),
            outgoing: connections.filter((item) => item.status === 'pending' && item.direction === 'outgoing'),
            connected: connections.filter((item) => item.status === 'accepted')
        })
    } catch (error) {
        console.error('Get connections error:', error)
        return res.status(500).json({ message: 'Could not load connections.' })
    }
}

export const sendConnectionRequest = async (req, res) => {
    try {
        const targetId = req.params.userId
        const requesterId = String(req.user._id)
        if (!mongoose.isValidObjectId(targetId)) {
            return res.status(400).json({ message: 'Choose a valid user to connect with.' })
        }

        const target = await User.findById(targetId).select('_id')
        if (!target) {
            return res.status(404).json({ message: 'User not found.' })
        }
        if (requesterId === String(target._id)) {
            return res.status(400).json({ message: 'You cannot send a connection request to yourself.' })
        }

        const pair = getOrderedPair(requesterId, target._id)
        let connection = await Connection.findOne(pair)

        if (connection?.status === 'accepted') {
            return res.status(409).json({ message: 'You are already connected.' })
        }
        if (connection?.status === 'pending') {
            return res.status(409).json({
                message: String(connection.requestedBy) === requesterId
                    ? 'Connection request already sent.'
                    : 'This user has already sent you a request. Approve it to connect.'
            })
        }

        if (connection) {
            connection = await Connection.findOneAndUpdate(
                { _id: connection._id, status: 'declined' },
                { $set: { requestedBy: requesterId, status: 'pending' } },
                { returnDocument: 'after' }
            )
            if (!connection) {
                return res.status(409).json({ message: 'This connection request was updated already.' })
            }
        } else {
            try {
                connection = await Connection.create({
                    ...pair,
                    requestedBy: requesterId,
                    status: 'pending'
                })
            } catch (error) {
                if (error?.code === 11000) {
                    return res.status(409).json({ message: 'A connection request was created already.' })
                }
                throw error
            }
        }

        emitConnectionUpdate(req, connection)
        await notifyUser(req.app.get('io'), {
            recipient: target._id,
            actor: req.user._id,
            type: 'connection_request',
            connection: connection._id
        })
        return res.status(201).json({
            message: 'Connection request sent.',
            connectionId: String(connection._id),
            status: connection.status
        })
    } catch (error) {
        console.error('Send connection request error:', error)
        return res.status(500).json({ message: 'Could not send this connection request.' })
    }
}

const respondToRequest = async (req, res, status) => {
    try {
        const userId = String(req.user._id)
        if (!mongoose.isValidObjectId(req.params.connectionId)) {
            return res.status(404).json({ message: 'Connection request not found.' })
        }

        const connection = await Connection.findOne({
            _id: req.params.connectionId,
            $or: [{ userOne: userId }, { userTwo: userId }]
        })
        if (!connection) {
            return res.status(404).json({ message: 'Connection request not found.' })
        }
        if (String(connection.requestedBy) === userId) {
            return res.status(403).json({ message: 'Only the recipient can respond to this request.' })
        }
        if (status === 'accepted' && connection.status === 'accepted') {
            return res.json({
                message: 'You are already connected.',
                status: connection.status
            })
        }
        if (connection.status !== 'pending') {
            return res.status(409).json({ message: 'This connection request is no longer pending.' })
        }

        const updated = await Connection.findOneAndUpdate(
            { _id: connection._id, status: 'pending' },
            { $set: { status } },
            { returnDocument: 'after' }
        )
        if (!updated) {
            const latest = await Connection.findById(connection._id).select('status')
            if (status === 'accepted' && latest?.status === 'accepted') {
                return res.json({
                    message: 'You are already connected.',
                    status: latest.status
                })
            }
            return res.status(409).json({ message: 'This connection request was already answered.' })
        }

        emitConnectionUpdate(req, updated)
        if (status === 'accepted') {
            await notifyUser(req.app.get('io'), {
                recipient: connection.requestedBy,
                actor: req.user._id,
                type: 'connection_accepted',
                connection: connection._id
            })
        }
        return res.json({
            message: status === 'accepted' ? 'Connection approved.' : 'Connection request declined.',
            status: updated.status
        })
    } catch (error) {
        console.error('Respond to connection request error:', error)
        return res.status(500).json({ message: 'Could not update this connection request.' })
    }
}

export const acceptConnectionRequest = (req, res) =>
    respondToRequest(req, res, 'accepted')

export const declineConnectionRequest = (req, res) =>
    respondToRequest(req, res, 'declined')
