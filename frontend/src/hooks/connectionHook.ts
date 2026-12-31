import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import * as services from '../services/ApiRequest'
import { Routes } from '../types'
import type { ChatUser } from './chatHook'

export interface ConnectionItem {
    _id: string
    partner: ChatUser
    status: 'pending' | 'accepted'
    direction: 'incoming' | 'outgoing'
}

export interface ConnectionsResponse {
    incoming: ConnectionItem[]
    outgoing: ConnectionItem[]
    connected: ConnectionItem[]
}

const invalidateConnections = (queryClient: ReturnType<typeof useQueryClient>) => {
    void queryClient.invalidateQueries({ queryKey: ['connections'] })
    void queryClient.invalidateQueries({ queryKey: ['chat-conversations'] })
    void queryClient.invalidateQueries({ queryKey: ['chat-messages'] })
}

export const useGetConnections = (userId?: string) => useQuery({
    queryKey: ['connections', userId],
    queryFn: () => services.fetchRequest<ConnectionsResponse>(Routes.CONNECTIONS),
    enabled: Boolean(userId)
})

export const useSendConnectionRequest = () => {
    const queryClient = useQueryClient()

    return useMutation({
        mutationKey: ['send-connection-request'],
        mutationFn: (userId: string) => services.createRequest(
            `${Routes.CONNECTIONS}/requests/${userId}`,
            {}
        ),
        onSettled: () => invalidateConnections(queryClient)
    })
}

export const useRespondToConnectionRequest = () => {
    const queryClient = useQueryClient()

    return useMutation({
        mutationKey: ['respond-to-connection-request'],
        mutationFn: ({ connectionId, action }: { connectionId: string; action: 'accept' | 'decline' }) => (
            services.createRequest(
                `${Routes.CONNECTIONS}/${connectionId}/${action}`,
                {}
            )
        ),
        onSettled: () => invalidateConnections(queryClient)
    })
}
