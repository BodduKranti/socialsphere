import express from 'express'
import { upload } from '../config/multer.js'
import { uploadCloudinary } from '../utils/Cloudinary.js'
const imageRoute = express.Router()

imageRoute.post('/', upload.single('image'), uploadCloudinary)
export default imageRoute