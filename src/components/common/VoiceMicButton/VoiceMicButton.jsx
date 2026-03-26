import { useSpeechRecognition } from "@/hooks/useSpeechRecognition"
import { useEffect, useRef } from "react"
import { useTranslation } from "react-i18next"
import "./VoiceMicButton.css"

/**
 * Кнопка микрофона для голосового ввода ответа.
 * Появляется рядом с полем ввода. Если браузер не поддерживает
 * Web Speech API - показывает предупреждение.
 *
 * @param {{ onResult: (text: string) => void, disabled?: boolean }} props
 */
function VoiceMicButton({ onResult, disabled = false }) {
    const { t, i18n } = useTranslation()
    const { isListening, isSupported, toggle, stop, error } =
        useSpeechRecognition(onResult, { lang: i18n.language })

    const warnShownRef = useRef(false)

    // Показать предупреждение один раз, если не поддерживается
    useEffect(() => {
        if (!isSupported && !warnShownRef.current) {
            warnShownRef.current = true
        }
    }, [isSupported])

    // Остановить распознавание при disabled (например, время вышло)
    useEffect(() => {
        if (disabled && isListening) {
            stop()
        }
    }, [disabled, isListening, stop])

    if (!isSupported) {
        return (
            <span
                className="voice-mic-unsupported"
                title={t("voiceUnsupported")}
            >
                <span className="material-symbols-outlined">mic_off</span>
            </span>
        )
    }

    return (
        <button
            type="button"
            className={`voice-mic-btn${isListening ? " listening" : ""}${error ? " has-error" : ""}`}
            onClick={toggle}
            disabled={disabled}
            title={isListening ? t("stopRecording") : t("answerByVoice")}
            aria-label={isListening ? t("stopRecording") : t("answerByVoice")}
        >
            {/* Пульсирующие кольца - всегда в DOM, анимируются через CSS */}
            <span className="voice-mic-ring" />
            <span className="voice-mic-ring" />
            <span className="material-symbols-outlined">
                {isListening ? "mic" : "mic_none"}
            </span>
            {/* Точка записи - всегда в DOM, появляется/исчезает плавно */}
            <span className="voice-mic-dot" />
        </button>
    )
}

export default VoiceMicButton
