import mongoose from "mongoose";
import dotenv from 'dotenv'
dotenv.config({
    quiet: true
})
export const dbConnect = async () => {
    try {
        await mongoose.connect(process.env.MONGO_URL)
        console.log(`DB Connected`)
    } catch (error) {
        console.log('DB connection Error', error)
    }
}