import mongoose from 'mongoose'

const notificationSchema = new mongoose.Schema({
    recipient: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
        index: true
    },
    actor: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    type: {
        type: String,
        enum: ['connection_request', 'connection_accepted', 'chat_message'],
        required: true
    },
    connection: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Connection'
    },
    conversation: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Conversation'
    },
    message: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Message'
    },
    preview: {
        type: String,
        maxlength: 160,
        default: ''
    },
    readAt: {
        type: Date,
        default: null
    }
}, { timestamps: true })

notificationSchema.index({ recipient: 1, createdAt: -1 })
notificationSchema.index({ recipient: 1, readAt: 1 })

export default mongoose.model('Notification', notificationSchema)
