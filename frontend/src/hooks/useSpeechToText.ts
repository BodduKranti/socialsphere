import { useEffect, useRef, useState } from 'react'

interface SpeechRecognitionResult {
    readonly isFinal: boolean
    readonly [index: number]: { readonly transcript: string }
}

interface SpeechRecognitionEvent {
    readonly resultIndex: number
    readonly results: ArrayLike<SpeechRecognitionResult>
}

interface SpeechRecognitionErrorEvent {
    readonly error: string
}

interface SpeechRecognitionInstance {
    lang: string
    continuous: boolean
    interimResults: boolean
    onresult: ((event: SpeechRecognitionEvent) => void) | null
    onerror: ((event: SpeechRecognitionErrorEvent) => void) | null
    onend: (() => void) | null
    start: () => void
    stop: () => void
}

type SpeechRecognitionConstructor = new () => SpeechRecognitionInstance

type SpeechWindow = Window & {
    SpeechRecognition?: SpeechRecognitionConstructor
    webkitSpeechRecognition?: SpeechRecognitionConstructor
}

const getSpeechRecognition = () => {
    if (typeof window === 'undefined') return undefined
    const speechWindow = window as SpeechWindow
    return speechWindow.SpeechRecognition ?? speechWindow.webkitSpeechRecognition
}

const getSpeechError = (error: string) => {
    if (error === 'not-allowed' || error === 'service-not-allowed') {
        return 'Microphone access was denied. Allow microphone access and try again.'
    }
    if (error === 'no-speech') return 'No speech detected. Try speaking again.'
    if (error === 'network') return 'Voice recognition is unavailable because of a network error.'
    return 'Voice recognition stopped unexpectedly. Please try again.'
}

const useSpeechToText = (onTranscript: (text: string) => void) => {
    const recognitionRef = useRef<SpeechRecognitionInstance | null>(null)
    const onTranscriptRef = useRef(onTranscript)
    const [listening, setListening] = useState(false)
    const [error, setError] = useState('')
    const supported = Boolean(getSpeechRecognition())

    useEffect(() => {
        onTranscriptRef.current = onTranscript
    }, [onTranscript])

    useEffect(() => () => {
        const recognition = recognitionRef.current
        recognitionRef.current = null
        if (recognition) {
            recognition.onresult = null
            recognition.onerror = null
            recognition.onend = null
            recognition.stop()
        }
    }, [])

    const toggle = () => {
        if (recognitionRef.current) {
            recognitionRef.current.stop()
            return
        }

        const SpeechRecognition = getSpeechRecognition()
        if (!SpeechRecognition) {
            setError('Voice input is not supported by this browser.')
            return
        }

        const recognition = new SpeechRecognition()
        recognition.lang = navigator.language || 'en-US'
        recognition.continuous = true
        recognition.interimResults = false
        recognition.onresult = (event) => {
            for (let index = event.resultIndex; index < event.results.length; index += 1) {
                const result = event.results[index]
                const transcript = result?.[0]?.transcript.trim()
                if (result?.isFinal && transcript) onTranscriptRef.current(transcript)
            }
        }
        recognition.onerror = (event) => {
            if (event.error !== 'aborted') setError(getSpeechError(event.error))
            setListening(false)
        }
        recognition.onend = () => {
            recognitionRef.current = null
            setListening(false)
        }

        try {
            setError('')
            recognitionRef.current = recognition
            recognition.start()
            setListening(true)
        } catch {
            recognitionRef.current = null
            setListening(false)
            setError('Could not start voice input. Check microphone permissions and try again.')
        }
    }

    return { error, listening, supported, toggle }
}

export default useSpeechToText
