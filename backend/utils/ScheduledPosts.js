import Post from '../model/post.model.js'

export const publishDuePosts = async (io) => {
    let publishedCount = 0

    while (publishedCount < 50) {
        const post = await Post.findOneAndUpdate(
            { status: 'scheduled', scheduledAt: { $lte: new Date() } },
            { $set: { status: 'published', createdAt: new Date() } },
            { returnDocument: 'after', sort: { scheduledAt: 1 } }
        ).populate('author', 'name username avatar')

        if (!post) break

        io.to('authenticated').emit('post:created', post.toObject())
        publishedCount += 1
    }

    return publishedCount
}

export const startScheduledPostPublisher = (io) => {
    let running = false

    const checkScheduledPosts = async () => {
        if (running) return
        running = true
        try {
            await publishDuePosts(io)
        } catch (error) {
            console.error('Scheduled post publishing failed:', error)
        } finally {
            running = false
        }
    }

    void checkScheduledPosts()
    const timer = setInterval(() => {
        void checkScheduledPosts()
    }, 15_000)
    timer.unref?.()
}
