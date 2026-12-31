import { User } from "../model/user.model.js"
import bcrypt from 'bcryptjs';
import { safe } from "../utils/SafeUser.js";
import { generateToken } from "../utils/generateToken.js";
import { sendOTPEmailFun } from "../utils/Mail.js";
import crypto from 'crypto'

const publicUserFields = '_id name bio avatar followers following'

export const register = async (req, res) => {
    try {
        const {
            name,
            email,
            password
        } = req.body


        if (!name?.trim() || !/^\S+@\S+\.\S+$/.test(email || '') || password?.length < 8) {
            return res.status(400).json({ error: 'Name, valid email and 8+ character password required' });
        }

        const exstingUser = await User.findOne({ email: email.trim().toLowerCase() })

        if (exstingUser) {
            return res.status(400).json({
                message: `Email already registered..`
            })
        }



        //haspassword
        const hashPWD = await bcrypt.hash(password, 12)

        const user = await User.create({
            name,
            email,
            password: hashPWD
        })


        const token = await generateToken(user)

        console.log('register token', token)

        return res.status(200).json({
            success: true,
            message: `Successfully registered...`,
            user: safe(user),
            token
        })

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: `Register getting error ${error}`
        })
    }
}

export const login = async (req, res) => {
    try {
        const { email, password } = req.body

        if (!email || !password) {
            return res.status(400).json({
                success: false,
                message: "Email and password are required",
            });
        }


        const existingUser = await User.findOne({ email: email.trim().toLowerCase() })
        if (!existingUser) {
            return res.status(400).json({
                message: "Invalid email or password",
            })
        }

        const isMatch = await bcrypt.compare(password, existingUser?.password)

        if (!isMatch) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password",
            });
        }
        const token = await generateToken(existingUser)
        console.log('login token', token)

        return res.status(200).json({
            success: true,
            message: `Successfully logged in...`,
            user: safe(existingUser),
            token
        })


    } catch (error) {
        return res.status(500).json({
            success: false,
            message: `Login getting error ${error}`
        })
    }
}

// Google Authentication Controller
export const googleAuthContrller = async (req, res) => {
    try {
        const { name, email, avtar } = req.body

        let user = await User.findOne({
            email: email.trim().toLowerCase()
        })

        if (!user) {
            user = await User.create({
                name,
                email,
                avtar: avtar ?? ''
            })
        }


        const token = await generateToken(user)
        return res.status(200).json({
            success: true,
            message: `Successfully Google Authenticated...`,
            user: safe(user),
            token
        })

    }
    catch (error) {
        return res.status(500).json({
            success: false,
            message: `Google login or registration error ${error}`
        })
    }
};


// me
export const me = async (req, res) => {
    try {
        // const { password, ...user } = req.user;
        const user = safe(req.user)

        return res.status(200).json(user)

    } catch (error) {
        return res.status(500).json({
            message: `Geting user error ${error}`
        })
    }
}


//AllUsers
export const getAllusers = async (req, res) => {
    try {
        const users = await User.find({ _id: { $ne: req.user._id } })
            .select(publicUserFields)
            .sort({ name: 1 })
            .limit(50)

        return res.status(200).json(users)

    } catch (error) {
        return res.status(500).json({
            message: `Get All Users error ${error}`
        })
    }
}

