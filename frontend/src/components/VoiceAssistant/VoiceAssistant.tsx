import { useMutation, useQuery } from '@tanstack/react-query'
import { isAxiosError } from 'axios'
import { ImagePlus, LoaderCircle, Mic, MicOff, Send, Sparkles, Trash2, Video, Volume2, X } from 'lucide-react'
import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react'
import { AuthUser } from '../../utils/AuthContext'
import { useGetConnections } from '../../hooks/connectionHook'
import useSpeechToText from '../../hooks/useSpeechToText'
import { useGetConversations, useOpenConversation, useSendChatMessage } from '../../hooks/chatHook'
import { useCreatePost } from '../../hooks/userPosthook'
import * as services from '../../services/ApiRequest'
import { Routes } from '../../types'

interface AssistantMessage {
    role: 'user' | 'assistant'
    text: string
}

interface ScheduleAction {
    type: 'schedule_post'
    text: string
    scheduledAt: string
    mediaIds: string[]
}

interface PublishPostAction {
    type: 'publish_post'
    text: string
    mediaIds: string[]
}

interface SendChatAction {
    type: 'send_chat_message'
    recipient: string
    text: string
}

type AssistantAction = ScheduleAction | PublishPostAction | SendChatAction

interface AssistantMediaOption {
    publicId: string
    resourceType: 'image' | 'video'
    caption: string
    url: string
}

interface OwnedMediaPost {
    text?: string
    media: {
        url: string
        public_id: string
        resource_type: 'image' | 'video'
    }[]
}

interface VoiceAssistantResponse {
    reply: string
    language: string
    action: AssistantAction | null
}

interface VoiceAssistantRequest {
    message: string
    history: AssistantMessage[]
    detectedLanguage: string
    availableContacts: string[]
    availableMedia: Omit<AssistantMediaOption, 'url'>[]
}

interface CreatePostResponse {
    post?: { status?: 'scheduled' | 'published' }
    message?: string
    reviewId?: string
}

const formatScheduledTime = (date: string) => new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    dateStyle: 'medium',
    timeStyle: 'short'
}).format(new Date(date))

const getErrorMessage = (error: unknown) => isAxiosError<{ message?: string }>(error)
    ? error.response?.data?.message || 'The assistant could not complete that request.'
    : 'The assistant could not complete that request.'

