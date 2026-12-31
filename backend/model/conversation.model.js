import mongoose from 'mongoose'

const conversationSchema = new mongoose.Schema({
    participantOne: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    participantTwo: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    lastMessage: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Message',
        default: null
    }
}, { timestamps: true })

conversationSchema.index({ participantOne: 1, participantTwo: 1 }, { unique: true })

export default mongoose.model('Conversation', conversationSchema)