export const getExploreUsers = async (req, res) => {
    try {
        const requestedPage = Number.parseInt(req.query.page, 10)
        const limit = Math.min(50, Math.max(1, Number.parseInt(req.query.limit, 10) || 20))
        const filter = { _id: { $ne: req.user._id } }
        const total = await User.countDocuments(filter)
        const maxPage = Math.max(1, Math.ceil(total / limit))
        const page = Number.isSafeInteger(requestedPage) && requestedPage > 0
            ? Math.min(requestedPage, maxPage)
            : 1
        const users = await User.aggregate([
            { $match: filter },
            { $sort: { name: 1, _id: 1 } },
            { $skip: (page - 1) * limit },
            { $limit: limit },
            {
                $project: {
                    name: 1,
                    bio: 1,
                    avatar: 1,
                    followersCount: { $size: { $ifNull: ['$followers', []] } },
                    isFollowing: { $in: [req.user._id, { $ifNull: ['$followers', []] }] }
                }
            }
        ])

        return res.status(200).json({
            users,
            page,
            limit,
            total,
            hasMore: page * limit < total
        })
    } catch (error) {
        return res.status(500).json({
            message: `Explore users could not be loaded: ${error.message}`
        })
    }
}

//Update User
export const UpdateUser = async (req, res) => {
    try {
        const { name, email, bio, avatar } = req.body;
        const updates = {}
        if (name !== undefined) {
            if (typeof name !== 'string' || !name.trim()) {
                return res.status(400).json({ message: 'Name cannot be empty.' })
            }
            updates.name = name.trim()
        }
        if (email !== undefined) {
            if (typeof email !== 'string' || !/^\S+@\S+\.\S+$/.test(email.trim())) {
                return res.status(400).json({ message: 'Enter a valid email address.' })
            }
            updates.email = email.trim().toLowerCase()
        }
        if (bio !== undefined) {
            if (typeof bio !== 'string' || bio.length > 300) {
                return res.status(400).json({ message: 'Bio must be 300 characters or fewer.' })
            }
            updates.bio = bio.trim()
        }
        if (avatar !== undefined) {
            if (typeof avatar !== 'string') {
                return res.status(400).json({ message: 'Avatar must be a URL.' })
            }
            updates.avatar = avatar
        }
        if (!Object.keys(updates).length) {
            return res.status(400).json({ message: 'Provide at least one profile field to update.' })
        }

        const user = await User.findByIdAndUpdate(
            req.user._id,
            { $set: updates },
            { returnDocument: 'after', runValidators: true }
        );

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found"
            });
        }

        return res.status(200).json({
            success: true,
            message: "User updated successfully",
            user: safe(user)
        });

    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({
                success: false,
                message: "That email address is already in use."
            });
        }
        return res.status(500).json({
            success: false,
            message: "User update failed",
            error: error.message
        });
    }
};

export const updateAvatar = async (req, res) => {
    const privateKey = process.env.IMAGEKIT_PRIVATE_KEY
    if (!privateKey) {
        return res.status(503).json({
            success: false,
            message: 'Avatar uploads are not configured on the server.'
        })
    }
    if (!req.file) {
        return res.status(400).json({ success: false, message: 'Choose an image to upload.' })
    }

    try {
        const formData = new FormData()
        const extension = req.file.mimetype.split('/')[1].replace('jpeg', 'jpg')
        formData.append('file', req.file.buffer.toString('base64'))
        formData.append('fileName', `avatar-${req.user._id}-${Date.now()}.${extension}`)
        formData.append('folder', '/socialsphere/avatars')

        const response = await fetch('https://upload.imagekit.io/api/v1/files/upload', {
            method: 'POST',
            headers: {
                Authorization: `Basic ${Buffer.from(`${privateKey}:`).toString('base64')}`
            },
            body: formData
        })
        const result = await response.json()

        if (!response.ok || typeof result.url !== 'string') {
            console.error(`ImageKit avatar upload failed with status ${response.status}.`)
            return res.status(502).json({
                success: false,
                message: 'Avatar image could not be uploaded. Try again.'
            })
        }

        const user = await User.findByIdAndUpdate(
            req.user._id,
            { $set: { avatar: result.url } },
            { returnDocument: 'after', runValidators: true }
        )
        if (!user) {
            return res.status(404).json({ success: false, message: 'User not found.' })
        }

        return res.status(200).json({
            success: true,
            message: 'Profile picture updated.',
            user: safe(user)
        })
    } catch (error) {
        console.error('Avatar upload failed:', error)
        return res.status(502).json({
            success: false,
            message: 'Avatar image could not be uploaded. Try again.'
        })
    }
}


