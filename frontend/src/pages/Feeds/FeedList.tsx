import { useEffect, useRef, useState } from 'react'
import { Heart, MessageCircle, ImageOff, Trash2 } from 'lucide-react'
import {
    type FeedPost as FeedPostData,
    type PostAuthor,
    type PostMedia as PostMediaData,
    useDeletePost,
    useGetPosts,
    useCreatePostComment,
    useTogglePostLike
} from '../../hooks/userPosthook'
import { AuthUser } from '../../utils/AuthContext'
import { isAxiosError } from 'axios'
import type { FormEvent } from 'react'

// ---------------------------------------------------------------------------
// Small helpers
// ---------------------------------------------------------------------------

const getInitials = (name?: string) =>
    name
        ?.trim()
        .split(/\s+/)
        .map((part) => part[0])
        .slice(0, 2)
        .join('')
        .toUpperCase() || 'U'

const formatRelativeTime = (date: string | Date) => {
    const diffSeconds = Math.floor((Date.now() - new Date(date).getTime()) / 1000)

    if (diffSeconds < 60) return 'Just now'
    const diffMinutes = Math.floor(diffSeconds / 60)
    if (diffMinutes < 60) return `${diffMinutes}m ago`
    const diffHours = Math.floor(diffMinutes / 60)
    if (diffHours < 24) return `${diffHours}h ago`
    const diffDays = Math.floor(diffHours / 24)
    if (diffDays < 7) return `${diffDays}d ago`
    return new Date(date).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })
}

const getAuthor = (author: string | PostAuthor | null) => (
    author && typeof author === 'object' ? author : undefined
)

const getAuthorId = (author: string | PostAuthor | null) => (
    typeof author === 'string' ? author : author?._id
)

const getErrorMessage = (error: unknown, fallback: string) => (
    isAxiosError<{ message?: string }>(error)
        ? error.response?.data?.message || fallback
        : fallback
)

const Avatar = ({ src, name, size = 'regular' }: { src?: string; name?: string; size?: 'regular' | 'small' }) => {
    const [failed, setFailed] = useState(false)
    const sizeClass = size === 'small' ? 'h-8 w-8 text-[10px]' : 'h-11 w-11 text-sm'

    if (src && !failed) {
        return (
            <img
                src={src}
                alt={name || 'user'}
                onError={() => setFailed(true)}
                className={`${sizeClass} shrink-0 rounded-full object-cover`}
            />
        )
    }

    return (
        <div className={`${sizeClass} flex shrink-0 items-center justify-center rounded-full bg-linear-to-br from-violet-400 to-indigo-600 font-semibold text-white`}>
            {getInitials(name)}
        </div>
    )
}

// ---------------------------------------------------------------------------
// Media — single item gets a tall preview, multiple items go into a grid.
// Both are height-capped so a huge banner image can't blow out the card.
// ---------------------------------------------------------------------------

const PostMedia = ({ media }: { media: PostMediaData[] }) => {
    if (!media || media.length === 0) return null

    if (media.length === 1) {
        const item = media[0]
        return (
            <div className="mt-4 flex justify-center overflow-hidden rounded-xl border border-slate-100 bg-slate-50">
                {item.resource_type === 'video' ? (
                    <video src={item.url} controls className="max-h-120 w-full object-contain bg-black" />
                ) : (
                    <img src={item.url} alt="Post attachment" className="h-auto max-h-120 w-auto max-w-full object-contain" />
                )}
            </div>
        )
    }

    const gridCols = media.length === 2 ? 'grid-cols-2' : 'grid-cols-2 sm:grid-cols-3'

    return (
        <div className={`mt-4 grid ${gridCols} gap-2`}>
            {media.map((item) => (
                <div
                    key={item.public_id}
                    className="flex items-center justify-center overflow-hidden rounded-lg border border-slate-100 bg-slate-50"
                >
                    {item.resource_type === 'video' ? (
                        <video src={item.url} controls className="max-h-80 max-w-full object-contain" />
                    ) : (
                        <img src={item.url} alt="Post attachment" className="h-auto max-h-80 w-auto max-w-full object-contain" />
                    )}
                </div>
            ))}
        </div>
    )
}

// ---------------------------------------------------------------------------
// One post card
// ---------------------------------------------------------------------------

