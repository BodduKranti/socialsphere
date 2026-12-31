import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import * as services from '../services/ApiRequest'
import { Routes } from '../types'

export interface ChatUser {
    _id: string
    name: string
    email?: string
    avatar?: string
    following?: string[]
    followers?: string[]
}

export interface ChatAttachment {
    url: string
    filename: string
    mimeType: string
    size: number
    resource_type: 'image' | 'video' | 'raw'
}

export interface ChatMessage {
    _id: string
    sender: ChatUser | string
    text: string
    attachments: ChatAttachment[]
    createdAt: string
}

export interface ChatConversation {
    _id: string
    partner: ChatUser
    lastMessage?: ChatMessage | null
    updatedAt: string
}

interface ConversationsResponse {
    conversations: ChatConversation[]
}

interface MessagesResponse {
    messages: ChatMessage[]
}

interface OpenConversationResponse {
    conversationId: string
}

interface SendMessageResponse {
    conversationId: string
    message: ChatMessage
}

export const useGetConversations = () => useQuery({
    queryKey: ['chat-conversations'],
    queryFn: () => services.fetchRequest<ConversationsResponse>(Routes.CHAT_CONVERSATIONS)
})

export const useGetChatMessages = (conversationId: string | null) => useQuery({
    queryKey: ['chat-messages', conversationId],
    queryFn: () => services.fetchRequest<MessagesResponse>(
        `${Routes.CHAT_CONVERSATIONS}/${conversationId}/messages`
    ),
    enabled: Boolean(conversationId)
})

export const useOpenConversation = () => {
    const queryClient = useQueryClient()
    return useMutation({
        mutationKey: ['open-chat-conversation'],
        mutationFn: (partnerId: string) => services.createRequest<OpenConversationResponse>(
            `${Routes.CHAT_CONVERSATIONS}/${partnerId}/open`,
            {}
        ),
        onSuccess: () => {
            void queryClient.invalidateQueries({ queryKey: ['chat-conversations'] })
        }
    })
}

export const useSendChatMessage = () => {
    const queryClient = useQueryClient()
    return useMutation({
        mutationKey: ['send-chat-message'],
        mutationFn: ({ conversationId, formData }: { conversationId: string; formData: FormData }) => (
            services.createformRequest<SendMessageResponse>(
                `${Routes.CHAT_CONVERSATIONS}/${conversationId}/messages`,
                formData
            )
        ),
        onSuccess: (response, variables) => {
            queryClient.setQueryData<MessagesResponse>(
                ['chat-messages', variables.conversationId],
                (current) => {
                    const messages = current?.messages ?? []
                    if (messages.some((message) => message._id === response.message._id)) {
                        return current
                    }
                    return { messages: [...messages, response.message] }
                }
            )
            void queryClient.invalidateQueries({ queryKey: ['chat-conversations'] })
        }
    })
}
