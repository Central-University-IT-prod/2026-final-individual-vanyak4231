import { useState, useRef, useCallback, useEffect } from "react"

const SpeechRecognition =
    window.SpeechRecognition || window.webkitSpeechRecognition

/**
 * Хук для голосового распознавания ответов через Web Speech API.
 *
 * @param {function} onResult - колбэк, вызываемый с распознанным текстом
 * @param {{ lang?: string }} options - язык распознавания ("ru" | "en", по умолчанию "ru")
 * @returns {{ isListening, isSupported, start, stop, toggle, error }}
 */
export function useSpeechRecognition(onResult, { lang = "ru" } = {}) {
    const [isListening, setIsListening] = useState(false)
    const [error, setError] = useState(null)
    const recognitionRef = useRef(null)
    const onResultRef = useRef(onResult)

    useEffect(() => {
        onResultRef.current = onResult
    }, [onResult])

    const isSupported = Boolean(SpeechRecognition)

    const stop = useCallback(() => {
        if (recognitionRef.current) {
            recognitionRef.current.abort()
            recognitionRef.current = null
        }
        setIsListening(false)
    }, [])

    const startWithLang = useCallback((lang) => {
        return new Promise((resolve) => {
            const recognition = new SpeechRecognition()
            recognition.lang = lang
            recognition.interimResults = false
            recognition.continuous = false
            recognition.maxAlternatives = 1

            recognition.onresult = (event) => {
                const transcript =
                    event.results[0]?.[0]?.transcript?.trim() ?? ""
                if (transcript) {
                    onResultRef.current(transcript)
                }
                resolve({ success: true, transcript })
            }

            recognition.onerror = (event) => {
                // "no-speech" - не ошибка, просто ничего не сказали
                if (event.error === "no-speech" || event.error === "aborted") {
                    resolve({ success: false, error: event.error })
                } else {
                    resolve({ success: false, error: event.error })
                }
            }

            recognition.onend = () => {
                resolve({ success: false, error: null })
            }

            recognitionRef.current = recognition
            recognition.start()
        })
    }, [])

    const recognitionLang = lang === "en" ? "en-US" : "ru-RU"

    const start = useCallback(async () => {
        if (!isSupported) {
            setError("not-supported")
            return
        }

        setError(null)
        setIsListening(true)

        const result = await startWithLang(recognitionLang)
        if (!result.success && result.error && result.error !== "aborted" && result.error !== "no-speech") {
            setError(result.error)
        }

        setIsListening(false)
    }, [isSupported, startWithLang, recognitionLang])

    const toggle = useCallback(() => {
        if (isListening) {
            stop()
        } else {
            start()
        }
    }, [isListening, start, stop])

    // Cleanup при размонтировании
    useEffect(() => {
        return () => {
            if (recognitionRef.current) {
                recognitionRef.current.abort()
                recognitionRef.current = null
            }
        }
    }, [])

    return { isListening, isSupported, start, stop, toggle, error }
}
