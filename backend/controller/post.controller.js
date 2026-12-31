import Post from "../model/post.model.js";
import * as cloudinaryservice from "../utils/Cloudinary.js";
import ModerationReview from "../model/moderationReview.model.js";
import { AIRequestError } from "../utils/AIProvider.js";
import { moderateText } from "../utils/contentModeration.js";

const sendPostError = (res, error, fallback) => {
    if (error instanceof AIRequestError) {
        return res.status(error.status).json({ message: error.message })
    }
    console.error(fallback, error)
    return res.status(500).json({ success: false, message: fallback })
}



export const createPost = async (req, res) => {
    try {
        const text = typeof req.body?.text === 'string' ? req.body.text.trim() : ''

        const files = req.files || []
        let reuseMediaIds = []
        if (typeof req.body?.reuseMediaIds === 'string') {
            try {
                reuseMediaIds = JSON.parse(req.body.reuseMediaIds)
            } catch {
                return res.status(400).json({ message: 'Selected existing media is invalid.' })
            }
        }
        if (!Array.isArray(reuseMediaIds) ||
            reuseMediaIds.length > 10 ||
            reuseMediaIds.some((id) => typeof id !== 'string' || !id.trim()) ||
            new Set(reuseMediaIds).size !== reuseMediaIds.length ||
            files.length + reuseMediaIds.length > 10) {
            return res.status(400).json({ message: 'Choose up to 10 valid media items.' })
        }

        if (!text && files.length === 0 && reuseMediaIds.length === 0) {
            return res.status(400).json({
                success: false,
                message: 'Post needs text or at least one photo/video.'
            })
        }

        let sourceMedia = []
        if (reuseMediaIds.length) {
            const ownedPosts = await Post.find({
                author: req.user._id,
                'media.public_id': { $in: reuseMediaIds }
            }).select('media').lean()
            const ownedMediaById = new Map(
                ownedPosts.flatMap((post) => post.media.map((item) => [item.public_id, item]))
            )
            if (reuseMediaIds.some((id) => !ownedMediaById.has(id))) {
                return res.status(403).json({ message: 'You can only reuse media from your own posts.' })
            }
            sourceMedia = reuseMediaIds.map((id) => ownedMediaById.get(id))
        }

        let scheduledAt = null
        if (typeof req.body.scheduledAt === 'string' && req.body.scheduledAt.trim()) {
            scheduledAt = new Date(req.body.scheduledAt)
            if (Number.isNaN(scheduledAt.getTime()) || scheduledAt.getTime() <= Date.now()) {
                return res.status(400).json({ message: 'Choose a future IST date and time to schedule this post.' })
            }
        }

        const moderation = await moderateText(text, 'post')
        if (moderation.decision === 'remove') {
            return res.status(422).json({
                success: false,
                message: 'This post was blocked because it appears to contain severe abusive or unsafe content.'
            })
        }

        const media = []
        try {
            if (files.length) {
                media.push(...await cloudinaryservice.uploadMultipleToCloudinary(files))
            }
            if (sourceMedia.length) {
                media.push(...await cloudinaryservice.duplicateCloudinaryMedia(sourceMedia))
            }
        } catch (error) {
            if (media.length) {
                try {
                    await cloudinaryservice.deleteMultipleFromCloudinary(media)
                } catch (cleanupError) {
                    console.error('Could not clean up media after a failed upload or copy:', cleanupError)
                }
            }
            throw error
        }

        let contentSaved = false
        try {
            if (moderation.decision === 'review') {
                const review = await ModerationReview.create({
                    contentType: 'post',
                    author: req.user._id,
                    text,
                    media,
                    scheduledAt,
                    reason: moderation.reason,
                    confidence: moderation.confidence
                })
                contentSaved = true
                return res.status(202).json({
                    success: true,
                    message: 'This post is being held for moderator review and has not been published.',
                    reviewId: review._id
                })
            }

            const post = await Post.create({
                author: req.user._id,
                text,
                media,
                scheduledAt,
                status: scheduledAt ? 'scheduled' : 'published'
            })
            contentSaved = true
            await post.populate('author', 'name username avatar')

            if (post.status === 'published') {
                req.app.get('io')
                    .to('authenticated')
                    .emit('post:created', post.toObject())
            }

            return res.status(201).json({
                success: true,
                message: post.status === 'scheduled' ? 'Post scheduled successfully.' : 'Successfully posted',
                post
            })
        } catch (error) {
            if (media.length && !contentSaved) {
                try {
                    await cloudinaryservice.deleteMultipleFromCloudinary(media)
                } catch (cleanupError) {
                    console.error('Could not clean up media after a failed post save:', cleanupError)
                }
            }
            throw error
        }

    } catch (error) {
        return sendPostError(res, error, 'Create post failed.')
    }
}


export const getPost = async (req, res) => {
    try {
        const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
        const limit = Math.min(parseInt(req.query.limit, 10) || 10, 50);
        const skip = (page - 1) * limit;

        const filter = { status: { $in: ['published', null] } };
        if (req.query.author) filter.author = req.query.author;

        const [posts, total] = await Promise.all([
            Post.find(filter)
                .sort({ createdAt: -1 })
                .skip(skip)
                .limit(limit)
                .populate('author', 'name username avatar')
                .populate('comments.author', 'name username avatar')
                .lean(),
            Post.countDocuments(filter),
        ]);

        return res.json({
            posts,
            page,
            limit,
            total,
            totalPages: Math.ceil(total / limit),
            hasMore: skip + posts.length < total,
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            messgae: `getting Post error ${error}`
        })
    }
}

