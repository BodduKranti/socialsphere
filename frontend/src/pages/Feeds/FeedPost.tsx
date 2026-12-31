import { CalendarClock, ImagePlus, Mic, MicOff, Plus, Sparkles, Video, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router'
import TextareaField from '../../components/ui/TextareaField'
import { useForm, useWatch } from 'react-hook-form'
import Button from '../../components/ui/Button'
import { AuthUser } from '../../utils/AuthContext'
import { type FeedPost as FeedPostData, useCreatePost } from '../../hooks/userPosthook'
import { isAxiosError } from 'axios'
import { getIstDateTimeInputValue, parseIstDateTimeInput } from '../../utils/istTime'
import useSpeechToText from '../../hooks/useSpeechToText'
// import { useCreatePost } from '../../api/useCreatePost'

type MediaItem = {
    id: string
    file: File
    preview: string
}

type PostFormValues = {
    text: string
    images: File[]
    videos: File[]
}

interface CreatePostResponse {
    post: FeedPostData
    reviewId?: string
}

const getFutureIstDateTime = (dateTime: string) => {
    const istDate = parseIstDateTimeInput(dateTime)
    return istDate && istDate.getTime() > Date.now()
        ? istDate.toISOString()
        : null
}

const getErrorMessage = (error: unknown) => (
    isAxiosError<{ message?: string }>(error)
        ? error.response?.data?.message || 'Failed to publish post.'
        : 'Failed to publish post.'
)

// Matches the combined images+videos limit on the backend's
// upload.array('media', 10) Multer middleware.
const MAX_FILES = 10

const FeedPost = () => {
    const { user } = AuthUser()
    const [loading, setLoading] = useState<boolean>(false)
    const [scheduleEnabled, setScheduleEnabled] = useState(false)
    const [scheduledAt, setScheduledAt] = useState('')
    const [submitMessage, setSubmitMessage] = useState('')
    const imageInputRef = useRef<HTMLInputElement>(null)
    const videoInputRef = useRef<HTMLInputElement>(null)

    const [images, setImages] = useState<MediaItem[]>([])
    const [videos, setVideos] = useState<MediaItem[]>([])

    const { register, handleSubmit, control, setValue, reset, formState: { errors } } = useForm<PostFormValues>({
        defaultValues: {
            text: '',
            images: [],
            videos: [],
        }
    })
    const content = useWatch({ control, name: 'text' })
    const contentRef = useRef(content ?? '')
    useEffect(() => {
        contentRef.current = content ?? ''
    }, [content])
    const voiceInput = useSpeechToText((transcript) => {
        const currentText = contentRef.current
        const nextText = `${currentText}${currentText && !/\s$/.test(currentText) ? ' ' : ''}${transcript}`
        contentRef.current = nextText
        setValue('text', nextText, {
            shouldDirty: true
        })
    })
    const location = useLocation()
    const navigate = useNavigate()

    const createPostMutation = useCreatePost()

    // Release every object URL on unmount so previews don't leak memory.
    useEffect(() => {
        return () => {
            images.forEach((item) => URL.revokeObjectURL(item.preview))
            videos.forEach((item) => URL.revokeObjectURL(item.preview))
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [])

    useEffect(() => {
        const generatedText = location.state?.generatedText
        if (typeof generatedText !== 'string') return

        setValue('text', generatedText, { shouldDirty: true })
        navigate(location.pathname, { replace: true, state: null })
    }, [location.pathname, location.state, navigate, setValue])

    const handleAI = () => navigate('/ai-studio', { state: { topic: content || '' } })

    const addFiles = (fileList: FileList | null, type: 'image' | 'video') => {
        if (!fileList || fileList.length === 0) return

        const remainingSlots = MAX_FILES - (images.length + videos.length)
        if (remainingSlots <= 0) return

        const newItems: MediaItem[] = Array.from(fileList)
            .slice(0, remainingSlots)
            .map((file) => ({
                id: `${file.name}-${file.lastModified}-${Math.random().toString(36).slice(2)}`,
                file,
                preview: URL.createObjectURL(file),
            }))

        if (type === 'image') {
            const updated = [...images, ...newItems]
            setImages(updated)
            setValue('images', updated.map((item) => item.file), { shouldValidate: true, shouldDirty: true })
        } else {
            const updated = [...videos, ...newItems]
            setVideos(updated)
            setValue('videos', updated.map((item) => item.file), { shouldValidate: true, shouldDirty: true })
        }
    }

    const removeImage = (id: string) => {
        setImages((prev) => {
            const target = prev.find((item) => item.id === id)
            if (target) URL.revokeObjectURL(target.preview)
            const updated = prev.filter((item) => item.id !== id)
            setValue('images', updated.map((item) => item.file), { shouldValidate: true, shouldDirty: true })
            return updated
        })
    }

    const removeVideo = (id: string) => {
        setVideos((prev) => {
            const target = prev.find((item) => item.id === id)
            if (target) URL.revokeObjectURL(target.preview)
            const updated = prev.filter((item) => item.id !== id)
            setValue('videos', updated.map((item) => item.file), { shouldValidate: true, shouldDirty: true })
            return updated
        })
    }

    const createPost = (post: PostFormValues) => {
        const formData = new FormData()
        formData.append('text', post.text)
        if (scheduleEnabled) {
            const scheduledDate = scheduledAt ? getFutureIstDateTime(scheduledAt) : null
            if (!scheduledDate) {
                setSubmitMessage('Choose a future date and time in IST.')
                return
            }
            formData.append('scheduledAt', scheduledDate)
        }

        setSubmitMessage('')
        setLoading(true)
        // Both images and videos go under the same "media" field — matches
        // the backend's upload.array('media', 10) Multer middleware.
        post.images.forEach((file) => formData.append('media', file))
        post.videos.forEach((file) => formData.append('media', file))

        createPostMutation.mutate(formData, {
            onSuccess: (response: CreatePostResponse) => {
                // Only clear the form once the post actually saved — if the
                // request fails, the user's text and media stay put so
                // nothing gets lost.
                images.forEach((item) => URL.revokeObjectURL(item.preview))
                videos.forEach((item) => URL.revokeObjectURL(item.preview))
                setImages([])
                setVideos([])
                reset()
                setScheduleEnabled(false)
                setScheduledAt('')
                setSubmitMessage(response?.reviewId
                    ? 'Post held for moderator review; it has not been published.'
                    : response?.post?.status === 'scheduled'
                    ? 'Post scheduled in IST.'
                    : 'Post published.')
                setLoading(false)
            },
            onError: (error: unknown) => {
                setSubmitMessage(getErrorMessage(error))
                setLoading(false)
            },
        })
    }

    const hasMedia = images.length > 0 || videos.length > 0
    const canPublish = (!!content?.trim() || hasMedia) &&
        (!scheduleEnabled || !!scheduledAt) &&
        !createPostMutation.isPending
    const atFileLimit = images.length + videos.length >= MAX_FILES

    return (
        <div className="bg-white border border-slate-100 rounded-2xl p-5 shadow-sm mb-7">
            <form onSubmit={handleSubmit(createPost)}>
                <div className="flex gap-3">
                    <div className="w-10 h-10 shrink-0 rounded-full bg-linear-to-br from-violet-400 to-indigo-600 flex items-center justify-center text-white font-bold overflow-hidden">
                        {user?.avatar ? (
                            <img src={user.avatar} alt={user?.name || 'user'} className="w-full h-full object-cover" />
                        ) : (
                            user?.name?.split(' ')[0]?.[0] || 'U'
                        )}
                    </div>

                    <div className="flex-1 min-w-0">
                        <TextareaField
                            label=""
                            placeholder="What's on your mind? Share something amazing..."
                            registration={register('text')}
                            error={errors?.text?.message}
                        />

                        {hasMedia && (
                            <div className="mt-3 grid grid-cols-3 sm:grid-cols-4 gap-2">
                                {images.map((item) => (
                                    <div
                                        key={item.id}
                                        className="relative aspect-square rounded-xl overflow-hidden border border-slate-100 bg-slate-50"
                                    >
                                        <img src={item.preview} alt="" className="w-full h-full object-cover" />
                                        <button
                                            type="button"
                                            onClick={() => removeImage(item.id)}
                                            aria-label="Remove image"
                                            className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-slate-900/70 text-white flex items-center justify-center hover:bg-slate-900"
                                        >
                                            <X size={13} />
                                        </button>
                                    </div>
                                ))}

                                {videos.map((item) => (
                                    <div
                                        key={item.id}
                                        className="relative aspect-square rounded-xl overflow-hidden border border-slate-100 bg-slate-900"
                                    >
                                        <video src={item.preview} className="w-full h-full object-cover" muted playsInline />
                                        <button
                                            type="button"
                                            onClick={() => removeVideo(item.id)}
                                            aria-label="Remove video"
                                            className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-slate-900/70 text-white flex items-center justify-center hover:bg-slate-900"
                                        >
                                            <X size={13} />
                                        </button>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4 mt-3">

                    <div className="flex flex-wrap gap-4">
                        <button
                            type="button"
                            aria-label={voiceInput.transcribing ? 'Transcribing voice input' : voiceInput.listening ? 'Stop voice input' : 'Start voice input'}
                            aria-pressed={voiceInput.listening}
                            title={voiceInput.supported ? 'Speak to add text' : 'Voice input is not supported by this browser'}
                            disabled={!voiceInput.supported || voiceInput.transcribing}
                            onClick={voiceInput.toggle}
                            className={`flex items-center gap-2 text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-40 ${voiceInput.listening ? 'text-rose-600' : 'text-slate-500 hover:text-violet-600'}`}
                        >
                            {voiceInput.listening ? <MicOff size={18} /> : <Mic size={18} />}
                            {voiceInput.transcribing ? 'Transcribing...' : voiceInput.listening ? 'Stop voice' : 'Voice'}
                        </button>
                        <button
                            type="button"
                            disabled={atFileLimit}
                            onClick={() => imageInputRef.current?.click()}
                            className="flex items-center gap-2 text-xs font-semibold text-slate-500 hover:text-violet-600 disabled:opacity-40 disabled:hover:text-slate-500"
                        >
                            <ImagePlus size={18} /> Photo
                        </button>
                        <input
                            ref={imageInputRef}
                            type="file"
                            accept="image/*"
                            multiple
                            hidden
                            onChange={(e) => {
                                addFiles(e.target.files, 'image')
                                e.target.value = '' // allows re-selecting the same file later
                            }}
                        />

                        <button
                            type="button"
                            disabled={atFileLimit}
                            onClick={() => videoInputRef.current?.click()}
                            className="flex items-center gap-2 text-xs font-semibold text-slate-500 hover:text-violet-600 disabled:opacity-40 disabled:hover:text-slate-500"
                        >
                            <Video size={18} /> Video
                        </button>
                        <input
                            ref={videoInputRef}
                            type="file"
                            accept="video/*"
                            multiple
                            hidden
                            onChange={(e) => {
                                addFiles(e.target.files, 'video')
                                e.target.value = ''
                            }}
                        />

                        <button
                            type='button'
                            onClick={handleAI}
                            className="flex items-center gap-2 text-xs font-semibold text-violet-600"
                        >
                            <Sparkles size={18} /> AI assist
                        </button>
                        <button
                            type="button"
                            aria-pressed={scheduleEnabled}
                            onClick={() => {
                                setScheduleEnabled((enabled) => !enabled)
                                setSubmitMessage('')
                            }}
                            className={`flex items-center gap-2 text-xs font-semibold transition ${scheduleEnabled ? 'text-violet-600' : 'text-slate-500 hover:text-violet-600'}`}
                        >
                            <CalendarClock size={18} /> Schedule
                        </button>
                    </div>

                    <Button
                        disabled={!canPublish || loading}
                        loading={loading}
                        type='submit'
                        className="accent-gradient flex items-center gap-2 px-5 py-2.5 rounded-xl text-white text-xs font-semibold shadow-md"

                    >
                        <Plus size={16} /> {createPostMutation.isPending
                            ? scheduleEnabled ? 'Scheduling...' : 'Publishing...'
                            : scheduleEnabled ? 'Schedule post' : 'Publish post'}
                    </Button>

                </div>
                {scheduleEnabled && (
                    <label className="mt-4 flex flex-wrap items-center gap-3 text-xs font-semibold text-slate-500">
                        Publish date and time (IST)
                        <input
                            type="datetime-local"
                            value={scheduledAt}
                            min={getIstDateTimeInputValue(new Date())}
                            onChange={(event) => setScheduledAt(event.target.value)}
                            className="rounded-xl border border-slate-100 bg-slate-50 px-3 py-2 text-sm text-slate-900"
                            required
                        />
                    </label>
                )}
                {submitMessage && (
                    <p className="mt-3 text-xs text-slate-500" aria-live="polite">{submitMessage}</p>
                )}
                {voiceInput.error && (
                    <p className="mt-3 text-xs text-rose-500" role="status">{voiceInput.error}</p>
                )}
            </form>


        </div>
    )
}

export default FeedPost