import { useState } from 'react'
import { isAxiosError } from 'axios'
import { Compass, UserRoundPlus, Users } from 'lucide-react'
import { AuthUser } from '../../utils/AuthContext'
import {
    useGetExploreUsers,
    useFolollowUnfollow,
    type ExploreUsersResponse
} from '../../hooks/userHook'
import {
    useGetConnections,
    useRespondToConnectionRequest,
    useSendConnectionRequest,
    type ConnectionItem
} from '../../hooks/connectionHook'

interface ExploreUser {
    _id: string
    name: string
    bio?: string
    avatar?: string
    followersCount: number
    isFollowing: boolean
}

const Explore = () => {
    const { user, token } = AuthUser()
    const [page, setPage] = useState(1)
    const [actionError, setActionError] = useState('')
    const { data, isLoading, isError } = useGetExploreUsers<ExploreUser>(page, token)
    const { data: connections, isLoading: connectionsLoading, isError: connectionsError } = useGetConnections(user?._id)
    const followUser = useFolollowUnfollow()
    const sendConnectionRequest = useSendConnectionRequest()
    const respondToConnectionRequest = useRespondToConnectionRequest()

    const connectionByUser = new Map<string, ConnectionItem>(
        [
            ...(connections?.incoming ?? []),
            ...(connections?.outgoing ?? []),
            ...(connections?.connected ?? [])
        ].map((connection) => [connection.partner._id, connection])
    )

    const showActionError = (error: unknown) => {
        const message = isAxiosError<{ message?: string }>(error)
            ? error.response?.data?.message
            : undefined
        setActionError(message || 'Could not update this user.')
    }

    const follow = (userId: string) => {
        setActionError('')
        followUser.mutate(userId, { onError: showActionError })
    }

    const connect = (userId: string) => {
        setActionError('')
        sendConnectionRequest.mutate(userId, { onError: showActionError })
    }

    const respond = (connectionId: string) => {
        setActionError('')
        respondToConnectionRequest.mutate(
            { connectionId, action: 'accept' },
            { onError: showActionError }
        )
    }

    const response = data as ExploreUsersResponse<ExploreUser> | undefined

    return (
        <section className="w-full space-y-6">
            <header className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm sm:p-8">
                <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-violet-50 text-violet-600">
                    <Compass size={22} />
                </div>
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-violet-500">Community</p>
                <h1 className="mt-1 text-3xl font-bold tracking-tight text-slate-900">Explore people</h1>
                <p className="mt-2 text-sm text-slate-500">
                    Find creators, follow their updates, and connect to unlock chat.
                </p>
            </header>

            {actionError && <p role="alert" className="rounded-xl border border-rose-500/20 bg-rose-500/10 p-3 text-sm text-rose-400">{actionError}</p>}
            {connectionsError && <p role="alert" className="text-sm text-rose-400">Could not load connection status.</p>}

            {isLoading ? (
                <div className="rounded-2xl border border-slate-100 bg-white p-8 text-center text-sm text-slate-500">Loading people...</div>
            ) : isError ? (
                <div role="alert" className="rounded-2xl border border-slate-100 bg-white p-8 text-center text-sm text-rose-400">Could not load people. Please try again.</div>
            ) : response?.users.length ? (
                <>
                    <div className="grid grid-cols-1 gap-4 md:grid-cols-3 xl:grid-cols-5">
                        {response.users.map((person) => {
                            const connection = connectionByUser.get(person._id)
                            const isIncoming = connection?.status === 'pending' && connection.direction === 'incoming'
                            const connectionLabel = connection?.status === 'accepted'
                                ? 'Connected'
                                : isIncoming
                                    ? 'Approve request'
                                    : connection?.direction === 'outgoing'
                                        ? 'Request sent'
                                        : 'Connect'

                            return (
                                <article key={person._id} className="flex flex-col rounded-2xl border border-slate-100 bg-white p-4 shadow-sm">
                                    <div className="flex items-center gap-3">
                                        <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-linear-to-br from-violet-400 to-indigo-500 text-sm font-bold text-white">
                                            {person.avatar
                                                ? <img src={person.avatar} alt="" className="h-full w-full object-cover" />
                                                : person.name?.[0]?.toUpperCase() || 'U'}
                                        </div>
                                        <div className="min-w-0">
                                            <h2 className="truncate font-semibold text-slate-900">{person.name}</h2>
                                            <p className="text-xs text-slate-500">{person.followersCount} followers</p>
                                        </div>
                                    </div>
                                    <p className="mt-2 line-clamp-2 text-sm leading-5 text-slate-500">
                                        {person.bio || 'No bio added yet.'}
                                    </p>
                                    <div className="mt-3 flex justify-center gap-2">
                                        <button
                                            type="button"
                                            disabled={followUser.isPending}
                                            onClick={() => follow(person._id)}
                                            className="inline-flex w-1/2 min-w-0 max-w-[140px] items-center justify-center gap-1.5 rounded-lg border border-slate-100 px-2 py-1.5 text-xs font-semibold text-slate-600 disabled:opacity-60"
                                        >
                                            <Users size={14} className="shrink-0" />
                                            <span className="truncate">{person.isFollowing ? 'Following' : 'Follow'}</span>
                                        </button>
                                        <button
                                            type="button"
                                            disabled={connectionsLoading || connectionsError || Boolean(connection && !isIncoming) || sendConnectionRequest.isPending || respondToConnectionRequest.isPending}
                                            onClick={() => isIncoming ? respond(connection._id) : connect(person._id)}
                                            className="inline-flex w-1/2 min-w-0 max-w-[140px] items-center justify-center gap-1.5 rounded-lg bg-violet-500 px-2 py-1.5 text-xs font-semibold text-white disabled:cursor-default disabled:opacity-60"
                                        >
                                            <UserRoundPlus size={14} className="shrink-0" />
                                            <span className="truncate">{connectionLabel}</span>
                                        </button>
                                    </div>
                                </article>
                            )
                        })}
                    </div>

                    <nav aria-label="Explore pages" className="flex items-center justify-between rounded-2xl border border-slate-100 bg-white p-4">
                        <button
                            type="button"
                            disabled={page <= 1}
                            onClick={() => setPage((current) => Math.max(1, current - 1))}
                            className="rounded-xl border border-slate-100 px-4 py-2 text-sm font-medium text-slate-600 disabled:opacity-40"
                        >
                            Previous
                        </button>
                        <span className="text-sm text-slate-500">
                            Page {response.page} · {response.total} people
                        </span>
                        <button
                            type="button"
                            disabled={!response.hasMore}
                            onClick={() => setPage((current) => current + 1)}
                            className="rounded-xl border border-slate-100 px-4 py-2 text-sm font-medium text-slate-600 disabled:opacity-40"
                        >
                            Next
                        </button>
                    </nav>
                </>
            ) : (
                <div className="rounded-2xl border border-slate-100 bg-white p-10 text-center text-sm text-slate-500">
                    No other users have joined yet.
                </div>
            )}
        </section>
    )
}

export default Explore