export const getScheduledPosts = async (req, res) => {
    try {
        const posts = await Post.find({
            author: req.user._id,
            status: 'scheduled'
        })
            .sort({ scheduledAt: 1 })
            .select('text scheduledAt media')
            .lean()

        return res.json({ posts })
    } catch (error) {
        console.error('Get scheduled posts error:', error)
        return res.status(500).json({ message: 'Could not load scheduled posts.' })
    }
}

export const getPostById = async (req, res) => {
    try {
        const post = await Post.findById(req.params.id)
            .populate('author', 'name username avatar')
            .populate('comments.author', 'name username avatar')
            .lean();

        if (!post) return res.status(404).json({ message: 'Post not found' });
        if (post.status === 'scheduled' && String(post.author._id || post.author) !== String(req.user._id)) {
            return res.status(404).json({ message: 'Post not found' })
        }

        return res.json({ post });
    } catch (err) {
        return res.status(500).json({ message: 'Failed to fetch post', error: err.message });
    }
};

export const deletePost = async (req, res) => {
    try {
        const { id } = req.params
        const post = await Post.findById(id);
        if (!post) return res.status(404).json({ message: 'Post not found' });

        if (String(post.author) !== String(req.user._id)) {
            return res.status(403).json({ message: 'Not authorized to delete this post' });
        }

        if (post.media.length) {
            await cloudinaryservice.deleteMultipleFromCloudinary(post.media);
        }

        await post.deleteOne();
        req.app.get('io')
            .to('authenticated')
            .emit('post:deleted', { postId: String(post._id) })

        return res.json({ message: 'Post and its media deleted' });


    } catch (error) {
        return res.status(500).json({
            success: false,
            message: `Delete post getting erro ${error}`
        })
    }
}

export const deletePostMedia = async (req, res) => {
    try {
        const { id } = req.params;
        const { publicIds } = req.body;

        if (!Array.isArray(publicIds) || publicIds.length === 0) {
            return res.status(400).json({ message: 'publicIds array is required' });
        }

        const post = await Post.findById(id);
        if (!post) return res.status(404).json({ message: 'Post not found' });
        if (String(post.author) !== String(req.user._id)) {
            return res.status(403).json({ message: 'Not authorized to edit this post' });
        }

        const toRemove = post.media.filter((m) => publicIds.includes(m.public_id));
        if (toRemove.length) {
            await cloudinaryservice.deleteMultipleFromCloudinary(toRemove);
        }

        post.media = post.media.filter((m) => !publicIds.includes(m.public_id));
        await post.save();

        return res.json({ post });
    } catch (err) {
        return res.status(500).json({ message: 'Failed to delete media', error: err.message });
    }
};

export const toggleLike = async (req, res) => {
    try {
        const post = await Post.findById(req.params.id);
        if (!post) return res.status(404).json({ message: 'Post not found' });

        const userId = req.user._id;
        const alreadyLiked = post.likes.some((id) => String(id) === String(userId));

        if (alreadyLiked) {
            post.likes.pull(userId);
        } else {
            post.likes.push(userId);
        }
        await post.save();

        req.app.get('io')
            .to('authenticated')
            .emit('post:like-updated', {
                postId: String(post._id),
                userId: String(userId),
                liked: !alreadyLiked
            })

        return res.json({ liked: !alreadyLiked, likesCount: post.likes.length });
    } catch (err) {
        return res.status(500).json({ message: 'Failed to toggle like', error: err.message });
    }
};

export const addComment = async (req, res) => {
    try {
        const text = typeof req.body?.text === 'string' ? req.body.text.trim() : ''
        if (!text) {
            return res.status(400).json({ message: 'Comment text is required' });
        }

        const post = await Post.findById(req.params.id);
        if (!post) return res.status(404).json({ message: 'Post not found' });

        const moderation = await moderateText(text, 'comment')
        if (moderation.decision === 'remove') {
            return res.status(422).json({
                message: 'This comment was blocked because it appears to contain severe abusive or unsafe content.'
            })
        }
        if (moderation.decision === 'review') {
            const review = await ModerationReview.create({
                contentType: 'comment',
                author: req.user._id,
                post: post._id,
                text,
                reason: moderation.reason,
                confidence: moderation.confidence
            })
            return res.status(202).json({
                message: 'This comment is being held for moderator review and has not been published.',
                reviewId: review._id
            })
        }

        post.comments.push({ author: req.user._id, text });
        await post.save();
        await post.populate('comments.author', 'name username avatar');
        const comment = post.comments[post.comments.length - 1]

        req.app.get('io')
            .to('authenticated')
            .emit('post:comment-added', {
                postId: String(post._id),
                comment: comment.toObject()
            })

        return res.status(201).json({ comment });
    } catch (err) {
        return sendPostError(res, err, 'Failed to add comment.')
    }
};

export const deleteComment = async (req, res) => {
    try {
        const { id, commentId } = req.params;
        const post = await Post.findById(id);
        if (!post) return res.status(404).json({ message: 'Post not found' });

        const comment = post.comments.id(commentId);
        if (!comment) return res.status(404).json({ message: 'Comment not found' });

        const userId = String(req.user._id);
        const isCommentAuthor = String(comment.author) === userId;
        const isPostAuthor = String(post.author) === userId;
        if (!isCommentAuthor && !isPostAuthor) {
            return res.status(403).json({ message: 'Not authorized to delete this comment' });
        }

        comment.deleteOne();
        await post.save();

        req.app.get('io')
            .to('authenticated')
            .emit('post:comment-deleted', {
                postId: String(post._id),
                commentId: String(commentId)
            })

        return res.json({ message: 'Comment deleted' });
    } catch (err) {
        return res.status(500).json({ message: 'Failed to delete comment', error: err.message });
    }
};