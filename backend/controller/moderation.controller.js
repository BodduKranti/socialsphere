import mongoose from 'mongoose'
import ModerationReview from '../model/moderationReview.model.js'
import Post from '../model/post.model.js'
import { deleteMultipleFromCloudinary } from '../utils/Cloudinary.js'

export const getPendingReviews = async (req, res) => {
    try {
        const reviews = await ModerationReview.find({ status: 'pending' })
            .populate('author', 'name email avatar')
            .populate('post', 'text author')
            .sort({ createdAt: 1 })
            .limit(100)
            .lean()
        return res.json({ reviews })
    } catch (error) {
        console.error('Get moderation reviews error:', error)
        return res.status(500).json({ message: 'Could not load moderation reviews.' })
    }
}

export const resolveReview = async (req, res) => {
    const { id } = req.params
    const decision = req.body?.decision
    if (!mongoose.isValidObjectId(id) || !['approve', 'reject'].includes(decision)) {
        return res.status(400).json({ message: 'Choose approve or reject for a valid review.' })
    }

    try {
        const review = await ModerationReview.findOne({ _id: id, status: 'pending' })
        if (!review) return res.status(404).json({ message: 'Pending review not found.' })

        const io = req.app.get('io')
        let resultId = review.sourceId
        if (decision === 'approve' && !review.isHistorical) {
            if (review.contentType === 'post') {
                const scheduledAt = review.scheduledAt && review.scheduledAt > new Date()
                    ? review.scheduledAt
                    : null
                const post = await Post.create({
                    author: review.author,
                    text: review.text,
                    media: review.media,
                    scheduledAt,
                    status: scheduledAt ? 'scheduled' : 'published'
                })
                await post.populate('author', 'name username avatar')
                resultId = post._id
                if (post.status === 'published') {
                    io.to('authenticated').emit('post:created', post.toObject())
                }
            } else {
                const post = await Post.findById(review.post)
                if (!post) return res.status(404).json({ message: 'The post for this comment no longer exists.' })
                post.comments.push({ author: review.author, text: review.text })
                await post.save()
                await post.populate('comments.author', 'name username avatar')
                const comment = post.comments[post.comments.length - 1]
                resultId = comment._id
                io.to('authenticated').emit('post:comment-added', {
                    postId: String(post._id),
                    comment: comment.toObject()
                })
            }
        } else if (decision === 'reject') {
            if (review.isHistorical && review.contentType === 'post' && review.sourceId) {
                const post = await Post.findById(review.sourceId)
                if (post) {
                    if (post.media.length) await deleteMultipleFromCloudinary(post.media)
                    await post.deleteOne()
                    io.to('authenticated').emit('post:deleted', { postId: String(post._id) })
                }
            } else if (review.isHistorical && review.contentType === 'comment' && review.post && review.sourceId) {
                const post = await Post.findById(review.post)
                const comment = post?.comments.id(review.sourceId)
                if (comment) {
                    comment.deleteOne()
                    await post.save()
                    io.to('authenticated').emit('post:comment-deleted', {
                        postId: String(post._id),
                        commentId: String(review.sourceId)
                    })
                }
            } else if (review.contentType === 'post' && review.media.length) {
                await deleteMultipleFromCloudinary(review.media)
            }
        }

        review.status = decision === 'approve' ? 'approved' : 'rejected'
        review.text = ''
        review.media = []
        await review.save()
        return res.json({ message: `Content ${decision === 'approve' ? 'approved' : 'rejected'}.`, contentId: resultId })
    } catch (error) {
        console.error('Resolve moderation review error:', error)
        return res.status(500).json({ message: 'Could not resolve this moderation review.' })
    }
}
