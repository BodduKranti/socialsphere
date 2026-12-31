import Post from "../model/post.model.js";
import * as cloudinaryservice from "../utils/Cloudinary.js";



export const createPost = async (req, res) => {
    try {
        const { text } = req.body

        console.log('Request body:', req.body)
        console.log('Uploaded files:', req.files)

        const files = req.files || []

        if (!text?.trim() && files.length === 0) {
            return res.status(400).json({
                success: false,
                message: 'Post needs text or at least one photo/video.'
            })
        }

        let scheduledAt = null
        if (typeof req.body.scheduledAt === 'string' && req.body.scheduledAt.trim()) {
            scheduledAt = new Date(req.body.scheduledAt)
            if (Number.isNaN(scheduledAt.getTime()) || scheduledAt.getTime() <= Date.now()) {
                return res.status(400).json({ message: 'Choose a future IST date and time to schedule this post.' })
            }
        }

        const media = files.length
            ? await cloudinaryservice.uploadMultipleToCloudinary(files)
            : []

        const post = await Post.create({
            author: req.user._id,
            text,
            media,
            scheduledAt,
            status: scheduledAt ? 'scheduled' : 'published'
        })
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
        console.error('Create post error:', error)

        return res.status(500).json({
            success: false,
            message: error.message
        })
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
        const { text } = req.body;
        if (!text?.trim()) {
            return res.status(400).json({ message: 'Comment text is required' });
        }

        const post = await Post.findById(req.params.id);
        if (!post) return res.status(404).json({ message: 'Post not found' });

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
        return res.status(500).json({ message: 'Failed to add comment', error: err.message });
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