import jwt from 'jsonwebtoken'
import dotenv from 'dotenv'
import { User } from '../model/user.model.js';
dotenv.config({
    quiet: true
})
export const protectedMiddleware = async (req, res, next) => {
    try {

        let token;
        if (req.headers.authorization && req.headers.authorization.startsWith("Bearer")) {
            token = req.headers.authorization.split(" ")[1]
        }

        if (!token) {
            return res.status(401).json({
                message: `Authentication required. Token missing.`
            })
        }

        const decode = jwt.verify(token, process.env.JWT_SECRET, {
            algorithms: ['HS256']
        })

        console.log('decode token', decode)
        const user = await User.findById(decode?.id)

        if (!user) {
            return res.status(401).json({
                message: `Authentication error`
            })
        }

        req.user = user
        next()
    } catch (error) {
        return res.status(401).json({ message: "Invalid or expired token." });
    }
}