const VoiceAssistant = () => {
    const { user } = AuthUser()
    const [open, setOpen] = useState(false)
    const [draft, setDraft] = useState('')
    const [language, setLanguage] = useState('')
    const [pendingAction, setPendingAction] = useState<AssistantAction | null>(null)
    const [selectedChatRecipientId, setSelectedChatRecipientId] = useState('')
    const [selectedExistingMediaIds, setSelectedExistingMediaIds] = useState<string[]>([])
    const [selectedUploadFiles, setSelectedUploadFiles] = useState<File[]>([])
    const [actionError, setActionError] = useState('')
    const [messages, setMessages] = useState<AssistantMessage[]>([{
        role: 'assistant',
        text: 'Hi! Tell me what you want to post, schedule, or send to one of your accepted connections. I’ll show you a preview before anything is shared.'
    }])
    const scrollRef = useRef<HTMLDivElement>(null)
    const postMutation = useCreatePost()
    const chatMutation = useSendChatMessage()
    const openConversation = useOpenConversation()
    const { data: conversationsData } = useGetConversations()
    const conversations = conversationsData?.conversations ?? []
    const {
        data: connectionsData,
        isLoading: connectionsLoading,
        isError: connectionsError
    } = useGetConnections(user?._id)
    const connectedUsers = connectionsData?.connected.map((connection) => connection.partner) ?? []
    const { data: ownedPostsData, isLoading: ownedMediaLoading } = useQuery({
        queryKey: ['voice-assistant-owned-media', user?._id],
        queryFn: () => services.fetchRequest<{ posts: OwnedMediaPost[] }>(Routes.GET_POST, {
            author: user?._id,
            limit: 50
        }),
        enabled: Boolean(user?._id),
        staleTime: 60_000
    })
    const availableMedia = [...new Map((ownedPostsData?.posts ?? [])
        .flatMap((post) => (post.media ?? []).map((media) => [media.public_id, {
            publicId: media.public_id,
            resourceType: media.resource_type,
            caption: post.text || '',
            url: media.url
        }] as const))
    ).values()].slice(0, 50)

    const speak = (text: string, languageTag: string) => {
        if (!('speechSynthesis' in window)) return
        window.speechSynthesis.cancel()
        const utterance = new SpeechSynthesisUtterance(text)
        const speechLanguage = languageTag.startsWith('bho') ? 'hi-IN' : languageTag || 'hi-IN'
        if (speechLanguage) utterance.lang = speechLanguage
        const languagePrefix = speechLanguage.split('-')[0].toLowerCase()
        const matchingVoice = window.speechSynthesis.getVoices().find((voice) =>
            voice.lang.toLowerCase().startsWith(languagePrefix)
        )
        if (matchingVoice) utterance.voice = matchingVoice
        window.speechSynthesis.speak(utterance)
    }

    const assistantMutation = useMutation({
        mutationFn: (payload: VoiceAssistantRequest) => services.createRequest<
            VoiceAssistantResponse,
            VoiceAssistantRequest
        >(Routes.AI_VOICE_ASSISTANT, payload),
        onSuccess: (response) => {
            const reply = response.reply.trim()
            setMessages((current) => [...current, { role: 'assistant' as const, text: reply }].slice(-24))
            if (response.language) setLanguage(response.language)
            setPendingAction(response.action)
            setSelectedChatRecipientId('')
            setActionError('')
            const chatAction = response.action
            if (chatAction?.type === 'send_chat_message') {
                const matches = connectedUsers.filter((contact) =>
                    contact.name.trim().toLocaleLowerCase() === chatAction.recipient.trim().toLocaleLowerCase()
                )
                if (matches.length === 1) setSelectedChatRecipientId(matches[0]._id)
                if (matches.length > 1) setActionError('More than one chat has that name. Select the intended person before sending.')
                if (!matches.length) setActionError('I could not find that person among your accepted connections. Check the name and try again.')
            }
            if (response.action?.type === 'publish_post' || response.action?.type === 'schedule_post') {
                setSelectedExistingMediaIds(response.action.mediaIds)
                setSelectedUploadFiles([])
            } else {
                setSelectedExistingMediaIds([])
                setSelectedUploadFiles([])
            }
            speak(reply, response.language || language)
        }
    })

    const sendMessage = (text: string, detectedLanguage = language) => {
        const message = text.trim()
        if (!message || assistantMutation.isPending) return

        const history = messages.slice(-12)
        setMessages((current) => [...current, { role: 'user' as const, text: message }].slice(-24))
        setPendingAction(null)
        setSelectedChatRecipientId('')
        setDraft('')
        setActionError('')
        assistantMutation.mutate({
            message,
            history,
            detectedLanguage,
            availableContacts: connectedUsers.map((contact) => contact.name),
            availableMedia: availableMedia.map(({ publicId, resourceType, caption }) => ({
                publicId,
                resourceType,
                caption
            }))
        })
    }

    const voiceInput = useSpeechToText((transcript, detectedLanguage) => {
        if (detectedLanguage) setLanguage(detectedLanguage)
        sendMessage(transcript, detectedLanguage || language)
    }, setLanguage)

    const submitPost = () => {
        if ((pendingAction?.type !== 'publish_post' && pendingAction?.type !== 'schedule_post') ||
            postMutation.isPending) return

        const formData = new FormData()
        formData.append('text', pendingAction.text)
        if (pendingAction.type === 'schedule_post') {
            formData.append('scheduledAt', pendingAction.scheduledAt)
        }
        selectedUploadFiles.forEach((file) => formData.append('media', file))
        formData.append('reuseMediaIds', JSON.stringify(selectedExistingMediaIds))
        setActionError('')
        postMutation.mutate(formData, {
            onSuccess: (response: CreatePostResponse) => {
                setPendingAction(null)
                setSelectedExistingMediaIds([])
                setSelectedUploadFiles([])
                const confirmation = response.reviewId
                    ? 'Your post is held for moderator review and has not been published.'
                        : response.message || (pendingAction.type === 'schedule_post'
                            ? `Your post is scheduled for ${formatScheduledTime(pendingAction.scheduledAt)} IST.`
                        : 'Your post has been published.')
                setMessages((current) => [...current, { role: 'assistant' as const, text: confirmation }].slice(-24))
                speak(confirmation, language)
            },
            onError: (error: unknown) => setActionError(getErrorMessage(error))
        })
    }

    const addPostMedia = (event: ChangeEvent<HTMLInputElement>) => {
        const files = Array.from(event.target.files ?? [])
        event.target.value = ''
        if (!files.length) return

        const allowedTypes = new Set(['image/jpeg', 'image/png', 'image/webp', 'video/mp4', 'video/webm'])
        const invalidFile = files.find((file) =>
            !allowedTypes.has(file.type) || file.size > 100 * 1024 * 1024
        )
        if (invalidFile) {
            setActionError(`${invalidFile.name} is not a supported image/video or exceeds 100 MB.`)
            return
        }
        const remainingSlots = 10 - selectedExistingMediaIds.length - selectedUploadFiles.length
        if (files.length > remainingSlots) {
            setActionError(`Posts can contain up to 10 media items. ${remainingSlots} slot(s) remain.`)
            return
        }
        setActionError('')
        setSelectedUploadFiles((current) => [...current, ...files])
    }

    const toggleExistingMedia = (publicId: string, checked: boolean) => {
        if (checked && selectedExistingMediaIds.length + selectedUploadFiles.length >= 10) {
            setActionError('Posts can contain up to 10 media items.')
            return
        }
        setActionError('')
        setSelectedExistingMediaIds((current) => checked
            ? [...current, publicId]
            : current.filter((id) => id !== publicId))
    }

    const sendChatMessage = async () => {
        if (pendingAction?.type !== 'send_chat_message' || !selectedChatRecipientId || chatMutation.isPending) return
        const recipient = connectedUsers.find((contact) => contact._id === selectedChatRecipientId)
        if (!recipient) {
            setActionError('That connection is no longer available. Please ask me to prepare the message again.')
            return
        }

        const formData = new FormData()
        formData.append('text', pendingAction.text)
        setActionError('')
        try {
            const existingConversation = conversations.find((item) => item.partner._id === recipient._id)
            const conversationId = existingConversation?._id ??
                (await openConversation.mutateAsync(recipient._id)).conversationId
            await chatMutation.mutateAsync({ conversationId, formData })
            setPendingAction(null)
            setSelectedChatRecipientId('')
            const confirmation = `Message sent to ${recipient.name}.`
            setMessages((current) => [...current, { role: 'assistant' as const, text: confirmation }].slice(-24))
            speak(confirmation, language)
        } catch (error) {
            setActionError(getErrorMessage(error))
        }
    }

    const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault()
        sendMessage(draft)
    }

    useEffect(() => {
        scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' })
    }, [messages, pendingAction, assistantMutation.isPending])

    useEffect(() => () => {
        if ('speechSynthesis' in window) window.speechSynthesis.cancel()
    }, [])

    return (
        <div className="fixed bottom-20 right-4 z-[60]">
            {open && (
                <section
                    role="dialog"
                    aria-label="SocialSphere voice assistant"
                    className="mb-3 flex max-h-[min(75dvh,42rem)] w-[min(92vw,24rem)] flex-col overflow-hidden rounded-3xl border border-violet-300/40 bg-white shadow-2xl"
                >
                    <header className="flex items-center justify-between border-b border-teal-200/15 bg-linear-to-r from-slate-800 via-slate-800 to-teal-900 px-4 py-3 text-white">
                        <div className="flex items-center gap-2">
                            <Sparkles size={18} />
                            <div>
                                <h2 className="text-sm font-bold">SocialSphere assistant</h2>
                                <p className="text-[10px] text-white/75">Voice and text · multilingual</p>
                            </div>
                        </div>
                        <button
                            type="button"
                            aria-label="Close voice assistant"
                            onClick={() => setOpen(false)}
                            className="rounded-full p-2 transition hover:bg-white/15"
                        >
                            <X size={17} />
                        </button>
                    </header>

                    <div ref={scrollRef} className="min-h-36 flex-1 space-y-3 overflow-y-auto bg-slate-50 p-4">
                        {messages.map((message, index) => (
                            <div key={`${message.role}-${index}`} className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                                <p className={`max-w-[88%] whitespace-pre-wrap break-words rounded-2xl px-3 py-2 text-sm leading-5 ${message.role === 'user'
                                    ? 'rounded-br-sm bg-violet-600 text-white'
                                    : 'rounded-bl-sm border border-violet-100 bg-white text-slate-700'
                                    }`}>
                                    {message.text}
                                </p>
                            </div>
                        ))}
                        {assistantMutation.isPending && (
                            <p role="status" className="flex items-center gap-2 text-xs text-slate-500">
                                <LoaderCircle size={14} className="animate-spin" /> Thinking...
                            </p>
                        )}
                        {(pendingAction?.type === 'publish_post' || pendingAction?.type === 'schedule_post') && (
                            <div className="rounded-2xl border border-violet-200 bg-white p-3">
                                <p className="text-xs font-bold text-violet-700">
                                    {pendingAction.type === 'schedule_post' ? 'Confirm scheduled post' : 'Preview post'}
                                </p>
                                <p className="mt-2 whitespace-pre-wrap break-words text-sm text-slate-700">{pendingAction.text}</p>
                                {pendingAction.type === 'schedule_post' && (
                                    <p className="mt-2 text-xs text-slate-500">{formatScheduledTime(pendingAction.scheduledAt)} IST</p>
                                )}
                                <div className="mt-3 space-y-3">
                                    <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-violet-300 bg-violet-50 px-3 py-2 text-xs font-semibold text-violet-700 hover:bg-violet-100">
                                        <ImagePlus size={15} /> Add images/videos
                                        <input
                                            type="file"
                                            multiple
                                            accept="image/jpeg,image/png,image/webp,video/mp4,video/webm"
                                            onChange={addPostMedia}
                                            className="sr-only"
                                        />
                                    </label>
                                    {selectedUploadFiles.length > 0 && (
                                        <ul className="space-y-1">
                                            {selectedUploadFiles.map((file, index) => (
                                                <li key={`${file.name}-${file.lastModified}-${index}`} className="flex items-center justify-between gap-2 rounded-lg bg-slate-50 px-2 py-1.5 text-xs text-slate-600">
                                                    <span className="min-w-0 truncate">{file.name}</span>
                                                    <button
                                                        type="button"
                                                        aria-label={`Remove ${file.name}`}
                                                        onClick={() => setSelectedUploadFiles((current) => current.filter((_, fileIndex) => fileIndex !== index))}
                                                        className="shrink-0 rounded p-1 text-slate-400 hover:text-rose-600"
                                                    >
                                                        <Trash2 size={13} />
                                                    </button>
                                                </li>
                                            ))}
                                        </ul>
                                    )}
                                    {ownedMediaLoading ? (
                                        <p className="text-xs text-slate-500">Loading your existing post media...</p>
                                    ) : availableMedia.length > 0 ? (
                                        <div>
                                            <p className="mb-2 text-xs font-semibold text-slate-600">Choose from your previous posts</p>
                                            <div className="grid max-h-40 grid-cols-3 gap-2 overflow-y-auto">
                                                {availableMedia.map((media) => (
                                                    <label key={media.publicId} className={`relative cursor-pointer overflow-hidden rounded-lg border ${selectedExistingMediaIds.includes(media.publicId) ? 'border-violet-500 ring-2 ring-violet-300' : 'border-slate-200'}`}>
                                                        {media.resourceType === 'image' ? (
                                                            <img src={media.url} alt={media.caption || 'Your previous post media'} className="h-20 w-full object-cover" />
                                                        ) : (
                                                            <div className="relative">
                                                                <video src={media.url} className="h-20 w-full object-cover" />
                                                                <Video size={16} className="absolute bottom-1 right-1 rounded bg-black/50 p-0.5 text-white" />
                                                            </div>
                                                        )}
                                                        <input
                                                            type="checkbox"
                                                            checked={selectedExistingMediaIds.includes(media.publicId)}
                                                            onChange={(event) => toggleExistingMedia(media.publicId, event.target.checked)}
                                                            className="absolute left-1 top-1 accent-violet-600"
                                                        />
                                                        <span className="block truncate px-1 py-1 text-[9px] text-slate-500" title={media.caption}>
                                                            {media.caption || (media.resourceType === 'image' ? 'Image' : 'Video')}
                                                        </span>
                                                    </label>
                                                ))}
                                            </div>
                                        </div>
                                    ) : (
                                        <p className="text-xs text-slate-500">No media from your previous posts. You can upload media or publish a text-only post.</p>
                                    )}
                                    <p className="text-[10px] leading-4 text-slate-400">
                                        If no media is selected, you can still publish text-only. Selected media is copied to your new post.
                                    </p>
                                </div>
                                {actionError && <p role="alert" className="mt-2 text-xs text-rose-500">{actionError}</p>}
                                <div className="mt-3 flex justify-end gap-2">
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setPendingAction(null)
                                            setActionError('')
                                        }}
                                        className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600"
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        type="button"
                                        disabled={postMutation.isPending || (!pendingAction.text.trim() && !selectedUploadFiles.length && !selectedExistingMediaIds.length)}
                                        onClick={submitPost}
                                        className="rounded-lg bg-violet-600 px-3 py-2 text-xs font-semibold text-white disabled:opacity-50"
                                    >
                                        {postMutation.isPending
                                            ? 'Saving post...'
                                            : pendingAction.type === 'schedule_post' ? 'Schedule post' : 'Confirm and publish'}
                                    </button>
                                </div>
                            </div>
                        )}
                        {pendingAction?.type === 'send_chat_message' && (
                            <div className="rounded-2xl border border-violet-200 bg-white p-3">
                                <p className="text-xs font-bold text-violet-700">Confirm chat message</p>
                                {(() => {
                                    const matchingContacts = connectedUsers.filter((contact) =>
                                        contact.name.trim().toLocaleLowerCase() === pendingAction.recipient.trim().toLocaleLowerCase()
                                    )
                                    return matchingContacts.length > 1 ? (
                                        <label className="mt-2 block text-xs text-slate-600">
                                            Choose the recipient
                                            <select
                                                value={selectedChatRecipientId}
                                                onChange={(event) => {
                                                    setSelectedChatRecipientId(event.target.value)
                                                    setActionError('')
                                                }}
                                                className="mt-1 w-full rounded-lg border border-slate-200 bg-white p-2 text-sm"
                                            >
                                                <option value="">Select a chat</option>
                                                {matchingContacts.map((contact) => (
                                                    <option key={contact._id} value={contact._id}>
                                                        {contact.name}{contact.email ? ` — ${contact.email}` : ''}
                                                    </option>
                                                ))}
                                            </select>
                                        </label>
                                    ) : (
                                        <p className="mt-2 text-xs text-slate-600">To: {pendingAction.recipient}</p>
                                    )
                                })()}
                                <p className="mt-2 whitespace-pre-wrap break-words text-sm text-slate-700">{pendingAction.text}</p>
                                {actionError && <p role="alert" className="mt-2 text-xs text-rose-500">{actionError}</p>}
                                <div className="mt-3 flex justify-end gap-2">
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setPendingAction(null)
                                            setActionError('')
                                        }}
                                        className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600"
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        type="button"
                                        disabled={!selectedChatRecipientId || chatMutation.isPending || openConversation.isPending}
                                        onClick={sendChatMessage}
                                        className="rounded-lg bg-violet-600 px-3 py-2 text-xs font-semibold text-white disabled:opacity-50"
                                    >
                                        {openConversation.isPending ? 'Opening chat...' : chatMutation.isPending ? 'Sending...' : 'Confirm and send'}
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>

                    <p className="border-t border-slate-100 bg-white px-4 py-2 text-[10px] leading-4 text-slate-400">
                        Tap the mic, speak, then tap it again. I’ll reply aloud. Voice recordings are transcribed by Groq and are not stored. Chat messages and scheduled posts require your confirmation.
                    </p>
                    {connectionsError && <p role="status" className="bg-white px-4 pb-2 text-xs text-rose-500">Could not load your accepted connections. Refresh before asking me to message someone.</p>}
                    {voiceInput.error && <p role="status" className="bg-white px-4 pb-2 text-xs text-rose-500">{voiceInput.error}</p>}
                    {assistantMutation.isError && <p role="alert" className="bg-white px-4 pb-2 text-xs text-rose-500">{getErrorMessage(assistantMutation.error)}</p>}
                    <form onSubmit={handleSubmit} className="flex items-center gap-2 border-t border-slate-100 bg-white p-3">
                        <button
                            type="button"
                            aria-label={voiceInput.listening ? 'Stop voice recording' : voiceInput.transcribing ? 'Transcribing voice recording' : 'Start voice recording'}
                            aria-pressed={voiceInput.listening}
                            disabled={!voiceInput.supported || voiceInput.transcribing || assistantMutation.isPending || connectionsLoading}
                            onClick={voiceInput.toggle}
                            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full transition disabled:opacity-40 ${voiceInput.listening ? 'bg-rose-50 text-rose-600' : 'bg-violet-50 text-violet-600 hover:bg-violet-100'}`}
                        >
                            {voiceInput.listening ? <MicOff size={17} /> : voiceInput.transcribing ? <LoaderCircle size={17} className="animate-spin" /> : <Mic size={17} />}
                        </button>
                        <input
                            value={draft}
                            onChange={(event) => setDraft(event.target.value)}
                            maxLength={3000}
                            placeholder={connectionsLoading ? 'Loading your connections...' : voiceInput.listening ? 'Listening...' : 'Ask or tell me something...'}
                            className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-violet-400"
                        />
                        <button
                            type="submit"
                            aria-label="Send message to assistant"
                            disabled={!draft.trim() || assistantMutation.isPending || connectionsLoading}
                            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-violet-600 text-white disabled:opacity-40"
                        >
                            <Send size={16} />
                        </button>
                    </form>
                    <div className="flex items-center justify-between px-4 pb-3 text-[10px] text-slate-400">
                        <span>{voiceInput.transcribing ? 'Transcribing audio...' : language ? `Language: ${language}` : 'Hindi, Telugu, English, Marathi, Tamil, Malayalam, Bhojpuri'}</span>
                        <button
                            type="button"
                            onClick={() => window.speechSynthesis?.cancel()}
                            className="inline-flex items-center gap-1 hover:text-violet-600"
                        >
                            <Volume2 size={12} /> Stop audio
                        </button>
                    </div>
                </section>
            )}
            <button
                type="button"
                aria-label={open ? 'Close SocialSphere assistant' : 'Open SocialSphere assistant'}
                aria-expanded={open}
                onClick={() => setOpen((current) => !current)}
                className="ml-auto flex h-12 w-12 items-center justify-center rounded-full bg-violet-600 text-white shadow-lg shadow-violet-900/20 transition hover:bg-violet-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400 focus-visible:ring-offset-2"
            >
                {open ? <X size={21} /> : <Sparkles size={21} />}
            </button>
        </div>
    )
}

export default VoiceAssistant