const PostCard = ({ post, currentUserId, delpostFun, isDeleting }: {
    post: FeedPostData
    currentUserId?: string
    delpostFun: (id: string) => void
    isDeleting: boolean
}) => {
    const author = getAuthor(post.author)
    const isLiked = currentUserId ? post.likes?.includes(currentUserId) : false
    const [showComments, setShowComments] = useState(false)
    const [commentText, setCommentText] = useState('')
    const [interactionError, setInteractionError] = useState('')
    const [interactionNotice, setInteractionNotice] = useState('')
    const likeMutation = useTogglePostLike()
    const commentMutation = useCreatePostComment()

    const getInteractionError = (error: unknown) => (
        isAxiosError<{ message?: string }>(error)
            ? error.response?.data?.message || 'Could not update this post.'
            : 'Could not update this post.'
    )

    const handleCommentSubmit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault()
        const text = commentText.trim()
        if (!text || commentMutation.isPending) return

        setInteractionError('')
        setInteractionNotice('')
        commentMutation.mutate(
            { postId: post._id, text },
            {
                onSuccess: (response: { reviewId?: string }) => {
                    setCommentText('')
                    if (response.reviewId) setInteractionNotice('Comment held for moderator review; it has not been published.')
                },
                onError: (error) => setInteractionError(getInteractionError(error))
            }
        )
    }

    return (
        <article className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm group">
            <div className="flex items-center gap-3 relative">
                <Avatar src={author?.avatar} name={author?.name} />
                <div className="min-w-0">
                    <h3 className="truncate text-sm font-semibold text-slate-900">{author?.name || 'User'}</h3>
                    <p className="text-xs text-slate-400">{formatRelativeTime(post.createdAt)}</p>
                </div>

                {currentUserId && getAuthorId(post.author) === currentUserId && (
                    <button
                        type="button"
                        aria-label="Delete post"
                        disabled={isDeleting}
                        title="Delete post"
                        className="absolute right-0 top-2 rounded-lg p-2 text-slate-400 transition hover:bg-rose-500/10 hover:text-rose-500 disabled:cursor-wait disabled:opacity-50"
                        onClick={() => delpostFun(post._id)}
                    >
                        <Trash2 size={15} />
                    </button>
                )}
            </div>

            {post.text && <p className="mt-4 text-[15px] leading-relaxed text-slate-700">{post.text}</p>}

            <PostMedia media={post.media} />

            <div className="mt-4 flex items-center gap-6 border-t border-slate-100 pt-3 text-sm">
                <button
                    type="button"
                    aria-label={isLiked ? 'Unlike post' : 'Like post'}
                    aria-pressed={isLiked}
                    disabled={likeMutation.isPending}
                    onClick={() => {
                        setInteractionError('')
                        likeMutation.mutate(post._id, {
                            onError: (error) => setInteractionError(getInteractionError(error))
                        })
                    }}
                    className={`flex items-center gap-1.5 font-medium transition disabled:opacity-60 ${isLiked ? 'text-rose-500' : 'text-slate-500 hover:text-rose-500'
                        }`}
                >
                    <Heart size={17} className={isLiked ? 'fill-rose-500' : ''} />
                    {post.likes?.length ?? 0}
                </button>
                <button
                    type="button"
                    aria-expanded={showComments}
                    onClick={() => setShowComments((visible) => !visible)}
                    className="flex items-center gap-1.5 font-medium text-slate-500 hover:text-violet-600"
                >
                    <MessageCircle size={17} />
                    {post.comments?.length ?? 0}
                </button>
            </div>
            {interactionError && (
                <p role="alert" className="mt-3 text-xs text-rose-400">{interactionError}</p>
            )}
            {interactionNotice && (
                <p role="status" className="mt-3 text-xs text-amber-700">{interactionNotice}</p>
            )}
            {showComments && (
                <section className="mt-4 space-y-4 rounded-2xl border border-slate-100 p-4 sm:p-5">
                    <header className="flex items-center justify-between border-b border-slate-100 pb-3">
                        <div>
                            <h4 className="text-sm font-semibold text-slate-900">Discussion</h4>
                            <p className="mt-0.5 text-xs text-slate-500">
                                {post.comments?.length ?? 0} {post.comments?.length === 1 ? 'comment' : 'comments'}
                            </p>
                        </div>
                    </header>
                    <div className="space-y-4">
                        {post.comments?.length ? post.comments.map((comment) => {
                            const commentAuthor = getAuthor(comment.author)
                            return (
                                <article key={comment._id} className="flex items-start gap-2.5">
                                    <Avatar src={commentAuthor?.avatar} name={commentAuthor?.name} size="small" />
                                    <div className="min-w-0 flex-1">
                                        <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                                            <p className="text-xs font-semibold text-slate-900">{commentAuthor?.name || 'User'}</p>
                                            {comment.createdAt && (
                                                <time className="text-[10px] text-slate-400">
                                                    {formatRelativeTime(comment.createdAt)}
                                                </time>
                                            )}
                                        </div>
                                        <p className="mt-1 inline-block max-w-full whitespace-pre-wrap break-words rounded-xl rounded-tl-sm border border-slate-100 bg-white/5 px-3 py-2 text-sm text-slate-600">
                                            {comment.text}
                                        </p>
                                    </div>
                                </article>
                            )
                        }) : (
                            <p className="rounded-xl bg-white/5 px-3 py-3 text-sm text-slate-500">No comments yet. Start the conversation.</p>
                        )}
                    </div>

                    <form onSubmit={handleCommentSubmit} className="flex gap-2 border-t border-slate-100 pt-4">
                        <input
                            value={commentText}
                            onChange={(event) => setCommentText(event.target.value)}
                            maxLength={500}
                            placeholder="Write a comment..."
                            aria-label="Write a comment"
                            className="min-w-0 flex-1 rounded-xl border border-slate-100 bg-slate-50 px-3 py-2 text-sm text-slate-900 outline-none focus:border-violet-500"
                        />
                        <button
                            type="submit"
                            disabled={!commentText.trim() || commentMutation.isPending}
                            className="rounded-xl bg-violet-500 px-4 py-2 text-sm font-semibold text-white transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60"
                        >
                            {commentMutation.isPending ? 'Sending...' : 'Comment'}
                        </button>
                    </form>
                </section>
            )}
        </article>
    )
}

