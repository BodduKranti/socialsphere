import { ArrowRight, Clipboard, Sparkles } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { isAxiosError } from 'axios'
import { useLocation, useNavigate } from 'react-router'
import { useMutation } from '@tanstack/react-query'
import * as services from '../../services/ApiRequest'
import { Routes } from '../../types'

interface GenerateCopyResponse {
    text: string
}

interface GenerateCopyPayload {
    topic: string
    platform: string
    tone: string
}

const AiStudio = () => {
    const location = useLocation()
    const navigate = useNavigate()
    const initialTopic = typeof location.state?.topic === 'string' ? location.state.topic : ''
    const [topic, setTopic] = useState(initialTopic)
    const [platform, setPlatform] = useState('Instagram')
    const [tone, setTone] = useState('Warm and engaging')
    const [generatedText, setGeneratedText] = useState('')
    const [errorMessage, setErrorMessage] = useState('')
    const [copied, setCopied] = useState(false)

    const generateCopy = useMutation({
        mutationFn: (payload: GenerateCopyPayload) => services.createRequest<
            GenerateCopyResponse,
            GenerateCopyPayload
        >(Routes.AI_GENERATE_POST, payload),
        onSuccess: (response) => {
            setGeneratedText(response.text)
            setErrorMessage('')
            setCopied(false)
        },
        onError: (error: unknown) => {
            const message = isAxiosError<{ message?: string }>(error)
                ? error.response?.data?.message
                : undefined
            const missingConfiguration = isAxiosError(error) && error.response?.status === 503
            setErrorMessage(missingConfiguration
                ? 'AI writing needs GEMINI_API_KEY configured in the backend environment. Restart the backend after adding it.'
                : message || 'Could not generate post copy. Please try again.')
        }
    })

    const handleGenerate = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault()
        if (!topic.trim()) {
            setErrorMessage('Describe what your post should be about.')
            return
        }
        setErrorMessage('')
        generateCopy.mutate({ topic: topic.trim(), platform, tone })
    }

    const copyText = async () => {
        try {
            await navigator.clipboard.writeText(generatedText)
            setCopied(true)
        } catch {
            setErrorMessage('Could not access the clipboard. Select and copy the generated text.')
        }
    }

    return (
        <section className="w-full space-y-6">
            <header className="rounded-3xl border border-slate-100 bg-white p-7 shadow-sm sm:p-9">
                <div className="mb-5 inline-flex rounded-2xl bg-violet-50 p-3 text-violet-600">
                    <Sparkles size={24} />
                </div>
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-violet-500">Creator toolkit</p>
                <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">AI writing studio</h2>
                <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">
                    Turn an idea or rough draft into a post tailored to your platform and tone.
                </p>
            </header>

            <div className="grid gap-6 lg:grid-cols-2">
                <form onSubmit={handleGenerate} className="space-y-5 rounded-3xl border border-slate-100 bg-white p-6 shadow-sm sm:p-7">
                    <label className="block space-y-2">
                        <span className="text-sm font-semibold text-slate-800">What should the post say?</span>
                        <textarea
                            value={topic}
                            onChange={(event) => setTopic(event.target.value)}
                            maxLength={1500}
                            rows={7}
                            placeholder="Share your idea, product, announcement, or rough draft..."
                            className="w-full resize-y rounded-xl border border-slate-100 bg-slate-50 p-4 text-sm text-slate-900 outline-none focus:border-violet-500"
                        />
                    </label>

                    <div className="grid gap-4 sm:grid-cols-2">
                        <label className="space-y-2 text-sm font-semibold text-slate-800">
                            Platform
                            <select
                                value={platform}
                                onChange={(event) => setPlatform(event.target.value)}
                                className="block w-full rounded-xl border border-slate-100 bg-slate-50 px-3 py-3 text-sm font-normal text-slate-700"
                            >
                                {['Instagram', 'Facebook', 'TikTok', 'LinkedIn', 'X', 'General'].map((item) => (
                                    <option key={item}>{item}</option>
                                ))}
                            </select>
                        </label>
                        <label className="space-y-2 text-sm font-semibold text-slate-800">
                            Tone
                            <select
                                value={tone}
                                onChange={(event) => setTone(event.target.value)}
                                className="block w-full rounded-xl border border-slate-100 bg-slate-50 px-3 py-3 text-sm font-normal text-slate-700"
                            >
                                {['Warm and engaging', 'Professional', 'Witty', 'Inspirational', 'Concise'].map((item) => (
                                    <option key={item}>{item}</option>
                                ))}
                            </select>
                        </label>
                    </div>

                    {errorMessage && <p role="alert" className="text-sm text-rose-400">{errorMessage}</p>}

                    <button
                        type="submit"
                        disabled={generateCopy.isPending}
                        className="accent-gradient flex w-full items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold text-white transition disabled:cursor-wait disabled:opacity-70"
                    >
                        <Sparkles size={17} />
                        {generateCopy.isPending ? 'Writing your post...' : 'Ask AI to write'}
                    </button>
                </form>

                <section className="flex min-h-80 flex-col rounded-3xl border border-slate-100 bg-white p-6 shadow-sm sm:p-7" aria-label="Generated post">
                    <div className="flex items-center justify-between gap-3">
                        <div>
                            <h3 className="font-semibold text-slate-900">Your draft</h3>
                            <p className="mt-1 text-xs text-slate-500">Review and edit before sharing.</p>
                        </div>
                        {generatedText && (
                            <button
                                type="button"
                                onClick={copyText}
                                className="flex items-center gap-2 rounded-lg border border-slate-100 px-3 py-2 text-xs font-semibold text-slate-600 transition hover:bg-slate-50"
                            >
                                <Clipboard size={14} />
                                {copied ? 'Copied' : 'Copy'}
                            </button>
                        )}
                    </div>
                    <div className="mt-5 flex-1 whitespace-pre-wrap rounded-xl bg-slate-50 p-4 text-sm leading-6 text-slate-700">
                        {generatedText || 'Your generated post will appear here.'}
                    </div>
                    {generatedText && (
                        <button
                            type="button"
                            onClick={() => navigate('/', { state: { generatedText } })}
                            className="mt-4 flex items-center justify-center gap-2 rounded-xl bg-violet-500 px-4 py-3 text-sm font-semibold text-white transition hover:brightness-110"
                        >
                            Use in a post <ArrowRight size={16} />
                        </button>
                    )}
                    <p className="mt-4 text-[11px] leading-5 text-slate-400">
                        AI suggestions can be inaccurate. Review the draft before publishing.
                    </p>
                </section>
            </div>
        </section>
    )
}

export default AiStudio
