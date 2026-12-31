
import jwt from 'jsonwebtoken'
import dotenv from 'dotenv'
dotenv.config({
    quiet: true
})

export const generateToken = async (user) => {

    try {
        const token = await jwt.sign({ id: user?._id }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || "7d" })
        console.log('get token', token)
        return token
    } catch (error) {
        console.log(`Something worng with token ${error}`)
    }

    // return await jwt.sign(
    //     { id: user?._id },
    //     process.env.JWT_SECRET,
    //     { expiresIn: process.env.JWT_EXPIRES_IN || "7d" }
    // )
}