import { Bell, Check, MessageCircle, UserCheck, UserPlus } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { useGetNotifications, useMarkNotificationRead, type AppNotification } from '../../hooks/notificationHook'
import { AuthUser } from '../../utils/AuthContext'

const getSummary = (notification: AppNotification) => {
    const name = notification.actor?.name || 'Someone'
    if (notification.type === 'connection_request') return `${name} sent a connection request`
    if (notification.type === 'connection_accepted') return `${name} approved your request`
    return `${name} sent you a message`
}

const NotificationsBell = () => {
    const { user } = AuthUser()
    const { data, isLoading, isError } = useGetNotifications(user?._id)
    const markRead = useMarkNotificationRead()
    const [open, setOpen] = useState(false)
    const containerRef = useRef<HTMLDivElement>(null)

    useEffect(() => {
        if (!open) return
        const closeOnOutsideClick = (event: PointerEvent) => {
            if (event.target instanceof Node && !containerRef.current?.contains(event.target)) {
                setOpen(false)
            }
        }
        const closeOnEscape = (event: KeyboardEvent) => {
            if (event.key === 'Escape') setOpen(false)
        }
        document.addEventListener('pointerdown', closeOnOutsideClick)
        document.addEventListener('keydown', closeOnEscape)
        return () => {
            document.removeEventListener('pointerdown', closeOnOutsideClick)
            document.removeEventListener('keydown', closeOnEscape)
        }
    }, [open])

    const notifications = data?.notifications.slice(0, 5) ?? []

    return (
        <div className="relative" ref={containerRef}>
            <button
                type="button"
                aria-label={`Notifications${data?.unreadCount ? `, ${data.unreadCount} unread` : ''}`}
                aria-haspopup="dialog"
                aria-expanded={open}
                onClick={() => setOpen((value) => !value)}
                className="relative flex h-10 w-10 items-center justify-center rounded-full border border-slate-100 text-slate-500 transition hover:border-violet-300 hover:bg-violet-50 hover:text-violet-600"
            >
                <Bell size={18} />
                {!!data?.unreadCount && (
                    <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white">
                        {data.unreadCount > 99 ? '99+' : data.unreadCount}
                    </span>
                )}
            </button>

            {open && (
                <section
                    role="dialog"
                    aria-label="Recent notifications"
                    className="absolute right-0 top-full z-50 mt-3 w-[min(22rem,calc(100vw-2rem))] overflow-hidden rounded-2xl border border-violet-400/30 bg-white shadow-2xl"
                >
                    <header className="flex items-center justify-between border-b border-violet-400/25 px-4 py-3">
                        <div>
                            <h2 className="text-sm font-semibold text-slate-900">Notifications</h2>
                            <p className="text-xs text-slate-500">
                                {data?.unreadCount ?? 0} unread
                            </p>
                        </div>
                        <Link
                            to="/notifications"
                            onClick={() => setOpen(false)}
                            className="text-xs font-semibold text-violet-600 hover:underline"
                        >
                            View all
                        </Link>
                    </header>

                    {isLoading ? (
                        <p className="px-4 py-6 text-center text-sm text-slate-500">Loading...</p>
                    ) : isError ? (
                        <p role="alert" className="px-4 py-6 text-center text-sm text-rose-400">Could not load notifications.</p>
                    ) : notifications.length ? (
                        <ul className="max-h-96 divide-y divide-violet-400/20 overflow-y-auto">
                            {notifications.map((notification) => {
                                const Icon = notification.type === 'chat_message'
                                    ? MessageCircle
                                    : notification.type === 'connection_request'
                                        ? UserPlus
                                        : UserCheck
                                return (
                                    <li key={notification._id}>
                                        <Link
                                            to="/notifications"
                                            onClick={() => {
                                                setOpen(false)
                                                if (!notification.readAt) markRead.mutate(notification._id)
                                            }}
                                            className={`flex items-start gap-3 px-4 py-3 transition hover:bg-slate-50 ${notification.readAt ? '' : 'bg-violet-500/5'}`}
                                        >
                                            <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-violet-50 text-violet-600">
                                                {notification.actor?.avatar
                                                    ? <img src={notification.actor.avatar} alt="" className="h-full w-full object-cover" />
                                                    : <Icon size={16} />}
                                            </span>
                                            <span className="min-w-0 flex-1">
                                                <span className="block text-xs font-medium leading-5 text-slate-700">{getSummary(notification)}</span>
                                                {notification.preview && (
                                                    <span className="mt-0.5 block truncate text-xs text-slate-500">{notification.preview}</span>
                                                )}
                                            </span>
                                            {!notification.readAt && <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-violet-500" />}
                                        </Link>
                                    </li>
                                )
                            })}
                        </ul>
                    ) : (
                        <div className="px-4 py-8 text-center">
                            <Check size={20} className="mx-auto mb-2 text-emerald-500" />
                            <p className="text-sm font-medium text-slate-700">You’re all caught up</p>
                            <p className="mt-1 text-xs text-slate-500">New requests and messages will show here.</p>
                        </div>
                    )}
                </section>
            )}
        </div>
    )
}

export default NotificationsBell
