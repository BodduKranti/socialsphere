import Notification from '../model/notification.model.js'

export const notifyUser = async (io, notificationData) => {
    try {
        const notification = await Notification.create(notificationData)
        const populatedNotification = await Notification.findById(notification._id)
            .populate('actor', 'name avatar')
            .lean()

        if (populatedNotification) {
            io.to(`user:${notificationData.recipient}`)
                .emit('notification:new', populatedNotification)
        }

        return populatedNotification
    } catch (error) {
        console.error('Could not save or emit notification:', error)
        return null
    }
}
