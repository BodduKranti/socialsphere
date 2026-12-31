import { v2 as cloudinary } from 'cloudinary'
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

const streamUpload = (buffer, options = {}) => {
    return new Promise((resolve, reject) => {
        const uploadStream = cloudinary.uploader.upload_stream(options, (error, result) => {
            if (error) return reject(error)
            resolve(result)
        })
        streamifier.createReadStream(buffer).pipe(uploadStream)
    })
}

export const uploadCloudinary = async (file) => {
    try {
        if (!file?.buffer) {
            throw new Error('File buffer is missing. Check Multer configuration.')
        }

        const result = await streamUpload(file.buffer)
        return result.secure_url

    } catch (error) {
        console.error('Cloudinary error:', error)
        throw error
    }
}

export const uploadFileToCloudinary = async (file, options = {}) => {
    try {
        if (!file?.buffer) {
            throw new Error('File buffer is missing. Check Multer configuration.')
        }

        const result = await streamUpload(file.buffer, {
            resource_type: 'auto',
            folder: 'posts',
            ...options
        })

        return result

    } catch (error) {
        console.error('Cloudinary upload error:', error)
        throw error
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

export const duplicateCloudinaryMedia = async (media = []) => {
    const results = await Promise.allSettled(media.map(async (item) => {
        const result = await cloudinary.uploader.upload(item.url, {
            folder: 'posts',
            resource_type: item.resource_type
        })
        return {
            url: result.secure_url,
            public_id: result.public_id,
            resource_type: result.resource_type,
            format: result.format,
            duration: result.duration
        }
    }))
    const duplicates = results
        .filter((result) => result.status === 'fulfilled')
        .map((result) => result.value)
    const failure = results.find((result) => result.status === 'rejected')

    if (failure?.status === 'rejected') {
        if (duplicates.length) {
            try {
                await deleteMultipleFromCloudinary(duplicates)
            } catch (cleanupError) {
                console.error('Could not clean up partially duplicated post media:', cleanupError)
            }
        }
        throw failure.reason
    }

    return duplicates
}