import mongoose from 'mongoose'
import Notification from '../model/notification.model.js'

export const getNotifications = async (req, res) => {
    try {
        const recipient = req.user._id
        const [notifications, unreadCount] = await Promise.all([
            Notification.find({ recipient })
                .populate('actor', 'name avatar')
                .sort({ createdAt: -1 })
                .limit(50)
                .lean(),
            Notification.countDocuments({ recipient, readAt: null })
        ])

        return res.json({ notifications, unreadCount })
    } catch (error) {
        console.error('Get notifications error:', error)
        return res.status(500).json({ message: 'Could not load notifications.' })
    }
}

export const markNotificationRead = async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.params.notificationId)) {
            return res.status(404).json({ message: 'Notification not found.' })
        }

        const notification = await Notification.findOneAndUpdate(
            { _id: req.params.notificationId, recipient: req.user._id, readAt: null },
            { $set: { readAt: new Date() } },
            { returnDocument: 'after' }
        )

        if (!notification) {
            const existing = await Notification.exists({
                _id: req.params.notificationId,
                recipient: req.user._id
            })
            if (!existing) {
                return res.status(404).json({ message: 'Notification not found.' })
            }
        }

        return res.json({ success: true })
    } catch (error) {
        console.error('Mark notification read error:', error)
        return res.status(500).json({ message: 'Could not update this notification.' })
    }
}

export const markAllNotificationsRead = async (req, res) => {
    try {
        await Notification.updateMany(
            { recipient: req.user._id, readAt: null },
            { $set: { readAt: new Date() } }
        )

        return res.json({ success: true })
    } catch (error) {
        console.error('Mark all notifications read error:', error)
        return res.status(500).json({ message: 'Could not update notifications.' })
    }
}
