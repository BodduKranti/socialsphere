
// import multer from 'multer'
// import path from 'path'
// import fs from 'fs'

// const uploadDir = path.resolve('uploads')

// if (!fs.existsSync(uploadDir)) {
//     fs.mkdirSync(uploadDir, { recursive: true })
// }

// const storage = multer.diskStorage({
//     destination: (req, file, cb) => {
//         cb(null, uploadDir)
//     },

//     filename: (req, file, cb) => {
//         const safeOriginalName = file.originalname.replace(/[\\/]/g, '_').replace(/[^\w.-]/g, '_')
//         const uniqueName = `${Date.now()}-${safeOriginalName}`
//         cb(null, uniqueName)
//     }
// })

// const fileFilter = (req, file, cb) => {
//     const allowedTypes = [
//         'image/jpeg',
//         'image/png',
//         'image/webp',
//         'video/mp4',
//         'video/webm'
//     ]

//     if (allowedTypes.includes(file.mimetype)) {
//         cb(null, true)
//     } else {
//         cb(new Error('Unsupported file format'), false)
//     }
// }

// export const upload = multer({
//     storage,
//     fileFilter,
//     limits: {
//         fileSize: 100 * 1024 * 1024
//     }
// })

// const chatMimeByExtension = new Map([
//     ['.jpg', ['image/jpeg']],
//     ['.jpeg', ['image/jpeg']],
//     ['.png', ['image/png']],
//     ['.webp', ['image/webp']],
//     ['.gif', ['image/gif']],
//     ['.mp4', ['video/mp4']],
//     ['.webm', ['video/webm']],
//     ['.mov', ['video/quicktime']],
//     ['.pdf', ['application/pdf']],
//     ['.txt', ['text/plain']],
//     ['.csv', ['text/csv', 'application/vnd.ms-excel', 'application/octet-stream']],
//     ['.doc', ['application/msword', 'application/octet-stream']],
//     ['.docx', ['application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'application/octet-stream']],
//     ['.ppt', ['application/vnd.ms-powerpoint', 'application/octet-stream']],
//     ['.pptx', ['application/vnd.openxmlformats-officedocument.presentationml.presentation', 'application/octet-stream']],
//     ['.xls', ['application/vnd.ms-excel', 'application/octet-stream']],
//     ['.xlsx', ['application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'application/octet-stream']]
// ])

// const chatFileFilter = (req, file, cb) => {
//     const extension = path.extname(file.originalname).toLowerCase()
//     const allowedMimeTypes = chatMimeByExtension.get(extension)

//     if (allowedMimeTypes?.includes(file.mimetype)) {
//         cb(null, true)
//     } else {
//         cb(new Error('Chat supports common image, video, PDF, and office document files only.'), false)
//     }
// }

// export const chatUpload = multer({
//     storage,
//     fileFilter: chatFileFilter,
//     limits: {
//         fileSize: 25 * 1024 * 1024,
//         files: 8
//     }
// })


import multer from 'multer'
import path from 'path'

const storage = multer.memoryStorage()

const fileFilter = (req, file, cb) => {
    const allowedTypes = [
        'image/jpeg',
        'image/png',
        'image/webp',
        'video/mp4',
        'video/webm'
    ]

    if (allowedTypes.includes(file.mimetype)) {
        cb(null, true)
    } else {
        cb(new Error('Unsupported file format'), false)
    }
}

export const upload = multer({
    storage,
    fileFilter,
    limits: {
        fileSize: 100 * 1024 * 1024
    }
})

const chatMimeByExtension = new Map([
    ['.jpg', ['image/jpeg']],
    ['.jpeg', ['image/jpeg']],
    ['.png', ['image/png']],
    ['.webp', ['image/webp']],
    ['.gif', ['image/gif']],
    ['.mp4', ['video/mp4']],
    ['.webm', ['video/webm']],
    ['.mov', ['video/quicktime']],
    ['.pdf', ['application/pdf']],
    ['.txt', ['text/plain']],
    ['.csv', ['text/csv', 'application/vnd.ms-excel', 'application/octet-stream']],
    ['.doc', ['application/msword', 'application/octet-stream']],
    ['.docx', ['application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'application/octet-stream']],
    ['.ppt', ['application/vnd.ms-powerpoint', 'application/octet-stream']],
    ['.pptx', ['application/vnd.openxmlformats-officedocument.presentationml.presentation', 'application/octet-stream']],
    ['.xls', ['application/vnd.ms-excel', 'application/octet-stream']],
    ['.xlsx', ['application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'application/octet-stream']]
])

const chatFileFilter = (req, file, cb) => {
    const extension = path.extname(file.originalname).toLowerCase()
    const allowedMimeTypes = chatMimeByExtension.get(extension)

    if (allowedMimeTypes?.includes(file.mimetype)) {
        cb(null, true)
    } else {
        cb(new Error('Chat supports common image, video, PDF, and office document files only.'), false)
    }
}

export const chatUpload = multer({
    storage,
    fileFilter: chatFileFilter,
    limits: {
        fileSize: 25 * 1024 * 1024,
        files: 8
    }
})
