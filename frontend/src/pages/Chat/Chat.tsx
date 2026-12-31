import { useMutation } from '@tanstack/react-query'
import { isAxiosError } from 'axios'
import {
    ChevronLeft,
    FileText,
    ImagePlus,
    Mic,
    MicOff,
    MessageCircle,
    Paperclip,
    Send,
    Smile,
    Sparkles,
    X
} from 'lucide-react'
import { useContext, useEffect, useRef, useState, useSyncExternalStore, type FormEvent } from 'react'
import { AuthUser } from '../../utils/AuthContext'
import { useGetConnections } from '../../hooks/connectionHook'
import {
    type ChatAttachment,
    type ChatConversation,
    type ChatMessage,
    type ChatUser,
    useGetChatMessages,
    useGetConversations,
    useOpenConversation,
    useSendChatMessage
} from '../../hooks/chatHook'
import * as services from '../../services/ApiRequest'
import { Routes } from '../../types'
import useSpeechToText from '../../hooks/useSpeechToText'
import RealtimeSocketContext from '../../provider/RealtimeSocketContext'

const useRealtimeSocket = () => {
    const store = useContext(RealtimeSocketContext)
    return useSyncExternalStore(store.subscribe, store.getSnapshot, store.getSnapshot)
}

const EMPTY_CONVERSATIONS: ChatConversation[] = []
const EMPTY_CONNECTIONS: { partner: ChatUser; _id: string }[] = []
const MAX_FILES = 8
const MAX_FILE_SIZE = 25 * 1024 * 1024
const ACCEPTED_FILES = 'image/jpeg,image/png,image/webp,image/gif,video/mp4,video/webm,video/quicktime,application/pdf,text/plain,text/csv,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/vnd.ms-powerpoint,application/vnd.openxmlformats-officedocument.presentationml.presentation,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,.csv,.doc,.docx,.ppt,.pptx,.xls,.xlsx'
const EMOJIS = ['😀', '😂', '😍', '🎉', '❤️', '👍', '🙏', '🔥', '✨', '👋', '🚀', '💬']

interface ChatAiResponse {
    text: string
}

interface ChatAiRequest {
    request: string
    history: { role: 'user' | 'model'; text: string }[]
}

const getSenderId = (sender: ChatMessage['sender']) =>
    typeof sender === 'string' ? sender : sender?._id

const getErrorMessage = (error: unknown, fallback: string) =>
    isAxiosError<{ message?: string }>(error)
        ? error.response?.data?.message || fallback
        : fallback

const formatTime = (date: string) =>
    new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' }).format(new Date(date))

const formatFileSize = (size: number) => {
    if (size < 1024 * 1024) return `${Math.max(1, Math.round(size / 1024))} KB`
    return `${(size / (1024 * 1024)).toFixed(1)} MB`
}

const renderInlineText = (text: string) => text
    .split(/(\*\*[^*]+\*\*)/g)
    .map((part, index) => part.startsWith('**') && part.endsWith('**')
        ? <strong key={index} className="font-semibold">{part.slice(2, -2)}</strong>
        : part)

