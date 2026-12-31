import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import * as services from "../services/ApiRequest"
import { Routes } from "../types"

export interface PostMedia {
    url: string
    public_id: string
    resource_type: 'image' | 'video'
}

export interface PostAuthor {
    _id: string
    name?: string
    username?: string
    avatar?: string
}

export interface PostComment {
    _id: string
    author: string | PostAuthor | null
    text: string
    createdAt?: string
}

export interface FeedPost {
    _id: string
    author: string | PostAuthor | null
    text?: string
    createdAt: string
    media: PostMedia[]
    likes: string[]
    comments: PostComment[]
    status?: 'scheduled' | 'published'
}

export interface ScheduledPost {
    _id: string
    text?: string
    scheduledAt: string
    media?: PostMedia[]
}

interface PostsResponse {
    posts: FeedPost[]
    page: number
    hasMore: boolean
    total?: number
}

interface CreatePostResponse {
    post: FeedPost
    message?: string
    reviewId?: string
}

export const useCreatePost = () => {
    const queryClient = useQueryClient()

    return useMutation({
        mutationKey: ['create-post'],
        mutationFn: (payload: FormData) => services.createformRequest<CreatePostResponse>(
            Routes.CREATE_POST,
            payload
        ),
        onSuccess: () => {
            queryClient.invalidateQueries({
                queryKey: ['get-all-posts']
            })
            void queryClient.invalidateQueries({ queryKey: ['scheduled-posts'] })
        }
    })
}

//POST
export const getPosts = async (
    page: number,
    limit: number = 10
): Promise<PostsResponse> => {

    const response = await services.fetchRequest<PostsResponse>(Routes.GET_POST, {
        params: {
            page,
            limit
        },
        withCredentials: true
    })

    return response
}

export const useGetPosts = () => {
    // return useQuery({
    //     queryKey: ['get-all-posts'],
    //     queryFn: () => services.fetchRequest(Routes.GET_POST)
    // })

    return useInfiniteQuery({
        queryKey: ['get-all-posts'],

        queryFn: ({ pageParam }) => {
            return getPosts(pageParam, 10)
        },

        initialPageParam: 1,

        getNextPageParam: (lastPage) => {

            if (!lastPage.hasMore) {
                return undefined
            }

            return lastPage.page + 1
        }
    })
}


export const useDeletePost = () => {
    const queryClient = useQueryClient()
    return useMutation({
        mutationKey: ['delete-fun'],
        mutationFn: (id: string) => services.deleteRequest(Routes.DELETE_POST_OR_MEDIA + id),
        onSuccess: () => {
            queryClient.invalidateQueries({
                queryKey: ['get-all-posts']
            })
            void queryClient.invalidateQueries({ queryKey: ['scheduled-posts'] })
        }


    })
}

export const useTogglePostLike = () => {
    const queryClient = useQueryClient()
    return useMutation({
        mutationKey: ['toggle-post-like'],
        mutationFn: (postId: string) => services.createRequest(
            `${Routes.GET_POST_BY_ID}${postId}/like`,
            {}
        ),
        onSuccess: () => {
            void queryClient.invalidateQueries({ queryKey: ['get-all-posts'] })
        }
    })
}

export const useCreatePostComment = () => {
    const queryClient = useQueryClient()
    return useMutation<{ reviewId?: string }, Error, { postId: string; text: string }>({
        mutationKey: ['create-post-comment'],
        mutationFn: ({ postId, text }) => services.createRequest<{ reviewId?: string }>(
            `${Routes.GET_POST_BY_ID}${postId}/comments`,
            { text }
        ),
        onSuccess: () => {
            void queryClient.invalidateQueries({ queryKey: ['get-all-posts'] })
        }
    })
}

export const useGetScheduledPosts = () => useQuery({
    queryKey: ['scheduled-posts'],
    queryFn: () => services.fetchRequest<{ posts: ScheduledPost[] }>(
        `${Routes.DELETE_POST_OR_MEDIA}scheduled`
    )
})