import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { isAxiosError } from 'axios'
import { ShieldAlert, Trash2, UserCheck } from 'lucide-react'
import { useState } from 'react'
import * as services from '../../services/ApiRequest'
import { Routes } from '../../types'

interface ReviewItem {
    _id: string
    contentType: 'post' | 'comment'
    author: { name: string; email: string; avatar?: string }
    post?: { _id: string; text?: string } | null
    text: string
    media: { url: string; resource_type: 'image' | 'video' }[]
    reason: string
    confidence: number
    createdAt: string
}

const ModerationQueue = () => {
    const queryClient = useQueryClient()
    const [errorMessage, setErrorMessage] = useState('')
    const { data, isLoading, isError, error } = useQuery({
        queryKey: ['moderation-reviews'],
        queryFn: () => services.fetchRequest<{ reviews: ReviewItem[] }>(Routes.MODERATION_REVIEWS)
    })
    const resolveReview = useMutation({
        mutationFn: ({ id, decision }: { id: string; decision: 'approve' | 'reject' }) =>
            services.patchRequest(`${Routes.MODERATION_REVIEWS}/${id}`, { decision }),
        onSuccess: () => {
            setErrorMessage('')
            void queryClient.invalidateQueries({ queryKey: ['moderation-reviews'] })
        },
        onError: (requestError: unknown) => {
            setErrorMessage(isAxiosError<{ message?: string }>(requestError)
                ? requestError.response?.data?.message || 'Could not resolve this review.'
                : 'Could not resolve this review.')
        }
    })
    const status = isAxiosError(error) ? error.response?.status : undefined

    return (
        <section className="w-full space-y-6">
            <header className="rounded-3xl border border-slate-100 bg-white p-7 shadow-sm sm:p-9">
                <div className="mb-4 inline-flex rounded-2xl bg-violet-50 p-3 text-violet-600">
                    <ShieldAlert size={23} />
                </div>
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-violet-500">Safety tools</p>
                <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">Moderation review</h1>
                <p className="mt-2 text-sm leading-6 text-slate-500">
                    Review uncertain posts and comments. Private chat messages are not scanned.
                </p>
            </header>

            {errorMessage && <p role="alert" className="rounded-xl bg-rose-50 p-3 text-sm text-rose-600">{errorMessage}</p>}
            {isLoading ? (
                <p className="rounded-2xl border border-slate-100 bg-white p-8 text-center text-sm text-slate-500">Loading review queue...</p>
            ) : isError ? (
                <p role="alert" className="rounded-2xl border border-slate-100 bg-white p-8 text-sm text-rose-500">
                    {status === 403 || status === 503
                        ? 'Moderation access is restricted. Configure your email in MODERATION_ADMIN_EMAILS and sign in with that account.'
                        : 'Could not load the moderation queue.'}
                </p>
            ) : data?.reviews.length ? (
                <div className="space-y-4">
                    {data.reviews.map((review) => (
                        <article key={review._id} className="rounded-2xl border border-violet-200 bg-white p-5 shadow-sm">
                            <div className="flex flex-wrap items-start justify-between gap-3">
                                <div>
                                    <p className="text-xs font-semibold uppercase tracking-wide text-violet-600">
                                        {review.contentType} · {Math.round(review.confidence * 100)}% confidence
                                    </p>
                                    <p className="mt-1 text-xs text-slate-500">
                                        {review.author?.name || 'Unknown user'} · {new Date(review.createdAt).toLocaleString()}
                                    </p>
                                </div>
                                <p className="max-w-xl rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800">{review.reason}</p>
                            </div>
                            {review.contentType === 'comment' && review.post && (
                                <p className="mt-4 rounded-lg bg-slate-50 p-3 text-xs text-slate-500">
                                    On post: {review.post.text || 'Media post'}
                                </p>
                            )}
                            <p className="mt-4 whitespace-pre-wrap break-words text-sm leading-6 text-slate-800">{review.text}</p>
                            {!!review.media?.length && (
                                <div className="mt-4 flex flex-wrap gap-3">
                                    {review.media.map((item, index) => item.resource_type === 'image' ? (
                                        <img key={`${item.url}-${index}`} src={item.url} alt="Review attachment" className="max-h-48 max-w-48 rounded-xl object-contain" />
                                    ) : (
                                        <video key={`${item.url}-${index}`} src={item.url} controls className="max-h-48 max-w-48 rounded-xl" />
                                    ))}
                                </div>
                            )}
                            <div className="mt-5 flex justify-end gap-2 border-t border-slate-100 pt-4">
                                <button
                                    type="button"
                                    disabled={resolveReview.isPending}
                                    onClick={() => resolveReview.mutate({ id: review._id, decision: 'reject' })}
                                    className="inline-flex items-center gap-2 rounded-xl border border-rose-200 px-3 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50 disabled:opacity-50"
                                >
                                    <Trash2 size={14} /> Reject and remove
                                </button>
                                <button
                                    type="button"
                                    disabled={resolveReview.isPending}
                                    onClick={() => resolveReview.mutate({ id: review._id, decision: 'approve' })}
                                    className="inline-flex items-center gap-2 rounded-xl bg-violet-600 px-3 py-2 text-xs font-semibold text-white hover:bg-violet-700 disabled:opacity-50"
                                >
                                    <UserCheck size={14} /> Approve
                                </button>
                            </div>
                        </article>
                    ))}
                </div>
            ) : (
                <p className="rounded-2xl border border-slate-100 bg-white p-10 text-center text-sm text-slate-500">No content is waiting for review.</p>
            )}
        </section>
    )
}

export default ModerationQueue
