import mongoose from 'mongoose'

const userSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            trim: true,
            required: true,
        },
        email: {
            type: String,
            unique: true,
            trim: true,
            required: true,
            lowercase: true
        },
        password: {
            type: String,
        },
        bio: {
            type: String,
            default: 'Creating, connecting, inspiring.'
        },
        avatar: {
            type: String,
            default: ""
        },
        followers: [
            {
                type: mongoose.Schema.Types.ObjectId,
                ref: 'User'
            }
        ],
        following: [
            {
                type: mongoose.Schema.Types.ObjectId,
                ref: 'User'
            }
        ],
        resetOtp: {
            type: String,
        },
        isOtpVerified: {
            type: Boolean
        },
        otpExpires: {
            type: Date
        },
    },
    {
        timestamps: true
    }
)

export const User = mongoose.model('User', userSchema)


