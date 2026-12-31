import { isAxiosError } from 'axios'
import { Bell, Check, CheckCheck, MessageCircle, UserCheck, UserPlus } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import {
    useMarkAllNotificationsRead,
    useMarkNotificationRead,
    useGetNotifications
} from '../../hooks/notificationHook'
import { useRespondToConnectionRequest } from '../../hooks/connectionHook'
import type { AppNotification } from '../../hooks/notificationHook'
import { AuthUser } from '../../utils/AuthContext'

const getNotificationText = (notification: AppNotification) => {
    const actor = notification.actor?.name || 'Someone'
    if (notification.type === 'connection_request') return `${actor} wants to connect with you.`
    if (notification.type === 'connection_accepted') return `${actor} approved your connection request.`
    return `${actor} sent you a message.`
}

const formatDate = (date: string) => new Intl.DateTimeFormat(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short'
}).format(new Date(date))

const Notifications = () => {
    const { user } = AuthUser()
    const { data, isLoading, isError } = useGetNotifications(user?._id)
    const markRead = useMarkNotificationRead()
    const markAllRead = useMarkAllNotificationsRead()
    const respondToConnection = useRespondToConnectionRequest()
    const [actionError, setActionError] = useState('')

    const approveRequest = (notification: AppNotification) => {
        if (!notification.connection) return
        setActionError('')
        respondToConnection.mutate(
            { connectionId: notification.connection, action: 'accept' },
            {
                onSuccess: () => markRead.mutate(notification._id),
                onError: (error) => {
                    const message = isAxiosError<{ message?: string }>(error)
                        ? error.response?.data?.message
                        : undefined
                    setActionError(message || 'Could not approve this connection request.')
                }
            }
        )
    }

    return (
        <section className="w-full space-y-6">
            <header className="flex flex-wrap items-end justify-between gap-4">
                <div>
                    <p className="mb-2 text-xs font-semibold uppercase tracking-[0.18em] text-violet-500">Stay in the loop</p>
                    <h1 className="text-3xl font-bold tracking-tight text-slate-900">Notifications</h1>
                    <p className="mt-2 text-sm text-slate-500">Connection requests, approvals, and new messages.</p>
                </div>
                <button
                    type="button"
                    disabled={!data?.unreadCount || markAllRead.isPending}
                    onClick={() => markAllRead.mutate()}
                    className="inline-flex items-center gap-2 rounded-xl border border-slate-100 px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:border-violet-300 hover:bg-violet-50 disabled:cursor-default disabled:opacity-50"
                >
                    <CheckCheck size={16} />
                    Mark all as read
                </button>
            </header>

            {actionError && (
                <p role="alert" className="rounded-xl border border-rose-500/20 bg-rose-500/10 p-3 text-sm text-rose-400">
                    {actionError}
                </p>
            )}
            {isLoading ? (
                <div className="rounded-2xl border border-slate-100 bg-white p-8 text-center text-sm text-slate-500">
                    Loading notifications...
                </div>
            ) : isError ? (
                <div role="alert" className="rounded-2xl border border-slate-100 bg-white p-8 text-center text-sm text-rose-400">
                    Could not load notifications. Please try again.
                </div>
            ) : data?.notifications.length ? (
                <ul className="space-y-3">
                    {data.notifications.map((notification) => {
                        const Icon = notification.type === 'chat_message'
                            ? MessageCircle
                            : notification.type === 'connection_request'
                                ? UserPlus
                                : UserCheck

                        return (
                            <li
                                key={notification._id}
                                className={`flex flex-col gap-4 rounded-2xl border p-4 shadow-sm transition sm:flex-row sm:items-center ${notification.readAt
                                    ? 'border-slate-100 bg-white'
                                    : 'border-violet-300/50 bg-violet-500/5'
                                    }`}
                            >
                                <div className="flex min-w-0 flex-1 items-start gap-3">
                                    <div className="relative flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full bg-linear-to-br from-violet-400 to-indigo-500 text-sm font-semibold text-white">
                                        {notification.actor?.avatar
                                            ? <img src={notification.actor.avatar} alt="" className="h-full w-full object-cover" />
                                            : notification.actor?.name?.[0]?.toUpperCase() || <Icon size={18} />}
                                    </div>
                                    <div className="min-w-0 flex-1">
                                        <p className="text-sm font-semibold text-slate-900">{getNotificationText(notification)}</p>
                                        {notification.preview && (
                                            <p className="mt-1 truncate text-sm text-slate-500">{notification.preview}</p>
                                        )}
                                        <time className="mt-1 block text-xs text-slate-400">{formatDate(notification.createdAt)}</time>
                                    </div>
                                    {!notification.readAt && (
                                        <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-violet-500" aria-label="Unread" />
                                    )}
                                </div>

                                <div className="flex shrink-0 flex-wrap gap-2 pl-14 sm:pl-0">
                                    {notification.type === 'connection_request' && notification.connection && (
                                        <button
                                            type="button"
                                            disabled={respondToConnection.isPending}
                                            onClick={() => approveRequest(notification)}
                                            className="inline-flex items-center gap-2 rounded-xl bg-violet-500 px-3 py-2 text-xs font-semibold text-white transition hover:brightness-110 disabled:opacity-60"
                                        >
                                            <Check size={14} /> Approve
                                        </button>
                                    )}
                                    {notification.type === 'chat_message' ? (
                                        <Link
                                            to="/chat"
                                            onClick={() => !notification.readAt && markRead.mutate(notification._id)}
                                            className="inline-flex items-center gap-2 rounded-xl bg-violet-500 px-3 py-2 text-xs font-semibold text-white transition hover:brightness-110"
                                        >
                                            <MessageCircle size={14} /> Open chat
                                        </Link>
                                    ) : notification.type === 'connection_accepted' ? (
                                        <Link
                                            to="/chat"
                                            onClick={() => !notification.readAt && markRead.mutate(notification._id)}
                                            className="inline-flex items-center gap-2 rounded-xl border border-slate-100 px-3 py-2 text-xs font-semibold text-slate-600 transition hover:bg-slate-50"
                                        >
                                            <MessageCircle size={14} /> Message
                                        </Link>
                                    ) : (
                                        <Link
                                            to="/explore"
                                            onClick={() => !notification.readAt && markRead.mutate(notification._id)}
                                            className="inline-flex items-center gap-2 rounded-xl border border-slate-100 px-3 py-2 text-xs font-semibold text-slate-600 transition hover:bg-slate-50"
                                        >
                                            View people <UserPlus size={14} />
                                        </Link>
                                    )}
                                    {!notification.readAt && (
                                        <button
                                            type="button"
                                            aria-label="Mark notification as read"
                                            disabled={markRead.isPending}
                                            onClick={() => markRead.mutate(notification._id)}
                                            className="rounded-xl border border-slate-100 p-2 text-slate-500 transition hover:bg-slate-50 disabled:opacity-50"
                                        >
                                            <Check size={16} />
                                        </button>
                                    )}
                                </div>
                            </li>
                        )
                    })}
                </ul>
            ) : (
                <div className="rounded-2xl border border-slate-100 bg-white p-10 text-center shadow-sm">
                    <Bell size={28} className="mx-auto mb-3 text-violet-400" />
                    <h2 className="font-semibold text-slate-900">You’re all caught up</h2>
                    <p className="mt-1 text-sm text-slate-500">New connection requests and messages will show up here.</p>
                </div>
            )}
        </section>
    )
}

export default Notifications
