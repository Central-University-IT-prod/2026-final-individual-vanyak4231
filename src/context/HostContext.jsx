import {
    createContext,
    useContext,
    useState,
    useCallback,
    useRef,
    useEffect,
} from "react"
import { useSettings } from "@/context/SettingsContext"
import { getHostPhrase } from "@/data/hostPhrases"
import i18n from "@/i18n"

const HostContext = createContext()

/**
 * Найти лучший русский голос из доступных в браузере.
 * @internal exported for testing
 */
export function findBestRussianVoice(voices) {
    const russianVoices = voices.filter(
        (v) => v.lang.startsWith("ru") || v.lang === "ru-RU",
    )
    if (russianVoices.length === 0) return null

    const priorities = [
        // Neural / Natural / Online — самые человечные голоса (Edge, Chrome 110+)
        (v) => /natural/i.test(v.name) && /microsoft/i.test(v.name),
        (v) => /online/i.test(v.name) && /microsoft/i.test(v.name),
        (v) => /natural|neural/i.test(v.name),

        // Google — тоже хорошие
        (v) => /google/i.test(v.name) && /female/i.test(v.name),
        (v) => /google/i.test(v.name) && /male/i.test(v.name),
        (v) => /google/i.test(v.name),

        // Yandex Alice
        (v) => /yandex|alice/i.test(v.name),

        // Любые облачные (не локальные) — обычно качественнее
        (v) => v.localService === false,

        // Microsoft Pavel
        (v) => /microsoft.*pavel/i.test(v.name),

        // Что угодно кроме Irina
        (v) => !/irina/i.test(v.name),

        // Последний вариант
        () => true,
    ]

    for (const predicate of priorities) {
        const match = russianVoices.find(predicate)
        if (match) return match
    }
    return russianVoices[0]
}

/**
 * Найти лучший английский голос из доступных в браузере.
 * @internal exported for testing
 */
export function findBestEnglishVoice(voices) {
    const englishVoices = voices.filter(
        (v) => v.lang.startsWith("en") || v.lang === "en-US" || v.lang === "en-GB",
    )
    if (englishVoices.length === 0) return null

    const priorities = [
        // Neural / Natural / Online — самые человечные
        (v) => /natural/i.test(v.name) && /en.us/i.test(v.lang),
        (v) => /natural|online/i.test(v.name) && /microsoft/i.test(v.name),
        (v) => /natural|neural/i.test(v.name),

        // Google
        (v) => /google/i.test(v.name) && /en.us/i.test(v.lang),
        (v) => /google/i.test(v.name),

        // Облачные
        (v) => v.localService === false && /en.us/i.test(v.lang),
        (v) => v.localService === false,

        // Любой en-US
        (v) => /en.us/i.test(v.lang),

        () => true,
    ]

    for (const predicate of priorities) {
        const match = englishVoices.find(predicate)
        if (match) return match
    }
    return englishVoices[0]
}

const HOST_MESSAGES_KEY = "tvoya-igra-host-messages"

/** @internal exported for testing */
export function loadHostMessages() {
    try {
        const raw = localStorage.getItem(HOST_MESSAGES_KEY)
        const list = raw ? JSON.parse(raw) : []
        // Убедиться, что у каждого сообщения есть уникальный id (старые данные могли без него)
        return list.map((m, i) => ({
            ...m,
            id: m.id != null && typeof m.id === "number" ? m.id : -(i + 1),
        }))
    } catch {
        return []
    }
}