// ---------------------------------------------------------------------------
// Feed states (loading / error / empty)
// ---------------------------------------------------------------------------

const StateCard = ({ children }: { children: React.ReactNode }) => (
    <div className="rounded-2xl border border-slate-100 bg-white p-10 text-center text-sm text-slate-500 shadow-sm">
        {children}
    </div>
)

// ---------------------------------------------------------------------------
// Root
// ---------------------------------------------------------------------------

const FeedList = () => {
    const observerRef = useRef<HTMLDivElement | null>(null)
    const { user } = AuthUser()
    const [deleteError, setDeleteError] = useState('')

    const { data, fetchNextPage, hasNextPage, isFetchingNextPage, isLoading, isError, error } = useGetPosts()

    const posts = data?.pages.flatMap((page) => page.posts) ?? []

    const deletePost = useDeletePost()

    useEffect(() => {
        const element = observerRef.current
        if (!element || !hasNextPage || isFetchingNextPage) return

        const observer = new IntersectionObserver(
            (entries) => {
                if (entries[0].isIntersecting) fetchNextPage()
            },
            { root: null, rootMargin: '200px', threshold: 0 }
        )

        observer.observe(element)
        return () => observer.disconnect()
    }, [fetchNextPage, hasNextPage, isFetchingNextPage])

    if (isLoading) {
        return <StateCard>Loading posts...</StateCard>
    }

    if (isError) {
        return <StateCard>{error?.message || 'Something went wrong loading the feed.'}</StateCard>
    }

    const delpostFun = (id: string) => {
        setDeleteError('')
        deletePost.mutate(id, {
            onError: (error: unknown) => setDeleteError(getErrorMessage(error, 'Could not delete this post.'))
        })
    }

    return (
        <div className="space-y-5">
            {deleteError && <p role="alert" className="text-xs text-rose-400">{deleteError}</p>}
            {posts.map((post) => (
                <PostCard
                    key={post._id}
                    post={post} currentUserId={user?._id}
                    delpostFun={delpostFun}
                    isDeleting={deletePost.isPending}
                />
            ))}

            {isFetchingNextPage && (
                <p className="py-2 text-center text-sm text-slate-400">Loading more posts...</p>
            )}

            {hasNextPage && <div ref={observerRef} className="h-10" />}

            {!hasNextPage && posts.length > 0 && (
                <p className="py-5 text-center text-sm text-slate-400">You've reached the end of the feed.</p>
            )}

            {posts.length === 0 && (
                <StateCard>
                    <ImageOff className="mx-auto mb-2 text-slate-300" size={28} />
                    No posts yet. Be the first to share something!
                </StateCard>
            )}
        </div>
    )
}

export default FeedList