const MessageText = ({ text }: { text: string }) => {
    const blocks: Array<
        | { type: 'paragraph'; text: string }
        | { type: 'list'; ordered: boolean; items: string[] }
    > = []
    let paragraphLines: string[] = []
    let listItems: string[] = []
    let orderedList = false

    const flushParagraph = () => {
        if (paragraphLines.length) {
            blocks.push({ type: 'paragraph', text: paragraphLines.join(' ') })
            paragraphLines = []
        }
    }

    const flushList = () => {
        if (listItems.length) {
            blocks.push({ type: 'list', ordered: orderedList, items: listItems })
            listItems = []
        }
    }

    for (const rawLine of text.split(/\r?\n/)) {
        const line = rawLine.trim()
        if (!line) {
            flushList()
            flushParagraph()
            continue
        }

        const listItem = /^([-*•]|\d+[.)])\s*(.+)$/.exec(line)
        if (listItem) {
            flushParagraph()
            const isOrdered = /^\d/.test(listItem[1])
            if (listItems.length && orderedList !== isOrdered) flushList()
            orderedList = isOrdered
            listItems.push(listItem[2])
        } else if (listItems.length) {
            listItems[listItems.length - 1] += ` ${line}`
        } else {
            paragraphLines.push(line)
        }
    }

    flushList()
    flushParagraph()

    return (
        <div className="min-w-0 space-y-2 text-sm leading-6">
            {blocks.map((block, index) => block.type === 'paragraph' ? (
                <p key={`paragraph-${index}`} className="whitespace-pre-wrap wrap-break-word">
                    {renderInlineText(block.text)}
                </p>
            ) : block.ordered ? (
                <ol key={`list-${index}`} className="list-decimal space-y-1 pl-5">
                    {block.items.map((item, itemIndex) => (
                        <li key={itemIndex} className="wrap-break-word pl-1">{renderInlineText(item)}</li>
                    ))}
                </ol>
            ) : (
                <ul key={`list-${index}`} className="list-disc space-y-1 pl-5">
                    {block.items.map((item, itemIndex) => (
                        <li key={itemIndex} className="wrap-break-word pl-1">{renderInlineText(item)}</li>
                    ))}
                </ul>
            ))}
        </div>
    )
}

const Attachment = ({ file }: { file: ChatAttachment }) => {
    if (file.mimeType.startsWith('image/')) {
        return (
            <a href={file.url} target="_blank" rel="noreferrer" className="block min-w-0 max-w-full overflow-hidden rounded-xl">
                <img src={file.url} alt={file.filename} className="block max-h-64 max-w-full rounded-xl object-contain" />
            </a>
        )
    }

    if (file.mimeType.startsWith('video/')) {
        return <video src={file.url} controls className="max-h-64 max-w-full rounded-xl" />
    }

    return (
        <a
            href={file.url}
            target="_blank"
            rel="noreferrer"
            className="flex items-center gap-3 rounded-xl border border-slate-100 bg-slate-50 p-3 text-sm text-violet-600"
        >
            <FileText size={18} />
            <span className="min-w-0 flex-1 truncate">{file.filename}</span>
            <span className="shrink-0 text-[10px] text-slate-400">{formatFileSize(file.size)}</span>
        </a>
    )
}

