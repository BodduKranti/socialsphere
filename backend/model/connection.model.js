import mongoose from 'mongoose'

const connectionSchema = new mongoose.Schema({
    userOne: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    userTwo: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    requestedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    status: {
        type: String,
        enum: ['pending', 'accepted', 'declined'],
        default: 'pending',
        index: true
    }
}, { timestamps: true })

connectionSchema.index({ userOne: 1, userTwo: 1 }, { unique: true })

export default mongoose.model('Connection', connectionSchema)
