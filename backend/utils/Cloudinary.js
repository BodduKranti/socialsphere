import { v2 as cloudinary } from 'cloudinary'
import fs from 'fs/promises'
import dotenv from 'dotenv'
import streamifier from 'streamifier'

dotenv.config({
    quiet: true
})

cloudinary.config({
    cloud_name: process.env.CLOUDINARY_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_SECRET_KEY
})


export const uploadCloudinary = async (imageFile) => {
    try {
        const result = await cloudinary.uploader.upload(imageFile)
        return result.secure_url

    } catch (error) {
        onsole.log("Cloudinary error:", error)  // now you'll see the real reason
        throw error
    }
    finally {
        if (fs.existsSync(file)) fs.unlinkSync(file)
    }
}


export const uploadFileToCloudinary = async (file, options = {}) => {
    try {
        if (!file?.path) {
            throw new Error('File path is missing. Check Multer configuration.')
        }

        const result = await cloudinary.uploader.upload(file.path, {
            resource_type: 'auto',
            folder: 'posts',
            ...options
        })

        return result

    } catch (error) {
        console.error('Cloudinary upload error:', error)
        throw error

    } finally {
        if (file?.path) {
            await fs.unlink(file.path).catch(() => { })
        }
    }
}

export const deleteCloudinaryAsset = async (publicId, resourceType) =>
    cloudinary.uploader.destroy(publicId, { resource_type: resourceType })

/**
 * Uploads every file multer attached to req.files and returns the shape
 * the Post model's `media` array expects.
 */
export const uploadMultipleToCloudinary = async (files = []) => {
    if (!files.length) return []

    const results = await Promise.all(
        files.map(file => uploadFileToCloudinary(file))
    )

    return results.map(result => ({
        url: result.secure_url,
        public_id: result.public_id,
        resource_type: result.resource_type,
        format: result.format,
        duration: result.duration
    }))
}

/**
 * Deletes multiple images/videos from Cloudinary in one go.
 * delete_resources() requires a single resource_type per call, so media
 * items are grouped into an images batch and a videos batch first.
 */
export const deleteMultipleFromCloudinary = async (media = []) => {
    const imagePublicIds = media.filter((m) => m.resource_type === 'image').map((m) => m.public_id)
    const videoPublicIds = media.filter((m) => m.resource_type === 'video').map((m) => m.public_id)

    const results = {}

    if (imagePublicIds.length) {
        results.images = await cloudinary.api.delete_resources(imagePublicIds, {
            resource_type: 'image',
        })
    }

    if (videoPublicIds.length) {
        results.videos = await cloudinary.api.delete_resources(videoPublicIds, {
            resource_type: 'video',
        })
    }

    return results
}