const Chat = () => {
    const { user } = AuthUser()
    const socket = useRealtimeSocket()
    const { data: connectionData, isLoading: connectionsLoading, isError: connectionsError } = useGetConnections(user?._id)
    const { data: conversationsData, isLoading: conversationsLoading, isError: conversationsError } = useGetConversations()
    const conversations = conversationsData?.conversations ?? EMPTY_CONVERSATIONS
    const connectedUsers = connectionData?.connected ?? EMPTY_CONNECTIONS
    const currentUserId = String(user?._id ?? '')

    const [conversationId, setConversationId] = useState<string | null>(null)
    const [activePartner, setActivePartner] = useState<ChatUser | null>(null)
    const [mobileChatOpen, setMobileChatOpen] = useState(false)
    const [draft, setDraft] = useState('')
    const [files, setFiles] = useState<File[]>([])
    const [chatError, setChatError] = useState('')
    const [aiOpen, setAiOpen] = useState(false)
    const [aiRequest, setAiRequest] = useState('')
    const [aiSuggestion, setAiSuggestion] = useState('')
    const [aiError, setAiError] = useState('')
    const [emojiOpen, setEmojiOpen] = useState(false)
    const [fileInputKey, setFileInputKey] = useState(0)
    const fileInputRef = useRef<HTMLInputElement>(null)
    const messagesContainerRef = useRef<HTMLDivElement>(null)
    const typingTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)
    const typingTimeoutsRef = useRef(new Map<string, ReturnType<typeof setTimeout>>())
    const typingConversationRef = useRef<string | null>(null)
    const draftRef = useRef('')
    const [typingConversations, setTypingConversations] = useState<Record<string, string>>({})

    const openConversation = useOpenConversation()
    const sendMessage = useSendChatMessage()
    const selectedConversation = conversationId === null
        ? conversations[0]
        : conversations.find((conversation) => conversation._id === conversationId)
    const activeConversationId = conversationId === null
        ? selectedConversation?._id ?? null
        : conversationId || null
    const partnerTyping = Boolean(activeConversationId && typingConversations[activeConversationId])
    const activeChatPartner = activePartner ?? selectedConversation?.partner ?? null
    const messagesQuery = useGetChatMessages(activeConversationId)
    const messages = messagesQuery.data?.messages ?? []

    useEffect(() => {
        const container = messagesContainerRef.current
        if (container) {
            container.scrollTo({ top: container.scrollHeight, behavior: 'smooth' })
        }
    }, [messages.length, conversationId, partnerTyping])

    useEffect(() => {
        if (!socket) return
        const typingTimeouts = typingTimeoutsRef.current
        const handleTyping = (payload: {
            conversationId: string
            userId: string
            isTyping: boolean
        }) => {
            if (payload.userId === currentUserId) return

            const existingTimeout = typingTimeouts.get(payload.conversationId)
            if (existingTimeout) clearTimeout(existingTimeout)
            if (payload.isTyping) {
                setTypingConversations((current) => ({ ...current, [payload.conversationId]: payload.userId }))
                const timeout = setTimeout(() => {
                    setTypingConversations((current) => {
                        if (current[payload.conversationId] !== payload.userId) return current
                        const next = { ...current }
                        delete next[payload.conversationId]
                        return next
                    })
                    typingTimeouts.delete(payload.conversationId)
                }, 3000)
                typingTimeouts.set(payload.conversationId, timeout)
            } else {
                typingTimeouts.delete(payload.conversationId)
                setTypingConversations((current) => {
                    if (current[payload.conversationId] !== payload.userId) return current
                    const next = { ...current }
                    delete next[payload.conversationId]
                    return next
                })
            }
        }

        socket.on('chat:typing', handleTyping)
        return () => {
            socket.off('chat:typing', handleTyping)
            typingTimeouts.forEach((timeout) => clearTimeout(timeout))
            typingTimeouts.clear()
        }
    }, [currentUserId, socket])

    useEffect(() => () => {
        if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current)
        if (typingConversationRef.current === activeConversationId && activeConversationId) {
            socket?.emit('chat:typing', { conversationId: activeConversationId, isTyping: false })
            typingConversationRef.current = null
        }
    }, [activeConversationId, socket])

    const handleDraftChange = (value: string) => {
        draftRef.current = value
        setDraft(value)
        if (!socket || !activeConversationId) return

        if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current)
        if (!value.trim()) {
            if (typingConversationRef.current === activeConversationId) {
                socket.emit('chat:typing', { conversationId: activeConversationId, isTyping: false })
                typingConversationRef.current = null
            }
            return
        }

        if (typingConversationRef.current !== activeConversationId) {
            if (typingConversationRef.current) {
                socket.emit('chat:typing', {
                    conversationId: typingConversationRef.current,
                    isTyping: false
                })
            }
            socket.emit('chat:typing', { conversationId: activeConversationId, isTyping: true })
            typingConversationRef.current = activeConversationId
        }

        typingTimeoutRef.current = setTimeout(() => {
            socket.emit('chat:typing', { conversationId: activeConversationId, isTyping: false })
            if (typingConversationRef.current === activeConversationId) {
                typingConversationRef.current = null
            }
            typingTimeoutRef.current = null
        }, 1400)
    }

    const voiceInput = useSpeechToText((transcript) => {
        const currentDraft = draftRef.current
        const nextDraft = `${currentDraft}${currentDraft && !/\s$/.test(currentDraft) ? ' ' : ''}${transcript}`
        handleDraftChange(nextDraft)
    })

    const aiMutation = useMutation({
        mutationKey: ['chat-ai-assist'],
        mutationFn: (payload: ChatAiRequest) => services.createRequest<ChatAiResponse>(
            Routes.CHAT_AI_ASSIST,
            payload
        ),
        onSuccess: (response) => {
            setAiSuggestion(response.text)
            setAiError('')
        },
        onError: (error: unknown) => setAiError(getErrorMessage(error, 'Could not get an AI suggestion.'))
    })

    const selectConversation = (id: string, partner: ChatUser) => {
        setChatError('')
        setConversationId(id)
        setActivePartner(partner)
        setMobileChatOpen(true)
        setFiles([])
        draftRef.current = ''
        setDraft('')
    }

    const startConversation = (partner: ChatUser) => {
        setChatError('')
        setConversationId('')
        setActivePartner(partner)
        setMobileChatOpen(true)
        setFiles([])
        draftRef.current = ''
        setDraft('')
        openConversation.mutate(partner._id, {
            onSuccess: (response) => setConversationId(response.conversationId),
            onError: (error: unknown) => setChatError(getErrorMessage(error, 'Could not open this conversation.'))
        })
    }

    const addFiles = (selectedFiles: FileList | null) => {
        if (!selectedFiles?.length) return
        const nextFiles = Array.from(selectedFiles)
        const invalidFile = nextFiles.find((file) => file.size > MAX_FILE_SIZE)
        if (invalidFile) {
            setChatError(`${invalidFile.name} is larger than the 25 MB per-file limit.`)
            setFileInputKey((key) => key + 1)
            return
        }
        if (files.length + nextFiles.length > MAX_FILES) {
            setChatError(`You can attach up to ${MAX_FILES} files per message.`)
            setFileInputKey((key) => key + 1)
            return
        }
        setChatError('')
        setFiles((current) => [...current, ...nextFiles])
        setFileInputKey((key) => key + 1)
    }

    const handleSend = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault()
        if (!activeConversationId || (!draft.trim() && files.length === 0) || sendMessage.isPending) return
        if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current)
        if (typingConversationRef.current === activeConversationId) {
            socket?.emit('chat:typing', { conversationId: activeConversationId, isTyping: false })
            typingConversationRef.current = null
        }

        const formData = new FormData()
        formData.append('text', draft.trim())
        files.forEach((file) => formData.append('attachments', file))
        setChatError('')
        sendMessage.mutate({ conversationId: activeConversationId, formData }, {
            onSuccess: () => {
                draftRef.current = ''
                setDraft('')
                setFiles([])
                setFileInputKey((key) => key + 1)
            },
            onError: (error: unknown) => setChatError(getErrorMessage(error, 'Could not send this message.'))
        })
    }

    const requestAiSuggestion = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault()
        if (!aiRequest.trim()) {
            setAiError('Describe the kind of reply you need.')
            return
        }

        const history = messages
            .filter((message) => message.text.trim())
            .slice(-12)
            .map((message) => ({
                role: getSenderId(message.sender) === currentUserId ? 'user' as const : 'model' as const,
                text: message.text
            }))

        setAiError('')
        aiMutation.mutate({ request: aiRequest.trim(), history })
    }

    const existingConversationIds = new Set(conversations.map((conversation) => conversation.partner._id))

    return (
        <section className="flex h-full min-h-0 w-full flex-1">
            <div className="grid h-full min-h-0 w-full flex-1 grid-rows-[minmax(0,1fr)] overflow-hidden rounded-3xl border border-slate-100 bg-white shadow-sm lg:grid-cols-[290px_minmax(0,1fr)] lg:grid-rows-1">
                <aside className={`${mobileChatOpen ? 'hidden' : 'flex'} h-full min-h-0 flex-col border-b border-slate-100 lg:flex lg:border-b-0 lg:border-r`}>
                    <div className="border-b border-slate-100 p-5">
                        <div className="flex items-center gap-2">
                            <MessageCircle size={19} className="text-violet-500" />
                            <h2 className="font-semibold text-slate-900">Messages</h2>
                        </div>
                        <p className="mt-2 text-xs text-slate-500">Only approved connections can chat.</p>
                    </div>

                    <div className="min-h-0 flex-1 space-y-5 overflow-y-auto p-3">
                        <div>
                            <p className="px-2 pb-2 text-[10px] font-semibold uppercase tracking-wider text-slate-400">Conversations</p>
                            {conversationsLoading ? (
                                <p className="px-2 py-3 text-xs text-slate-500">Loading conversations...</p>
                            ) : conversationsError ? (
                                <p className="px-2 py-3 text-xs text-rose-400">Could not load conversations.</p>
                            ) : conversations.length ? conversations.map((conversation) => (
                                <button
                                    key={conversation._id}
                                    type="button"
                                    onClick={() => selectConversation(conversation._id, conversation.partner)}
                                    className={`mb-1 flex w-full items-center gap-3 rounded-xl p-3 text-left transition
                                        ${activeConversationId === conversation._id ? 'bg-violet-50' : 'hover:bg-slate-50'}`}
                                >
                                    <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-violet-500 text-sm font-semibold text-white">
                                        {conversation.partner.avatar
                                            ? <img src={conversation.partner.avatar} alt="" className="h-full w-full object-cover" />
                                            : conversation.partner.name?.[0]?.toUpperCase() || 'U'}
                                    </div>
                                    <div className="min-w-0 flex-1">
                                        <p className="truncate text-sm font-semibold text-slate-900">{conversation.partner.name}</p>
                                        <p className={`truncate text-xs ${typingConversations[conversation._id] ? 'font-medium text-violet-600' : 'text-slate-500'}`}>
                                            {typingConversations[conversation._id]
                                                ? 'Typing…'
                                                : conversation.lastMessage?.text || (conversation.lastMessage?.attachments.length ? 'Attachment' : 'Start a conversation')}
                                        </p>
                                    </div>
                                </button>
                            )) : (
                                <p className="px-2 py-3 text-xs text-slate-500">No conversations yet.</p>
                            )}
                        </div>

                        <div>
                            <p className="px-2 pb-2 text-[10px] font-semibold uppercase tracking-wider text-slate-400">Connections</p>
                            {connectionsLoading ? (
                                <p className="px-2 py-3 text-xs text-slate-500">Loading connections...</p>
                            ) : connectionsError ? (
                                <p role="alert" className="px-2 py-3 text-xs text-rose-400">Could not load connections.</p>
                            ) : connectedUsers.length ? connectedUsers.map(({ partner }) => (
                                <button
                                    key={partner._id}
                                    type="button"
                                    disabled={openConversation.isPending}
                                    onClick={() => startConversation(partner)}
                                    className="mb-1 flex w-full items-center gap-3 rounded-xl p-3 text-left transition hover:bg-slate-50 disabled:opacity-60"
                                >
                                    <div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-slate-100 text-xs font-semibold text-violet-600">
                                        {partner.avatar
                                            ? <img src={partner.avatar} alt="" className="h-full w-full object-cover" />
                                            : partner.name?.[0]?.toUpperCase() || 'U'}
                                    </div>
                                    <span className="min-w-0 flex-1 truncate text-sm font-medium text-slate-700">{partner.name}</span>
                                    {existingConversationIds.has(partner._id) && (
                                        <span className="text-[10px] text-slate-400">Open</span>
                                    )}
                                </button>
                            )) : (
                                <p className="px-2 py-3 text-xs leading-5 text-slate-500">
                                    Send a connection request and wait for approval to start a private chat.
                                </p>
                            )}
                        </div>
                    </div>
                </aside>

                <main className={`${mobileChatOpen ? 'flex' : 'hidden'} h-full min-h-0 min-w-0 flex-col lg:flex`}>
                    {activeChatPartner ? (
                        <>
                            <header className="flex shrink-0 items-center justify-between gap-2 border-b border-slate-100 px-3 py-3 sm:px-5 sm:py-4">
                                <div className="flex min-w-0 items-center gap-3">
                                    <button
                                        type="button"
                                        aria-label="Back to conversations"
                                        onClick={() => setMobileChatOpen(false)}
                                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-slate-500 transition hover:bg-violet-50 hover:text-violet-600 lg:hidden"
                                    >
                                        <ChevronLeft size={21} />
                                    </button>
                                    <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-violet-500 text-sm font-semibold text-white">
                                        {activeChatPartner.avatar
                                            ? <img src={activeChatPartner.avatar} alt="" className="h-full w-full object-cover" />
                                            : activeChatPartner.name?.[0]?.toUpperCase() || 'U'}
                                    </div>
                                    <div className="min-w-0">
                                        <h3 className="truncate text-sm font-semibold text-slate-900">{activeChatPartner.name}</h3>
                                        <p className="text-xs text-teal-400">Private chat · approved connection</p>
                                    </div>
                                </div>
                                <button
                                    type="button"
                                    aria-expanded={aiOpen}
                                    onClick={() => setAiOpen((open) => !open)}
                                    className="flex shrink-0 items-center gap-2 rounded-xl border border-slate-100 px-3 py-2 text-xs font-semibold text-violet-600 transition hover:bg-violet-50"
                                >
                                    <Sparkles size={15} />
                                    <span className="hidden sm:inline">AI assist</span>
                                </button>
                            </header>

                            {aiOpen && (
                                <section className="border-b border-slate-100 bg-violet-50/40 p-4">
                                    <p className="mb-2 text-[11px] leading-5 text-slate-500">
                                        AI uses up to 12 recent text messages for context when you request a suggestion.
                                        It never sends a reply for you.
                                    </p>
                                    <form onSubmit={requestAiSuggestion} className="flex gap-2">
                                        <input
                                            value={aiRequest}
                                            onChange={(event) => setAiRequest(event.target.value)}
                                            maxLength={1500}
                                            placeholder="Ask for a reply idea..."
                                            className="min-w-0 flex-1 rounded-xl border border-slate-100 bg-slate-50 px-3 py-2 text-sm text-slate-900"
                                        />
                                        <button
                                            type="submit"
                                            disabled={aiMutation.isPending}
                                            className="rounded-xl bg-violet-500 px-3 py-2 text-xs font-semibold text-white disabled:opacity-60"
                                        >
                                            {aiMutation.isPending ? 'Thinking...' : 'Ask'}
                                        </button>
                                    </form>
                                    {aiError && <p role="alert" className="mt-2 text-xs text-rose-400">{aiError}</p>}
                                    {aiSuggestion && (
                                        <div className="mt-3 rounded-xl border border-slate-100 bg-white p-3">
                                            <p className="whitespace-pre-wrap text-sm leading-5 text-slate-700">{aiSuggestion}</p>
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    draftRef.current = aiSuggestion
                                                    setDraft(aiSuggestion)
                                                    setAiOpen(false)
                                                }}
                                                className="mt-3 text-xs font-semibold text-violet-600 hover:underline"
                                            >
                                                Use this suggestion
                                            </button>
                                        </div>
                                    )}
                                </section>
                            )}

                            <div
                                ref={messagesContainerRef}
                                className="min-h-0 flex-1 touch-pan-y space-y-4 overflow-x-hidden overflow-y-auto overscroll-contain bg-transparent p-4 sm:p-6"
                            >
                                {messagesQuery.isLoading ? (
                                    <p className="py-8 text-center text-sm text-slate-500">Loading messages...</p>
                                ) : messagesQuery.isError ? (
                                    <p role="alert" className="py-8 text-center text-sm text-rose-400">Could not load messages.</p>
                                ) : messages.length ? messages.map((message) => {
                                    const mine = getSenderId(message.sender) === currentUserId
                                    const sender = typeof message.sender === 'string' ? undefined : message.sender
                                    return (
                                        <div key={message._id} className={`flex min-w-0 w-full ${mine ? 'justify-end' : 'justify-start'}`}>
                                            <article className={`flex min-w-0 w-fit max-w-[85%] flex-col space-y-2 sm:max-w-[75%] xl:max-w-3xl ${mine ? 'items-end' : 'items-start'}`}>
                                                <div className={`min-w-0 max-w-full overflow-hidden rounded-2xl px-4 py-3 wrap-anywhere ${mine ? 'rounded-br-md bg-violet-500 text-white' : 'rounded-bl-md border border-slate-100 bg-white text-slate-700'}`}>
                                                    {message.text && <MessageText text={message.text} />}
                                                    {message.attachments?.length > 0 && (
                                                        <div className={`mt-2 space-y-2 ${message.text ? 'border-t border-white/15 pt-2' : ''}`}>
                                                            {message.attachments.map((file, index) => (
                                                                <Attachment key={`${file.filename}-${index}`} file={file} />
                                                            ))}
                                                        </div>
                                                    )}
                                                </div>
                                                <p className={`text-[10px] text-slate-400 ${mine ? 'text-right' : 'text-left'}`}>
                                                    {!mine && sender?.name ? `${sender.name} · ` : ''}{formatTime(message.createdAt)}
                                                </p>
                                            </article>
                                        </div>
                                    )
                                }) : (
                                    <div className="grid h-full place-items-center py-10 text-center">
                                        <div>
                                            <MessageCircle size={27} className="mx-auto mb-3 text-slate-400" />
                                            <p className="text-sm font-medium text-slate-700">Say hello to {activeChatPartner.name}</p>
                                            <p className="mt-1 text-xs text-slate-500">Messages and attachments are private to this conversation.</p>
                                        </div>
                                    </div>
                                )}
                                {partnerTyping && (
                                    <p role="status" className="w-fit rounded-2xl rounded-bl-md border border-slate-100 bg-white px-4 py-2 text-xs text-slate-500">
                                        {activeChatPartner.name} is typing…
                                    </p>
                                )}
                            </div>

                            {files.length > 0 && (
                                <div className="flex flex-wrap gap-2 border-t border-slate-100 px-4 py-3">
                                    {files.map((file, index) => (
                                        <span key={`${file.name}-${index}`} className="flex max-w-full items-center gap-2 rounded-lg bg-slate-100 px-2.5 py-1.5 text-xs text-slate-600">
                                            <Paperclip size={13} />
                                            <span className="max-w-40 truncate">{file.name}</span>
                                            <button
                                                type="button"
                                                aria-label={`Remove ${file.name}`}
                                                onClick={() => setFiles((current) => current.filter((_, fileIndex) => fileIndex !== index))}
                                                className="text-slate-400 hover:text-rose-400"
                                            >
                                                <X size={13} />
                                            </button>
                                        </span>
                                    ))}
                                </div>
                            )}

                            {chatError && <p role="alert" className="px-4 pt-2 text-xs text-rose-400">{chatError}</p>}

                            <form onSubmit={handleSend} className="shrink-0 border-t border-slate-100 p-3 sm:p-4">
                                <div className="flex items-end gap-2">
                                    <div className="relative flex gap-1 pb-1">
                                        <button
                                            type="button"
                                            aria-label="Add attachments"
                                            onClick={() => fileInputRef.current?.click()}
                                            className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-50 hover:text-violet-600"
                                        >
                                            <ImagePlus size={19} />
                                        </button>
                                        <input
                                            key={fileInputKey}
                                            ref={fileInputRef}
                                            type="file"
                                            multiple
                                            accept={ACCEPTED_FILES}
                                            className="hidden"
                                            onChange={(event) => addFiles(event.target.files)}
                                        />
                                        <button
                                            type="button"
                                            aria-label="Choose an emoji"
                                            aria-expanded={emojiOpen}
                                            onClick={() => setEmojiOpen((open) => !open)}
                                            className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-50 hover:text-violet-600"
                                        >
                                            <Smile size={19} />
                                        </button>
                                        <button
                                            type="button"
                                            aria-label={voiceInput.transcribing ? 'Transcribing voice input' : voiceInput.listening ? 'Stop voice input' : 'Start voice input'}
                                            aria-pressed={voiceInput.listening}
                                            title={voiceInput.supported ? 'Speak to add message text' : 'Voice input is not supported by this browser'}
                                            disabled={!voiceInput.supported || voiceInput.transcribing}
                                            onClick={voiceInput.toggle}
                                            className={`rounded-lg p-2 transition disabled:cursor-not-allowed disabled:opacity-40 ${voiceInput.listening ? 'text-rose-600 hover:bg-rose-50' : 'text-slate-500 hover:bg-slate-50 hover:text-violet-600'}`}
                                        >
                                            {voiceInput.listening ? <MicOff size={19} /> : <Mic size={19} />}
                                        </button>
                                        {emojiOpen && (
                                            <div className="absolute bottom-full left-0 z-20 mb-2 grid w-64 grid-cols-4 gap-1 rounded-xl border border-slate-100 bg-white p-2 shadow-xl">
                                                {EMOJIS.map((emoji) => (
                                                    <button
                                                        key={emoji}
                                                        type="button"
                                                        aria-label={`Add ${emoji}`}
                                                        onClick={() => {
                                                            handleDraftChange(`${draftRef.current}${emoji}`)
                                                            setEmojiOpen(false)
                                                        }}
                                                        className="flex h-10 w-10 items-center justify-center rounded-lg text-xl hover:bg-slate-50"
                                                    >
                                                        {emoji}
                                                    </button>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                    <textarea
                                        value={draft}
                                        onChange={(event) => handleDraftChange(event.target.value)}
                                        maxLength={2000}
                                        rows={1}
                                        placeholder="Write a message..."
                                        className="max-h-32 min-h-11 min-w-0 flex-1 resize-y rounded-xl border border-slate-100 bg-slate-50 px-3 py-3 text-sm text-slate-900 outline-none focus:border-violet-500"
                                    />
                                    <button
                                        type="submit"
                                        disabled={sendMessage.isPending || (!draft.trim() && files.length === 0) || !activeConversationId}
                                        aria-label="Send message"
                                        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-violet-500 text-white transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
                                    >
                                        <Send size={17} />
                                    </button>
                                </div>
                                <p className="mt-2 text-[10px] text-slate-400">
                                    Up to 8 images, videos, PDFs, or common documents · 25 MB per file
                                </p>
                                {voiceInput.error && (
                                    <p className="mt-2 text-xs text-rose-500" role="status">{voiceInput.error}</p>
                                )}
                            </form>
                        </>
                    ) : (
                        <div className="grid flex-1 place-items-center p-8 text-center">
                            <div>
                                <MessageCircle size={34} className="mx-auto mb-3 text-violet-500" />
                                <h2 className="font-semibold text-slate-900">Your private conversations</h2>
                                <p className="mt-2 max-w-sm text-sm leading-6 text-slate-500">
                                    Connect with another user and wait for their approval. Only approved connections can chat.
                                </p>
                                {openConversation.isPending && <p className="mt-3 text-xs text-slate-500">Opening conversation...</p>}
                                {chatError && <p role="alert" className="mt-3 text-xs text-rose-400">{chatError}</p>}
                            </div>
                        </div>
                    )}
                </main>
            </div>
        </section>
    )
}

export default Chat
