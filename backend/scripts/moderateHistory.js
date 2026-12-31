import dotenv from 'dotenv'
import { dbConnect } from '../config/DB.js'
import Post from '../model/post.model.js'
import ModerationReview from '../model/moderationReview.model.js'
import { deleteMultipleFromCloudinary } from '../utils/Cloudinary.js'
import { moderateText } from '../utils/contentModeration.js'

dotenv.config({ quiet: true })

const applyChanges = process.argv.includes('--apply')
const pause = (duration) => new Promise((resolve) => setTimeout(resolve, duration))

const saveReview = async ({ contentType, author, sourceId, post, text, media = [], reason, confidence }) => {
    const existing = await ModerationReview.findOne({
        contentType,
        sourceId,
        status: 'pending'
    })
    if (existing) return

    await ModerationReview.create({
        contentType,
        author,
        sourceId,
        post,
        text,
        media,
        reason,
        confidence,
        isHistorical: true
    })
}

const run = async () => {
    await dbConnect()
    let checked = 0
    let removed = 0
    let queued = 0

    for await (const post of Post.find().cursor()) {
        let deletePost = false
        if (post.text?.trim()) {
            const result = await moderateText(post.text, 'post')
            checked += 1
            if (result.decision === 'remove') {
                console.log(`Severe post candidate ${post._id}: ${result.reason}`)
                if (applyChanges) {
                    if (post.media.length) await deleteMultipleFromCloudinary(post.media)
                    await post.deleteOne()
                    removed += 1
                    deletePost = true
                }
            } else if (result.decision === 'review') {
                console.log(`Post requires review ${post._id}: ${result.reason}`)
                if (applyChanges) {
                    await saveReview({
                        contentType: 'post',
                        author: post.author,
                        sourceId: post._id,
                        text: post.text,
                        media: post.media,
                        reason: result.reason,
                        confidence: result.confidence
                    })
                    queued += 1
                }
            }
            await pause(1100)
        }

        if (deletePost) continue
        for (const comment of post.comments) {
            if (!comment.text?.trim()) continue
            const result = await moderateText(comment.text, 'comment')
            checked += 1
            if (result.decision === 'remove') {
                console.log(`Severe comment candidate ${comment._id} on post ${post._id}: ${result.reason}`)
                if (applyChanges) {
                    comment.deleteOne()
                    await post.save()
                    removed += 1
                }
            } else if (result.decision === 'review') {
                console.log(`Comment requires review ${comment._id} on post ${post._id}: ${result.reason}`)
                if (applyChanges) {
                    await saveReview({
                        contentType: 'comment',
                        author: comment.author,
                        sourceId: comment._id,
                        post: post._id,
                        text: comment.text,
                        reason: result.reason,
                        confidence: result.confidence
                    })
                    queued += 1
                }
            }
            await pause(1100)
        }
    }

    console.log(`${applyChanges ? 'Applied' : 'Dry run'} complete: checked ${checked}, removed ${removed}, queued for review ${queued}.`)
}

run().catch((error) => {
    console.error('Historical content moderation failed:', error)
    process.exitCode = 1
}).finally(async () => {
    const mongoose = await import('mongoose')
    await mongoose.default.disconnect()
})
