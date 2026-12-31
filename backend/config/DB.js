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

let connectionPromise = null

mongoose.connection.on('disconnected', () => {
    connectionPromise = null
})

export const dbConnect = async () => {
    if (mongoose.connection.readyState === 1) return

    const mongoUrl = process.env.MONGO_URL
    if (!mongoUrl?.trim()) {
        throw new Error('MONGO_URL is missing. Set it in backend/.env before starting the server.')
    }

    if (!connectionPromise) {
        connectionPromise = mongoose.connect(mongoUrl, {
            serverSelectionTimeoutMS: 10000,
        }).then(() => {
            console.log('MongoDB connected')
        }).catch((error) => {
            connectionPromise = null
            throw error
        })
    }

    await connectionPromise
}