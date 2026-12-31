import express from 'express'
import multer from 'multer'
import * as postService from '../controller/post.controller.js'
import { protectedMiddleware } from '../middleware/protectedMiddleware.js'
import { upload } from '../config/multer.js'
const postRoutes = express.Router()

postRoutes.post('/create-post', protectedMiddleware, upload.array('media', 10), postService.createPost)
postRoutes.get('/', protectedMiddleware, postService.getPost)
postRoutes.get('/scheduled', protectedMiddleware, postService.getScheduledPosts)
postRoutes.get('/:id', protectedMiddleware, postService.getPostById)
postRoutes.delete('/:id', protectedMiddleware, postService.deletePost)
postRoutes.put('/:id/media', protectedMiddleware, postService.deletePostMedia)

postRoutes.post("/:id/like", protectedMiddleware, postService.toggleLike)
postRoutes.post("/:id/comments", protectedMiddleware, postService.addComment)
postRoutes.delete("/:id/comments/:commentId", protectedMiddleware, postService.deleteComment)

postRoutes.use((err, req, res, next) => {
    if (err instanceof multer.MulterError) {
        return res.status(400).json({ message: `Upload error: ${err.message}` });
    }
    if (err) {
        return res.status(400).json({ message: err.message });
    }
    next();
});

export default postRoutes