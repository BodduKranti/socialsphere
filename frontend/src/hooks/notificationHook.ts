import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { fetchRequest, updateRequest } from '../services/ApiRequest'
import { Routes } from '../types'

export type NotificationType = 'connection_request' | 'connection_accepted' | 'chat_message'

export interface AppNotification {
    _id: string
    type: NotificationType
    actor: {
        _id: string
        name: string
        avatar?: string
    } | null
    connection?: string
    conversation?: string
    message?: string
    preview?: string
    readAt: string | null
    createdAt: string
}

export interface NotificationsResponse {
    notifications: AppNotification[]
    unreadCount: number
}

export const useGetNotifications = (userId?: string) => useQuery({
    queryKey: ['notifications', userId],
    queryFn: () => fetchRequest<NotificationsResponse>(Routes.NOTIFICATIONS),
    enabled: Boolean(userId),
    refetchInterval: 30_000
})

export const useMarkNotificationRead = () => {
    const queryClient = useQueryClient()
    return useMutation({
        mutationKey: ['mark-notification-read'],
        mutationFn: (notificationId: string) => updateRequest(
            `${Routes.NOTIFICATIONS}/${notificationId}/read`,
            {}
        ),
        onSuccess: () => {
            void queryClient.invalidateQueries({ queryKey: ['notifications'] })
        }
    })
}

export const useMarkAllNotificationsRead = () => {
    const queryClient = useQueryClient()
    return useMutation({
        mutationKey: ['mark-all-notifications-read'],
        mutationFn: () => updateRequest(`${Routes.NOTIFICATIONS}/read-all`, {}),
        onSuccess: () => {
            void queryClient.invalidateQueries({ queryKey: ['notifications'] })
        }
    })
}
