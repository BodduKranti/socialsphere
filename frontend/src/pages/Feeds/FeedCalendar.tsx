import { ChevronLeft, ChevronRight, Clock3, Trash2 } from 'lucide-react'
import { useMemo, useState } from 'react'
import { type ScheduledPost, useDeletePost, useGetScheduledPosts } from '../../hooks/userPosthook'
import { getIstDateKey, IST_TIME_ZONE_NAME } from '../../utils/istTime'

const FeedCalendar = () => {
    const now = new Date()
    const todayKey = getIstDateKey(now)
    const [month, setMonth] = useState(() => {
        const [year, monthNumber] = todayKey.split('-').map(Number)
        return new Date(Date.UTC(year, monthNumber - 1, 1, 12))
    })
    const [selectedDate, setSelectedDate] = useState(todayKey)
    const [cancelError, setCancelError] = useState('')
    const { data, isLoading, isError } = useGetScheduledPosts()
    const deletePost = useDeletePost()

    const posts: ScheduledPost[] = data?.posts ?? []
    const monthName = new Intl.DateTimeFormat(undefined, {
        month: 'long',
        year: 'numeric',
        timeZone: IST_TIME_ZONE_NAME
    }).format(month)

    const dayCells = useMemo(() => {
        const firstWeekday = new Date(Date.UTC(month.getUTCFullYear(), month.getUTCMonth(), 1)).getUTCDay()
        const daysInMonth = new Date(Date.UTC(month.getUTCFullYear(), month.getUTCMonth() + 1, 0)).getUTCDate()
        const cellCount = Math.ceil((firstWeekday + daysInMonth) / 7) * 7

        return Array.from({ length: cellCount }, (_, index) => {
            const day = index - firstWeekday + 1
            return day > 0 && day <= daysInMonth ? day : null
        })
    }, [month])

    const scheduledDates = new Set(posts.map((post) => getIstDateKey(new Date(post.scheduledAt))))
    const selectedPosts = posts.filter((post) => getIstDateKey(new Date(post.scheduledAt)) === selectedDate)
    const selectedLabel = new Intl.DateTimeFormat(undefined, {
        month: 'short',
        day: 'numeric',
        timeZone: IST_TIME_ZONE_NAME
    }).format(new Date(`${selectedDate}T12:00:00Z`))

    const changeMonth = (difference: number) => {
        const nextMonth = new Date(Date.UTC(month.getUTCFullYear(), month.getUTCMonth() + difference, 1, 12))
        setMonth(nextMonth)
        setSelectedDate(getIstDateKey(nextMonth))
    }

    return (
        <section className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm" aria-label="Feed calendar">
            <div className="mb-4 flex items-center justify-between">
                <div>
                    <h3 className="text-sm font-bold text-slate-900">Content calendar</h3>
                    <p className="mt-1 text-[10px] text-slate-500">All times IST</p>
                </div>
                <div className="flex items-center gap-1">
                    <button
                        type="button"
                        aria-label="Previous month"
                        onClick={() => changeMonth(-1)}
                        className="rounded-lg p-1.5 text-slate-500 transition hover:bg-slate-50"
                    >
                        <ChevronLeft size={17} />
                    </button>
                    <button
                        type="button"
                        aria-label="Next month"
                        onClick={() => changeMonth(1)}
                        className="rounded-lg p-1.5 text-slate-500 transition hover:bg-slate-50"
                    >
                        <ChevronRight size={17} />
                    </button>
                </div>
            </div>

            <div className="mb-3 text-center text-xs font-semibold text-slate-700">{monthName}</div>
            <div className="grid grid-cols-7 gap-y-1 text-center">
                {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((day, index) => (
                    <span key={`${day}-${index}`} className="pb-2 text-[10px] font-medium text-slate-400">{day}</span>
                ))}
                {dayCells.map((day, index) => {
                    if (!day) return <span key={`empty-${index}`} />

                    const date = new Date(Date.UTC(month.getUTCFullYear(), month.getUTCMonth(), day, 12))
                    const dateKey = getIstDateKey(date)
                    const isToday = dateKey === todayKey
                    const isSelected = dateKey === selectedDate

                    return (
                        <button
                            key={dateKey}
                            type="button"
                            aria-label={`${dateKey}${scheduledDates.has(dateKey) ? ', scheduled post' : ''}`}
                            aria-pressed={isSelected}
                            onClick={() => setSelectedDate(dateKey)}
                            className={`relative mx-auto flex h-8 w-8 items-center justify-center rounded-full text-xs transition
                                ${isSelected
                                    ? 'bg-violet-500 font-semibold text-white'
                                    : isToday
                                        ? 'border border-violet-500 text-violet-600'
                                        : 'text-slate-600 hover:bg-slate-50'}`}
                        >
                            {day}
                            {scheduledDates.has(dateKey) && (
                                <span className={`absolute bottom-1 h-1 w-1 rounded-full ${isSelected ? 'bg-white' : 'bg-violet-500'}`} />
                            )}
                        </button>
                    )
                })}
            </div>

            <div className="mt-4 border-t border-slate-100 pt-4">
                <p className="mb-3 text-xs font-semibold text-slate-700">Scheduled for {selectedLabel}</p>
                {isLoading ? (
                    <p className="text-xs text-slate-500">Loading scheduled posts...</p>
                ) : isError ? (
                    <p className="text-xs text-rose-400">Could not load scheduled posts.</p>
                ) : selectedPosts.length ? (
                    <ul className="space-y-3">
                        {selectedPosts.map((post) => (
                            <li key={post._id} className="flex items-start gap-2">
                                <Clock3 size={14} className="mt-0.5 shrink-0 text-violet-500" />
                                <div className="min-w-0 flex-1">
                                    <p className="truncate text-xs text-slate-600">{post.text || 'Media post'}</p>
                                    <p className="mt-1 text-[10px] text-slate-400">
                                        {new Intl.DateTimeFormat(undefined, {
                                            hour: '2-digit',
                                            minute: '2-digit',
                                            timeZone: IST_TIME_ZONE_NAME
                                        }).format(new Date(post.scheduledAt))}
                                    </p>
                                </div>
                                <button
                                    type="button"
                                    aria-label="Cancel scheduled post"
                                    disabled={deletePost.isPending}
                                    onClick={() => {
                                        setCancelError('')
                                        deletePost.mutate(post._id, {
                                            onError: () => setCancelError('Could not cancel this scheduled post.')
                                        })
                                    }}
                                    className="rounded-md p-1 text-slate-400 transition hover:text-rose-400 disabled:opacity-50"
                                >
                                    <Trash2 size={14} />
                                </button>
                            </li>
                        ))}
                    </ul>
                ) : (
                    <p className="text-xs text-slate-500">No posts scheduled for this day.</p>
                )}
                {cancelError && <p role="alert" className="mt-2 text-xs text-rose-400">{cancelError}</p>}
            </div>
        </section>
    )
}

export default FeedCalendar
