import { ArrowUpRight, PanelRightOpen, UserCheck, UserMinus, UserPlus, Users, WandSparkles, X } from "lucide-react"
import { Link } from "react-router"
import { isAxiosError } from "axios"
import { useMemo, useState } from "react"
import { useGetAllUSers } from "../../hooks/userHook"
import {
    useGetConnections,
    useRespondToConnectionRequest,
    useSendConnectionRequest
} from "../../hooks/connectionHook"
import { useFolollowUnfollow } from "../../hooks/userHook"
import { AuthUser } from "../../utils/AuthContext"
import FeedCalendar from "../../pages/Feeds/FeedCalendar"

interface users {
    _id: string,
    name: string,
    email: string,
    bio: string,
    avatar: string,
    followers?: string[],
}

const RightSidebar = () => {
    const { token, user } = AuthUser()
    const { data } = useGetAllUSers<users>(token)
    const UsersData: users[] = Array.isArray(data) && data || []
    const {
        data: connections,
        isLoading: connectionsLoading,
        isError: connectionsError
    } = useGetConnections(user?._id)
    const sendConnectionRequest = useSendConnectionRequest()
    const respondToConnectionRequest = useRespondToConnectionRequest()
    const followUser = useFolollowUnfollow()
    const [connectionError, setConnectionError] = useState('')
    const [mobileOpen, setMobileOpen] = useState(false)

    const connectionByUser = useMemo(() => new Map(
        [
            ...(connections?.incoming ?? []),
            ...(connections?.outgoing ?? []),
            ...(connections?.connected ?? [])
        ].map((connection) => [connection.partner._id, connection])
    ), [connections])

    const showConnectionError = (error: unknown) => {
        const message = isAxiosError<{ message?: string }>(error)
            ? error.response?.data?.message
            : undefined
        setConnectionError(message || 'Could not update this connection.')
    }

    const connect = (userId: string) => {
        setConnectionError('')
        sendConnectionRequest.mutate(userId, { onError: showConnectionError })
    }

    const respond = (connectionId: string, action: 'accept' | 'decline') => {
        setConnectionError('')
        respondToConnectionRequest.mutate({ connectionId, action }, { onError: showConnectionError })
    }

    const follow = (userId: string) => {
        setConnectionError('')
        followUser.mutate(userId, { onError: showConnectionError })
    }

    return (
        <>
            <button
                type="button"
                aria-label="Open feed tools"
                aria-expanded={mobileOpen}
                aria-controls="feed-tools-drawer"
                onClick={() => setMobileOpen(true)}
                className="fixed bottom-5 right-4 z-40 flex h-12 w-12 items-center justify-center rounded-full bg-violet-600 text-white shadow-lg shadow-violet-900/20 transition hover:bg-violet-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400 focus-visible:ring-offset-2 xl:hidden"
            >
                <PanelRightOpen size={20} />
            </button>
            {mobileOpen && (
                <button
                    type="button"
                    aria-label="Close feed tools"
                    onClick={() => setMobileOpen(false)}
                    className="fixed inset-0 z-40 bg-slate-950/50 xl:hidden"
                />
            )}
            <aside
                id="feed-tools-drawer"
                aria-label="Feed tools"
                className={`fixed inset-y-0 right-0 z-50 flex w-[min(90vw,390px)] flex-col gap-4 overflow-y-auto bg-slate-50 p-4 shadow-2xl transition-transform duration-300 xl:sticky xl:top-7 xl:z-auto xl:w-auto xl:overflow-visible xl:bg-transparent xl:p-0 xl:shadow-none ${mobileOpen ? 'visible translate-x-0' : 'invisible translate-x-full xl:visible xl:translate-x-0'} xl:grid xl:grid-cols-1 xl:gap-5 xl:self-start`}
            >
                <div className="sticky top-0 z-10 -mx-4 -mt-4 flex items-center justify-between border-b border-slate-200 bg-slate-50 px-4 py-3 xl:hidden">
                    <h2 className="text-sm font-bold text-slate-800">Feed tools</h2>
                    <button
                        type="button"
                        aria-label="Close feed tools"
                        onClick={() => setMobileOpen(false)}
                        className="flex h-9 w-9 items-center justify-center rounded-full text-slate-500 transition hover:bg-white hover:text-slate-800"
                    >
                        <X size={19} />
                    </button>
                </div>

                {/* DISCOVER PEOPLE */}
                <div className="rounded-2xl border border-slate-100 bg-white p-4 shadow-sm xl:col-span-1">
                    <div className="mb-4 flex items-center justify-between">
                        <h3 className="text-sm font-bold">People to discover</h3>
                        <Users size={18} className="text-violet-500" />
                    </div>

                    {UsersData.length > 0 ? UsersData.map((person, index) => {
                        const connection = connectionByUser.get(person._id)
                        const isFollowing = Boolean(user?._id && person.followers?.includes(user._id))
                        const label = connection?.status === 'accepted'
                            ? 'Connected'
                            : connection?.direction === 'incoming'
                                ? 'Request received'
                                : connection?.direction === 'outgoing'
                                    ? 'Request sent'
                                    : 'Connect'

                        return (
                            <div key={person._id} className={`mb-4 rounded-xl border border-slate-100 p-3 last:mb-0 ${index >= 3 ? 'hidden xl:block' : ''}`}>
                                <div className="flex min-w-0 items-center gap-3">
                                <div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-linear-to-br from-violet-400 to-indigo-500 text-xs font-bold text-white">
                                    {person.avatar
                                        ? <img src={person.avatar} alt="" className="h-full w-full object-cover" />
                                        : person.name?.[0]?.toUpperCase() || 'U'}
                                </div>

                                <div className="min-w-0 flex-1">
                                    <p className="truncate text-xs font-bold">{person.name}</p>
                                    <p className="text-[10px] text-slate-400">
                                        {person.followers?.length ?? 0} followers
                                    </p>
                                </div>
                                </div>

                                <div className="mt-3 grid grid-cols-2 gap-2">
                                    <button
                                        type="button"
                                        aria-label={isFollowing ? `Unfollow ${person.name}` : `Follow ${person.name}`}
                                        title={isFollowing ? 'Click to unfollow' : 'Click to follow'}
                                        disabled={followUser.isPending}
                                        onClick={() => follow(person._id)}
                                        className={`group inline-flex min-h-9 min-w-0 items-center justify-center gap-1.5 rounded-lg border px-2 py-2 text-[10px] font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400 focus-visible:ring-offset-1 disabled:opacity-60 ${isFollowing
                                            ? 'border-transparent bg-violet-50 text-violet-700 hover:bg-rose-50 hover:text-rose-700'
                                            : 'border-slate-200 bg-white text-slate-600 hover:border-violet-300 hover:bg-violet-50 hover:text-violet-700'
                                            }`}
                                    >
                                        {isFollowing ? (
                                            <>
                                                <UserCheck size={13} className="group-hover:hidden" />
                                                <UserMinus size={13} className="hidden group-hover:block" />
                                                <span className="group-hover:hidden">Following</span>
                                                <span className="hidden group-hover:inline">Unfollow</span>
                                            </>
                                        ) : (
                                            <>
                                                <UserPlus size={13} />
                                                Follow
                                            </>
                                        )}
                                    </button>
                                    {connection?.status === 'pending' && connection.direction === 'incoming' ? (
                                        <button
                                            type="button"
                                            disabled={respondToConnectionRequest.isPending}
                                            onClick={() => respond(connection._id, 'accept')}
                                            className="inline-flex min-w-0 items-center justify-center gap-1.5 rounded-lg bg-violet-500 px-2 py-2 text-[10px] font-semibold text-white transition hover:brightness-110 disabled:opacity-60"
                                        >
                                            <UserCheck size={13} />
                                            Approve
                                        </button>
                                    ) : (
                                        <button
                                            type="button"
                                            disabled={connectionsLoading || connectionsError || Boolean(connection) || sendConnectionRequest.isPending}
                                            onClick={() => connect(person._id)}
                                            className={`inline-flex min-w-0 items-center justify-center gap-1.5 rounded-lg px-2 py-2 text-[10px] font-semibold transition disabled:cursor-default disabled:opacity-70 ${connection?.status === 'accepted'
                                                ? 'bg-emerald-500/10 text-emerald-600'
                                                : connection?.direction === 'outgoing'
                                                    ? 'bg-slate-100 text-slate-500'
                                                    : 'bg-violet-500 text-white hover:brightness-110'
                                                }`}
                                        >
                                            {connection?.status === 'accepted' ? <UserCheck size={13} /> : <UserPlus size={13} />}
                                            {label}
                                        </button>
                                    )}
                                </div>
                            </div>
                        )
                    }) :
                        <p className="text-muted">Invite friends to grow your community.</p>
                    }
                    {connectionsError && <p role="alert" className="mb-3 text-xs text-rose-400">Could not load connection status.</p>}
                    {connectionError && <p role="alert" className="mb-3 text-xs text-rose-400">{connectionError}</p>}

                    <Link to={'/explore'} onClick={() => setMobileOpen(false)} className="text-xs font-semibold text-violet-600 flex items-center gap-2">
                        Discover more <ArrowUpRight size={15} />
                    </Link>
                </div>

                {(connections?.incoming.length ?? 0) > 0 && (
                    <section className="rounded-2xl border border-slate-100 bg-white p-4 shadow-sm xl:col-span-1" aria-label="Connection requests">
                        <h3 className="mb-4 text-sm font-bold text-slate-900">Connection requests</h3>
                        <ul className="space-y-4">
                            {connections?.incoming.map((request) => (
                                <li key={request._id} className="flex items-center gap-3">
                                    <div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-violet-500 text-xs font-semibold text-white">
                                        {request.partner.avatar
                                            ? <img src={request.partner.avatar} alt="" className="h-full w-full object-cover" />
                                            : request.partner.name?.[0]?.toUpperCase() || 'U'}
                                    </div>
                                    <span className="min-w-0 flex-1 truncate text-xs font-semibold text-slate-700">
                                        {request.partner.name}
                                    </span>
                                    <button
                                        type="button"
                                        disabled={respondToConnectionRequest.isPending}
                                        onClick={() => respond(request._id, 'accept')}
                                        className="rounded-lg bg-violet-500 px-2.5 py-2 text-[10px] font-semibold text-white disabled:opacity-60"
                                    >
                                        Approve
                                    </button>
                                    <button
                                        type="button"
                                        disabled={respondToConnectionRequest.isPending}
                                        onClick={() => respond(request._id, 'decline')}
                                        className="rounded-lg border border-slate-100 px-2.5 py-2 text-[10px] font-semibold text-slate-500 disabled:opacity-60"
                                    >
                                        Decline
                                    </button>
                                </li>
                            ))}
                        </ul>
                    </section>
                )}

                <div className="xl:col-span-1">
                    <FeedCalendar />
                </div>

                {/* NOVA AI CARD */}
                <div className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
                    <div className="w-10 h-10 bg-violet-50 text-violet-600 rounded-xl flex items-center justify-center mb-5">
                        <WandSparkles size={22} />
                    </div>

                    <h3 className="font-bold text-base text-slate-900 mb-3">
                        Meet Nova, your AI copilot
                    </h3>

                    <p className="text-xs leading-6 text-slate-500 mb-5">
                        From your next viral caption to fresh creative ideas.
                    </p>

                    <Link
                        to={'/ai-studio'}
                        className="bg-violet-500 text-white px-4 py-3 rounded-xl text-xs font-bold flex items-center gap-2 transition hover:brightness-110"
                    >
                        Explore AI Studio <ArrowUpRight size={16} />
                    </Link>
                </div>


                <div className="text-center text-[10px] text-slate-400 py-2">
                    SocialAI · Made for creators ✦
                </div>
            </aside>
        </>
    )
}

export default RightSidebar