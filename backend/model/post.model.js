import mongoose from 'mongoose'

const Post = mongoose.model('Post',
    new mongoose.Schema(
        {
            author: {
                type: mongoose.Schema.Types.ObjectId,
                ref: 'User',
                required: true
            },
            text: {
                type: String,
                maxlength: 3000
            },
            status: {
                type: String,
                enum: ['scheduled', 'published'],
                default: 'published',
                index: true
            },
            scheduledAt: {
                type: Date,
                default: null,
                index: true
            },
            media: [
                {
                    url: {
                        type: String, required: true
                    },
                    public_id: {
                        type: String,
                        required: true
                    }, // needed to delete from Cloudinary later
                    resource_type: {
                        type: String,
                        enum: ['image', 'video'],
                        required: true
                    },
                    format: String,
                    duration: Number // seconds — video only
                }
            ],
            likes: [
                {
                    type: mongoose.Schema.Types.ObjectId,
                    ref: 'User'
                }
            ],
            comments: [
                {
                    author: {
                        type: mongoose.Schema.Types.ObjectId,
                        ref: 'User'
                    },
                    text:
                    {
                        type: String,
                        maxlength: 500
                    },
                    createdAt: {
                        type: Date,
                        default: Date.now
                    }
                }
            ]
        }, {
        timestamps: true
    }));

// A post needs text, or at least one photo/video, or both.
Post.schema.pre('validate', function (next) {
    if (!this.text?.trim() && (!this.media || this.media.length === 0)) {
        return next(new Error('A post needs either text or at least one photo/video.'));
    }
    next();
});

export default Post