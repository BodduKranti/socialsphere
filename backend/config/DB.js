import mongoose from "mongoose";
import dotenv from 'dotenv'
dotenv.config({
    quiet: true
})
// export const dbConnect = async () => {
//     try {
//         await mongoose.connect(process.env.MONGO_URL)
//         console.log(`DB Connected`)
//     } catch (error) {
//         console.log('DB connection Error', error)
//     }
// }

// config/DB.js

let isConnected = false

export const dbConnect = async () => {
    if (isConnected && mongoose.connection.readyState === 1) return

    const mongoUrl = process.env.MONGO_URL
    if (!mongoUrl?.trim()) {
        throw new Error('MONGO_URL is missing. Set it in backend/.env before starting the server.')
    }

    await mongoose.connect(mongoUrl, {
        serverSelectionTimeoutMS: 10000,
    })

    isConnected = true
    console.log('MongoDB connected')
}