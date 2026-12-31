import { type ReactNode, useEffect, useMemo } from 'react'
import { type InfiniteData, useQueryClient } from '@tanstack/react-query'
import { io } from 'socket.io-client'
import type { ChatMessage } from '../hooks/chatHook'
import { AuthUser } from '../utils/AuthContext'
import RealtimeSocketContext, { type RealtimeSocketStore } from './RealtimeSocketContext'

interface RealtimeComment {
    _id: string
    author?: string | { _id?: string; name?: string; avatar?: string }
    text?: string
    createdAt?: string
}

interface RealtimePost {
    _id: string
    likes?: string[]
    comments?: RealtimeComment[]
}

interface RealtimeMessagesData {
    messages: ChatMessage[]
}

interface PostsPage {
    posts: RealtimePost[]
    total?: number
}

type PostsData = InfiniteData<PostsPage, number>

const createRealtimeSocketStore = (): RealtimeSocketStore => {
    let activeSocket: ReturnType<typeof io> | null = null
    const listeners = new Set<() => void>()

    return {
        getSnapshot: () => activeSocket,
        subscribe: (listener) => {
            listeners.add(listener)
            return () => listeners.delete(listener)
        },
        setSocket: (socket) => {
            if (activeSocket === socket) return
            activeSocket = socket
            listeners.forEach((listener) => listener())
        }
    }
}

const RealtimeProvider = ({ children }: { children: ReactNode }) => {
    const { token } = AuthUser()
    const queryClient = useQueryClient()
    const socketStore = useMemo(() => createRealtimeSocketStore(), [])

    useEffect(() => {
        if (!token) return

        const apiBaseUrl = import.meta.env.VITE_BASE_URL
        if (!apiBaseUrl) {
            console.error('VITE_BASE_URL is required to connect realtime updates.')
            return
        }

        let socketOrigin: string
        try {
            socketOrigin = new URL(apiBaseUrl).origin
        } catch {
            console.error('VITE_BASE_URL must be an absolute URL to connect realtime updates.')
            return
        }

        const socket = io(socketOrigin, { auth: { token } })
        socketStore.setSocket(socket)
        const updatePost = (postId: string, update: (post: RealtimePost) => RealtimePost) => {
            queryClient.setQueryData<PostsData>(['get-all-posts'], (current) => {
                if (!current) return current

                return {
                    ...current,
                    pages: current.pages.map((page) => ({
                        ...page,
                        posts: page.posts.map((post) => (
                            post._id === postId ? update(post) : post
                        ))
                    }))
                }
            })
        }

        socket.on('connect_error', (error) => {
            console.error('Realtime connection failed:', error.message)
        })

        socket.on('post:created', (post: RealtimePost) => {
            queryClient.setQueryData<PostsData>(['get-all-posts'], (current) => {
                if (!current?.pages.length) return current
                if (current.pages.some((page) => page.posts.some((item) => item._id === post._id))) {
                    return current
                }

                const firstPage = current.pages[0]
                return {
                    ...current,
                    pages: [
                        {
                            ...firstPage,
                            posts: [post, ...firstPage.posts],
                            total: typeof firstPage.total === 'number' ? firstPage.total + 1 : firstPage.total
                        },
                        ...current.pages.slice(1)
                    ]
                }
            })
            void queryClient.invalidateQueries({ queryKey: ['scheduled-posts'] })
        })

        socket.on('post:deleted', ({ postId }: { postId: string }) => {
            queryClient.setQueryData<PostsData>(['get-all-posts'], (current) => {
                if (!current) return current

                return {
                    ...current,
                    pages: current.pages.map((page) => {
                        const remainingPosts = page.posts.filter((post) => post._id !== postId)
                        const removedCount = page.posts.length - remainingPosts.length
                        return {
                            ...page,
                            posts: remainingPosts,
                            total: typeof page.total === 'number'
                                ? Math.max(0, page.total - removedCount)
                                : page.total
                        }
                    })
                }
            })
            void queryClient.invalidateQueries({ queryKey: ['scheduled-posts'] })
        })

        socket.on('post:like-updated', ({ postId, userId, liked }: {
            postId: string
            userId: string
            liked: boolean
        }) => {
            updatePost(postId, (post) => {
                const likes = post.likes ?? []
                const alreadyLiked = likes.includes(userId)
                return {
                    ...post,
                    likes: liked && !alreadyLiked
                        ? [...likes, userId]
                        : !liked && alreadyLiked
                            ? likes.filter((id) => id !== userId)
                            : likes
                }
            })
        })

        socket.on('post:comment-added', ({ postId, comment }: {
            postId: string
            comment: RealtimeComment
        }) => {
            updatePost(postId, (post) => {
                const comments = post.comments ?? []
                return comments.some((item) => item._id === comment._id)
                    ? post
                    : { ...post, comments: [...comments, comment] }
            })
        })

        socket.on('post:comment-deleted', ({ postId, commentId }: {
            postId: string
            commentId: string
        }) => {
            updatePost(postId, (post) => ({
                ...post,
                comments: (post.comments ?? []).filter((comment) => comment._id !== commentId)
            }))
        })

        socket.on('user:follow-updated', () => {
            void queryClient.invalidateQueries({ queryKey: ['get-all-users'] })
            void queryClient.invalidateQueries({ queryKey: ['explore-users'] })
            void queryClient.invalidateQueries({ queryKey: ['get-user'] })
        })

        socket.on('connection:updated', () => {
            void queryClient.invalidateQueries({ queryKey: ['connections'] })
            void queryClient.invalidateQueries({ queryKey: ['chat-conversations'] })
            void queryClient.invalidateQueries({ queryKey: ['chat-messages'] })
        })

        socket.on('notification:new', () => {
            void queryClient.invalidateQueries({ queryKey: ['notifications'] })
        })

        socket.on('chat:message', ({ conversationId, message }: {
            conversationId: string
            message: ChatMessage
        }) => {
            queryClient.setQueryData<RealtimeMessagesData>(
                ['chat-messages', conversationId],
                (current) => {
                    if (!current || current.messages.some((item) => item._id === message._id)) {
                        return current
                    }
                    return { ...current, messages: [...current.messages, message] }
                }
            )
            void queryClient.invalidateQueries({ queryKey: ['chat-conversations'] })
        })

        return () => {
            socket.disconnect()
            socketStore.setSocket(null)
        }
    }, [queryClient, socketStore, token])

    return (
        <RealtimeSocketContext.Provider value={socketStore}>
            {children}
        </RealtimeSocketContext.Provider>
    )
}

export default RealtimeProvider