export function HostProvider({ children }) {
    const { hostVoiceEnabled, hostTextEnabled } = useSettings()
    const [messages, setMessages] = useState(loadHostMessages)
    const [isSpeaking, setIsSpeaking] = useState(false)
    const ruVoiceRef = useRef(null)
    const enVoiceRef = useRef(null)
    const idCounterRef = useRef(0)
    const speechQueueRef = useRef([])
    const speakingRef = useRef(false)

    // Инициализация idCounter из сохранённых сообщений
    useEffect(() => {
        if (messages.length > 0) {
            idCounterRef.current = Math.max(...messages.map((m) => m.id))
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [])

    // Сохранение сообщений в localStorage
    useEffect(() => {
        try {
            localStorage.setItem(HOST_MESSAGES_KEY, JSON.stringify(messages))
        } catch {
            /* ignore */
        }
    }, [messages])

    // Инициализация голосов (русский + английский)
    useEffect(() => {
        const loadVoices = () => {
            const voices = window.speechSynthesis?.getVoices() || []
            ruVoiceRef.current = findBestRussianVoice(voices)
            enVoiceRef.current = findBestEnglishVoice(voices)
        }
        loadVoices()
        window.speechSynthesis?.addEventListener?.("voiceschanged", loadVoices)
        return () => {
            window.speechSynthesis?.removeEventListener?.(
                "voiceschanged",
                loadVoices,
            )
            window.speechSynthesis?.cancel()
        }
    }, [])

    // Обработка очереди озвучки
    const processQueue = useCallback(() => {
        if (speakingRef.current || speechQueueRef.current.length === 0) return
        if (!hostVoiceEnabled || !window.speechSynthesis) return

        const item = speechQueueRef.current.shift()
        const text = typeof item === "string" ? item : item.text
        const lang = (typeof item === "string" ? i18n.language : item.lang) || "ru"
        speakingRef.current = true
        setIsSpeaking(true)

        const isEn = lang.startsWith("en")
        const utterance = new SpeechSynthesisUtterance(text)
        const voice = isEn ? enVoiceRef.current : ruVoiceRef.current
        if (voice) {
            utterance.voice = voice
        }
        utterance.lang = isEn ? "en-US" : "ru-RU"
        const isNeural = voice && /natural|neural|online/i.test(voice.name)
        utterance.rate = isNeural ? 1.0 : 0.93
        utterance.pitch = isNeural ? 1.0 : 0.97
        utterance.volume = 1.0

        utterance.onend = () => {
            speakingRef.current = false
            setIsSpeaking(false)
            setTimeout(() => processQueue(), 150)
        }

        utterance.onerror = () => {
            speakingRef.current = false
            setIsSpeaking(false)
            setTimeout(() => processQueue(), 150)
        }

        window.speechSynthesis.speak(utterance)
    }, [hostVoiceEnabled])

    /**
     * Добавить сообщение ведущего.
     * @param {string} text - текст сообщения
     * @param {boolean} [speak=true] - озвучить ли
     */
    const addMessage = useCallback(
        (text, speak = true) => {
            if (!text) return

            // Добавляем текстовое сообщение
            if (hostTextEnabled) {
                const msg = {
                    id: ++idCounterRef.current,
                    text,
                    timestamp: Date.now(),
                }
                setMessages((prev) => [...prev, msg])
            }

            // Добавляем в очередь озвучки с текущим языком
            if (speak && hostVoiceEnabled) {
                speechQueueRef.current.push({ text, lang: i18n.language })
                processQueue()
            }
        },
        [hostTextEnabled, hostVoiceEnabled, processQueue],
    )

    /**
     * Отправить реакцию ведущего по ключу события.
     * @param {string} event - ключ из HOST_PHRASES
     * @param {Object} [replacements] - подстановки
     * @param {boolean} [speak=true] - озвучить ли
     */
    const react = useCallback(
        (event, replacements = {}, speak = true) => {
            const phrase = getHostPhrase(event, replacements)
            addMessage(phrase, speak)
        },
        [addMessage],
    )

    /**
     * Озвучить текст вопроса (без добавления в чат).
     * @param {string} questionText
     */
    const readQuestion = useCallback(
        (questionText) => {
            if (!hostVoiceEnabled || !window.speechSynthesis) return
            speechQueueRef.current.push({ text: questionText, lang: i18n.language })
            processQueue()
        },
        [hostVoiceEnabled, processQueue],
    )

    /** Остановить озвучку */
    const stopSpeaking = useCallback(() => {
        speechQueueRef.current = []
        window.speechSynthesis?.cancel()
        speakingRef.current = false
        setIsSpeaking(false)
    }, [])

    /** Очистить историю сообщений */
    const clearMessages = useCallback(() => {
        setMessages([])
        try {
            localStorage.removeItem(HOST_MESSAGES_KEY)
        } catch {
            /* ignore */
        }
    }, [])

    const value = {
        messages,
        isSpeaking,
        addMessage,
        react,
        readQuestion,
        stopSpeaking,
        clearMessages,
    }

    return <HostContext.Provider value={value}>{children}</HostContext.Provider>
}

export function useHost() {
    const context = useContext(HostContext)
    if (!context) {
        return {
            messages: [],
            isSpeaking: false,
            addMessage: () => {},
            react: () => {},
            readQuestion: () => {},
            stopSpeaking: () => {},
            clearMessages: () => {},
        }
    }
    return context
}