//send otp
function generateOTP() {
    // crypto.randomInt is cryptographically secure
    return String(crypto.randomInt(100000, 999999))
}
export const sendOTPemail = async (req, res) => {
    try {

        const { email } = req.body

        if (!email) {
            return res.status(400).json({ message: `Email is required` })
        }

        const user = await User.findOne({ email })

        if (!user) {
            return res.status(400).json({ message: `User not found` })
        }


        const OTP = generateOTP()

        // resetOtp: {
        //     type: String,
        // },
        // isOtpVerified: {
        //     type: Boolean
        // },
        // otpExpires: {
        //     type: Date
        // },

        user.resetOtp = OTP
        user.otpExpires = Date.now() + 5 * 60 * 1000 //after mins expiring OTP
        user.isOtpVerified = false
        await user.save()

        console.log('user forgot password', user)
        console.log('user forgot OTP', OTP)

        await sendOTPEmailFun(OTP, email)

        return res.status(200).json({ message: `OTP Send this email id ${email} Successfully` })


    } catch (error) {
        return res.status(500).json({ message: `Forgot Password getting error ${error}` })
    }
}

//Verify OTP
export const verifyOTP = async (req, res) => {
    try {

        const { email, OTP } = req.body

        if (!email || !OTP) {
            return res.status(400).json({
                message: `Email and OTP required!`
            })
        }

        const user = await User.findOne({ email: email.trim().toLowerCase() })

        if (!user) {
            return res.status(400).json({
                message: `User not found`
            })
        }

        if (
            !user?.resetOtp ||
            user?.resetOtp !== String(OTP) ||
            !user?.otpExpires ||
            user.otpExpires.getTime() < Date.now()
        ) {
            return res.status(400).json({
                message: "Invalid or expired OTP",
            })
        }

        user.resetOtp = undefined
        user.isOtpVerified = true
        user.otpExpires = undefined
        await user.save()

        return res.status(200).json({
            message: `OTP verified successfully`
        })

    } catch (error) {
        return res.status(500).json({
            message: `Verify OTP getting ${error}`
        })
    }
}

//Change PAssword
export const ChangePassword = async (req, res) => {
    try {
        const { email, password } = req.body

        if (!password || String(password).length < 8) {
            return res.status(400).json({
                message: "Password must be at least 8 characters"
            })
        }

        const user = await User.findOne({ email: email.trim().toLowerCase() })

        if (!user) {
            return res.status(400).json({
                message: `User not found`
            })
        }

        const hashPWD = await bcrypt.hash(password, 12)
        user.password = hashPWD
        user.resetOtp = undefined
        user.isOtpVerified = false
        user.otpExpires = undefined

        await user.save()

        return res.status(200).json({
            success: true,
            message: "Password reset successfully",
        });


    } catch (error) {
        return res.status(500).json({
            message: `Change password getting error ${error}`
        })
    }
}


export const userFollowUnfllow = async (req, res) => {
    try {
        const other = await User.findById(req.params.id)
        if (!other || String(other._id) === String(req.user._id)) {
            return res.status(400).json({
                message: `Invalid User`
            })
        }

        const follows = req.user.following.some(id => String(id) === other.id);
        await User.updateOne(
            { _id: req.user.id },
            { [follows ? '$pull' : '$addToSet']: { following: other._id } }
        );
        await User.updateOne(
            { _id: other.id },
            {
                [follows ? '$pull' : '$addToSet']: { followers: req.user._id }
            });
        req.app.get('io')
            .to('authenticated')
            .emit('user:follow-updated', {
                followerId: String(req.user._id),
                followeeId: String(other._id),
                following: !follows
            })

        res.json({ following: !follows })

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: `Follow and Unfollow getting ${error}`
        })
    }
}

