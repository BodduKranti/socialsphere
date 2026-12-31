import { isAxiosError } from 'axios'
import { useEffect, useRef, useState } from 'react'
import * as services from '../services/ApiRequest'
import { Routes } from '../types'

interface TranscriptionResponse {
    text: string
    language: string
}

const languageTags: Record<string, string> = {
    english: 'en-IN',
    telugu: 'te-IN',
    hindi: 'hi-IN',
    tamil: 'ta-IN',
    malayalam: 'ml-IN',
    marathi: 'mr-IN',
    bhojpuri: 'bho-IN',
    bihari: 'bho-IN',
    en: 'en-IN',
    te: 'te-IN',
    hi: 'hi-IN',
    ta: 'ta-IN',
    ml: 'ml-IN',
    mr: 'mr-IN',
    bho: 'bho-IN',
    bh: 'bho-IN',
    bih: 'bho-IN'
}

const normalizeLanguageTag = (language: string) => {
    const normalized = language.trim()
    if (!normalized) return ''
    const languageCode = normalized.toLowerCase().split('-')[0]
    return languageTags[normalized.toLowerCase()] || languageTags[languageCode] || ''
}

const getTranscriptionError = (error: unknown) => (
    isAxiosError<{ message?: string }>(error)
        ? error.response?.data?.message || 'Could not transcribe this recording.'
        : 'Could not transcribe this recording.'
)

const useSpeechToText = (
    onTranscript: (text: string, language: string) => void,
    onLanguageDetected?: (language: string) => void
) => {
    const recorderRef = useRef<MediaRecorder | null>(null)
    const streamRef = useRef<MediaStream | null>(null)
    const chunksRef = useRef<Blob[]>([])
    const callbacksRef = useRef({ onTranscript, onLanguageDetected })
    const mountedRef = useRef(true)
    const [listening, setListening] = useState(false)
    const [transcribing, setTranscribing] = useState(false)
    const [error, setError] = useState('')
    const supported = typeof navigator !== 'undefined' &&
        Boolean(navigator.mediaDevices?.getUserMedia) &&
        typeof MediaRecorder !== 'undefined'

    useEffect(() => {
        callbacksRef.current = { onTranscript, onLanguageDetected }
    }, [onTranscript, onLanguageDetected])

    useEffect(() => {
        mountedRef.current = true
        return () => {
            mountedRef.current = false
            const recorder = recorderRef.current
            recorderRef.current = null
            if (recorder && recorder.state !== 'inactive') {
                recorder.ondataavailable = null
                recorder.onstop = null
                recorder.onerror = null
                recorder.stop()
            }
            streamRef.current?.getTracks().forEach((track) => track.stop())
            streamRef.current = null
        }
    }, [])

    const toggle = async () => {
        const activeRecorder = recorderRef.current
        if (activeRecorder) {
            setListening(false)
            setTranscribing(true)
            if (activeRecorder.state !== 'inactive') activeRecorder.stop()
            return
        }
        if (transcribing) return
        if (!supported) {
            setError('Voice recording is not supported by this browser.')
            return
        }

        try {
            setError('')
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
            if (!mountedRef.current) {
                stream.getTracks().forEach((track) => track.stop())
                return
            }

            streamRef.current = stream
            const mimeType = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4']
                .find((type) => MediaRecorder.isTypeSupported(type))
            const recorder = mimeType
                ? new MediaRecorder(stream, { mimeType })
                : new MediaRecorder(stream)
            chunksRef.current = []
            recorderRef.current = recorder
            recorder.ondataavailable = (event) => {
                if (event.data.size) chunksRef.current.push(event.data)
            }
            recorder.onerror = () => {
                setError('Microphone recording failed. Check microphone permissions and try again.')
                setListening(false)
                setTranscribing(false)
            }
            recorder.onstop = async () => {
                stream.getTracks().forEach((track) => track.stop())
                streamRef.current = null
                recorderRef.current = null
                if (mountedRef.current) {
                    setListening(false)
                    setTranscribing(true)
                }

                const blob = new Blob(chunksRef.current, { type: recorder.mimeType || 'audio/webm' })
                chunksRef.current = []
                if (!blob.size) {
                    if (mountedRef.current) {
                        setError('No audio was recorded. Try speaking a little longer.')
                        setTranscribing(false)
                    }
                    return
                }

                const extension = blob.type.includes('mp4') ? 'mp4' : 'webm'
                const formData = new FormData()
                formData.append('audio', blob, `voice-input.${extension}`)
                try {
                    const result = await services.createformRequest<TranscriptionResponse, FormData>(
                        Routes.AI_TRANSCRIBE,
                        formData
                    )
                    const language = normalizeLanguageTag(result.language)
                    if (mountedRef.current) {
                        if (!result.text.trim()) setError('No speech could be transcribed from this recording.')
                        else callbacksRef.current.onTranscript(result.text.trim(), language)
                        if (language) callbacksRef.current.onLanguageDetected?.(language)
                    }
                } catch (requestError) {
                    if (mountedRef.current) setError(getTranscriptionError(requestError))
                } finally {
                    if (mountedRef.current) setTranscribing(false)
                }
            }

            recorder.start()
            setListening(true)
        } catch (recordingError) {
            streamRef.current?.getTracks().forEach((track) => track.stop())
            streamRef.current = null
            setListening(false)
            setTranscribing(false)
            setError(recordingError instanceof DOMException && recordingError.name === 'NotAllowedError'
                ? 'Microphone access was denied. Allow microphone access and try again.'
                : 'Could not start voice recording. Check microphone permissions and try again.')
        }
    }

    return { error, listening, supported, transcribing, toggle }
}

export default useSpeechToText
