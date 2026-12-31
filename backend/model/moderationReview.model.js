import mongoose from 'mongoose'

const moderationReviewSchema = new mongoose.Schema({
    contentType: {
        type: String,
        enum: ['post', 'comment'],
        required: true
    },
    author: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    sourceId: {
        type: mongoose.Schema.Types.ObjectId,
        default: null
    },
    post: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Post',
        default: null
    },
    text: {
        type: String,
        maxlength: 3000,
        default: ''
    },
    media: [{
        url: String,
        public_id: String,
        resource_type: { type: String, enum: ['image', 'video'] },
        format: String,
        duration: Number
    }],
    scheduledAt: {
        type: Date,
        default: null
    },
    reason: {
        type: String,
        maxlength: 240,
        required: true
    },
    confidence: {
        type: Number,
        min: 0,
        max: 1,
        required: true
    },
    status: {
        type: String,
        enum: ['pending', 'approved', 'rejected'],
        default: 'pending',
        index: true
    },
    isHistorical: {
        type: Boolean,
        default: false
    }
}, { timestamps: true })

moderationReviewSchema.index({ status: 1, createdAt: 1 })

export default mongoose.model('ModerationReview', moderationReviewSchema)
