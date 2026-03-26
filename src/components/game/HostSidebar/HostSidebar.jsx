import { useEffect, useRef } from "react"
import { useTranslation } from "react-i18next"
import { useHost } from "@/context/HostContext"
import "./HostSidebar.css"

/** Форматировать время сообщения */
function formatTime(timestamp, lang) {
    const d = new Date(timestamp)
    const locale = lang === "en" ? "en-US" : "ru-RU"
    return d.toLocaleTimeString(locale, {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
    })
}

/**
 * HostSidebar - второй сайдбар (справа) с чатом виртуального ведущего.
 * Ведущий пишет реплики; игроки не могут отвечать.
 */
function HostSidebar() {
    const { messages, isSpeaking } = useHost()
    const { t, i18n } = useTranslation()
    const containerRef = useRef(null)
    const isNearBottomRef = useRef(true)

    const handleScroll = () => {
        const el = containerRef.current
        if (!el) return
        const threshold = 60
        isNearBottomRef.current =
            el.scrollHeight - el.scrollTop - el.clientHeight < threshold
    }

    useEffect(() => {
        const el = containerRef.current
        if (isNearBottomRef.current && el) {
            el.scrollTo?.({ top: el.scrollHeight, behavior: "smooth" })
        }
    }, [messages.length])

    return (
        <aside className="host-sidebar">
            <div className="host-sidebar__header">
                <div className="host-sidebar__avatar">
                    <span className="material-symbols-outlined host-sidebar__avatar-icon">
                        record_voice_over
                    </span>
                </div>
                <div className="host-sidebar__info">
                    <span className="host-sidebar__name">{t("host")}</span>
                    {isSpeaking && (
                        <span className="host-sidebar__speaking">
                            <span className="host-sidebar__speaking-dot"></span>
                            <span className="host-sidebar__speaking-dot"></span>
                            <span className="host-sidebar__speaking-dot"></span>
                        </span>
                    )}
                </div>
            </div>

            <div
                className="host-sidebar__messages"
                ref={containerRef}
                onScroll={handleScroll}
            >
                {messages.length === 0 ? (
                    <div className="host-sidebar__empty">{t("hostSilent")}</div>
                ) : (
                    messages.map((msg, index) => (
                        <div key={msg.id ?? index} className="host-msg">
                            <div className="host-msg__bubble">
                                <p className="host-msg__text">{msg.text}</p>
                            </div>
                            <span className="host-msg__time">
                                {formatTime(msg.timestamp, i18n.language)}
                            </span>
                        </div>
                    ))
                )}
            </div>
        </aside>
    )
}

export default HostSidebar
