import mongoose from 'mongoose'

const messageSchema = new mongoose.Schema({
    conversation: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Conversation',
        required: true,
        index: true
    },
    sender: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    text: {
        type: String,
        maxlength: 2000,
        default: ''
    },
    attachments: [
        {
            url: { type: String, required: true },
            public_id: { type: String, required: true },
            resource_type: { type: String, enum: ['image', 'video', 'raw'], required: true },
            filename: { type: String, required: true },
            mimeType: { type: String, required: true },
            size: { type: Number, required: true }
        }
    ]
}, { timestamps: true })

export default mongoose.model('Message', messageSchema)
