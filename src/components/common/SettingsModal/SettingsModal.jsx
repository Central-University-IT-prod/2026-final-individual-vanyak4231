import { useEffect, useRef, useCallback } from "react"
import { useTranslation } from "react-i18next"
import { useSettings } from "@/context/SettingsContext"
import { useGameState } from "@/context/GameStateContext"
import { useOnboarding } from "@/context/OnboardingContext"
import { useProfiles } from "@/context/ProfileContext"
import { MAX_PLAYERS } from "@/constants/game"
import { requiresPurchase, getItemId, getShopItem } from "@/constants/shopItems"
import {
    FRAMES,
    ACCESSORIES,
    CARD_BACKGROUNDS,
} from "@/constants/customization"
import PlayerAvatar from "@/components/common/PlayerAvatar/PlayerAvatar"
import { AVAILABLE_ICONS } from "@/constants/icons"
import "./SettingsModal.css"

/* Модальное окно настроек */
function SettingsModal({ isOpen, onClose }) {
    const { t, i18n } = useTranslation()
    const {
        theme,
        setTheme,
        soundEnabled,
        toggleSound,
        soundVolume,
        setSoundVolume,
        playerIcons,
        setPlayerIcon,
        playerFrames,
        setPlayerFrame,
        playerAccessories,
        setPlayerAccessory,
        playerCardBgs,
        setPlayerCardBg,
        hostVoiceEnabled,
        toggleHostVoice,
        hostTextEnabled,
        toggleHostText,
    } = useSettings()
    const { state: gameState } = useGameState()
    const { resetOnboarding } = useOnboarding()
    const { profiles, hasItem: profileHasItem } = useProfiles()
    const overlayRef = useRef(null)

    // Закрытие по Esc
    useEffect(() => {
        if (!isOpen) return
        const handleKey = (e) => {
            if (e.key === "Escape") onClose()
        }
        window.addEventListener("keydown", handleKey)
        return () => window.removeEventListener("keydown", handleKey)
    }, [isOpen, onClose])

    // Закрытие по клику на оверлей
    const handleOverlayClick = (e) => {
        if (e.target === overlayRef.current) onClose()
    }

    if (!isOpen) return null

    const gamePlayers = gameState?.players ?? []
    const hasGame = gamePlayers.length > 0

    // Заглушки для выбора иконок до начала игры
    const defaultPlayers = Array.from({ length: MAX_PLAYERS }, (_, i) => ({
        name: `${t("player")} ${i + 1}`,
    }))

    const players = hasGame ? gamePlayers : defaultPlayers

    return (
        <div
            className="settings-overlay"
            ref={overlayRef}
            onClick={handleOverlayClick}
        >
            <div
                className="settings-modal"
                role="dialog"
                aria-label={t("settings")}
            >
                <div className="settings-modal__header">
                    <h2 className="settings-modal__title">{t("settings")}</h2>
                    <button
                        type="button"
                        className="settings-modal__close"
                        onClick={onClose}
                        aria-label={t("close")}
                    >
                        <span className="material-symbols-outlined">close</span>
                    </button>
                </div>

                {/* Тема */}
                <ThemeSection theme={theme} setTheme={setTheme} t={t} />

                {/* Язык */}
                <section className="settings-section">
                    <h3 className="settings-section__title">{t("language")}</h3>
                    <div className="settings-theme-toggle">
                        <button
                            type="button"
                            className={`settings-theme-btn${i18n.language === "ru" ? " settings-theme-btn--active" : ""}`}
                            onClick={() => i18n.changeLanguage("ru")}
                        >
                            🇷🇺 Русский
                        </button>
                        <button
                            type="button"
                            className={`settings-theme-btn${i18n.language === "en" ? " settings-theme-btn--active" : ""}`}
                            onClick={() => i18n.changeLanguage("en")}
                        >
                            🇬🇧 English
                        </button>
                    </div>
                </section>

                {/* Звук */}
                <SoundSection
                    soundEnabled={soundEnabled}
                    toggleSound={toggleSound}
                    soundVolume={soundVolume}
                    setSoundVolume={setSoundVolume}
                    t={t}
                />

                {/* Персонажи */}
                <IconsSection
                    players={players}
                    playerIcons={playerIcons}
                    setPlayerIcon={setPlayerIcon}
                    t={t}
                />

                {/* Кастомизация */}
                <CustomizationSection
                    players={players}
                    gamePlayers={gamePlayers}
                    profiles={profiles}
                    profileHasItem={profileHasItem}
                    playerFrames={playerFrames}
                    setPlayerFrame={setPlayerFrame}
                    playerAccessories={playerAccessories}
                    setPlayerAccessory={setPlayerAccessory}
                    playerCardBgs={playerCardBgs}
                    setPlayerCardBg={setPlayerCardBg}
                    t={t}
                />

                {/* Ведущий */}
                <HostSection
                    hostVoiceEnabled={hostVoiceEnabled}
                    toggleHostVoice={toggleHostVoice}
                    hostTextEnabled={hostTextEnabled}
                    toggleHostText={toggleHostText}
                    t={t}
                />

                {/* Онбординг */}
                <section className="settings-section">
                    <h3 className="settings-section__title">
                        {t("onboarding")}
                    </h3>
                    <button
                        type="button"
                        className="settings-onboarding-btn"
                        onClick={() => {
                            resetOnboarding()
                            onClose()
                        }}
                    >
                        <span className="material-symbols-outlined">
                            replay
                        </span>
                        {t("showOnboarding")}
                    </button>
                </section>
            </div>
        </div>
    )
}

/** Секция переключения темы */
function ThemeSection({ theme, setTheme, t }) {
    return (
        <section className="settings-section">
            <h3 className="settings-section__title">{t("themeSection")}</h3>
            <div className="settings-theme-toggle">
                <button
                    type="button"
                    className={`settings-theme-btn${theme === "light" ? " settings-theme-btn--active" : ""}`}
                    onClick={() => setTheme("light")}
                >
                    <span className="material-symbols-outlined">
                        light_mode
                    </span>
                    {t("lightTheme")}
                </button>
                <button
                    type="button"
                    className={`settings-theme-btn${theme === "dark" ? " settings-theme-btn--active" : ""}`}
                    onClick={() => setTheme("dark")}
                >
                    <span className="material-symbols-outlined">dark_mode</span>
                    {t("darkTheme")}
                </button>
            </div>
        </section>
    )
}

/** Кастомный слайдер громкости */
function VolumeSlider({ value, onChange, disabled }) {
    const trackRef = useRef(null)
    const dragging = useRef(false)

    const calcValue = useCallback(
        (e) => {
            if (!trackRef.current) return value
            const rect = trackRef.current.getBoundingClientRect()
            const clientX = e.touches ? e.touches[0].clientX : e.clientX
            const ratio = Math.max(
                0,
                Math.min(1, (clientX - rect.left) / rect.width),
            )
            return Math.round(ratio * 100)
        },
        [value],
    )

    const handlePointerDown = useCallback(
        (e) => {
            if (disabled) return
            e.preventDefault()
            dragging.current = true
            onChange(calcValue(e))

            const handleMove = (ev) => {
                if (!dragging.current) return
                ev.preventDefault()
                onChange(calcValue(ev))
            }

            const handleUp = () => {
                dragging.current = false
                document.removeEventListener("mousemove", handleMove)
                document.removeEventListener("mouseup", handleUp)
                document.removeEventListener("touchmove", handleMove)
                document.removeEventListener("touchend", handleUp)
            }

            document.addEventListener("mousemove", handleMove)
            document.addEventListener("mouseup", handleUp)
            document.addEventListener("touchmove", handleMove, {
                passive: false,
            })
            document.addEventListener("touchend", handleUp)
        },
        [disabled, onChange, calcValue],
    )

    return (
        <div
            ref={trackRef}
            className={`volume-slider${disabled ? " volume-slider--disabled" : ""}`}
            onMouseDown={handlePointerDown}
            onTouchStart={handlePointerDown}
        >
            <div
                className="volume-slider__fill"
                style={{ width: `${value}%` }}
            />
            <div
                className="volume-slider__thumb"
                style={{ left: `${value}%` }}
            />
        </div>
    )
}

/** Секция настроек звука */
function SoundSection({
    soundEnabled,
    toggleSound,
    soundVolume,
    setSoundVolume,
    t,
}) {
    return (
        <section className="settings-section">
            <h3 className="settings-section__title">{t("soundSection")}</h3>
            <div className="settings-sound">
                <label className="settings-sound__toggle">
                    <input
                        type="checkbox"
                        checked={soundEnabled}
                        onChange={toggleSound}
                    />
                    <span></span>
                    <span>{soundEnabled ? t("soundOn") : t("soundOff")}</span>
                </label>
                <div className="settings-sound__volume">
                    <span className="material-symbols-outlined">
                        {soundVolume === 0 || !soundEnabled
                            ? "volume_off"
                            : soundVolume < 50
                              ? "volume_down"
                              : "volume_up"}
                    </span>
                    <VolumeSlider
                        value={soundVolume}
                        onChange={setSoundVolume}
                        disabled={!soundEnabled}
                    />
                    <span className="settings-sound__value">
                        {soundVolume}%
                    </span>
                </div>
            </div>
        </section>
    )
}

/** Секция выбора иконок персонажей */
function IconsSection({ players, playerIcons, setPlayerIcon, t }) {
    // Иконки, занятые другими игроками
    const takenIcons = Object.values(playerIcons)

    return (
        <section className="settings-section">
            <h3 className="settings-section__title">{t("characters")}</h3>
            <div className="settings-icons">
                {players.map((player, idx) => (
                    <div
                        key={idx}
                        className={`settings-icons__player settings-icons__player--${idx}`}
                    >
                        <span className="settings-icons__name">
                            {player.name}
                        </span>
                        <div className="settings-icons__grid">
                            {AVAILABLE_ICONS.map((icon) => {
                                const isSelected = playerIcons[idx] === icon
                                const isTaken =
                                    !isSelected && takenIcons.includes(icon)
                                return (
                                    <button
                                        key={icon}
                                        type="button"
                                        className={`settings-icon-btn${isSelected ? " settings-icon-btn--selected" : ""}${isTaken ? " settings-icon-btn--taken" : ""}`}
                                        onClick={() => setPlayerIcon(idx, icon)}
                                        disabled={isTaken}
                                        title={icon}
                                    >
                                        <span className="material-symbols-outlined">
                                            {icon}
                                        </span>
                                    </button>
                                )
                            })}
                        </div>
                    </div>
                ))}
            </div>
        </section>
    )
}

/** Секция настроек ведущего */
const FRAME_KEYS = Object.keys(FRAMES)
const FRAME_LABELS = Object.fromEntries(
    Object.entries(FRAMES).map(([k, v]) => [k, v.label]),
)
const ACCESSORY_KEYS = Object.keys(ACCESSORIES)
const ACCESSORY_LABELS = Object.fromEntries(
    Object.entries(ACCESSORIES).map(([k, v]) => [k, v.label]),
)
const CARD_BG_OPTIONS = Object.entries(CARD_BACKGROUNDS).map(
    ([value, data]) => ({
        value,
        label: data.label,
    }),
)

function CustomizationSection({
    players,
    gamePlayers,
    profiles,
    profileHasItem,
    playerFrames,
    setPlayerFrame,
    playerAccessories,
    setPlayerAccessory,
    playerCardBgs,
    setPlayerCardBg,
    t,
}) {
    /** Проверка, может ли игрок idx использовать предмет (type, value) */
    const canUse = (idx, type, value) => {
        if (!requiresPurchase(type, value)) return true // "none" / empty - бесплатно
        const profileId = gamePlayers[idx]?.profileId
        if (!profileId) return false // Гость не может использовать платные
        const itemId = getItemId(type, value)
        return itemId ? profileHasItem(profileId, itemId) : true
    }

    const renderLock = (type, value) => {
        const item = getShopItem(getItemId(type, value))
        if (!item) return null
        return (
            <span className="settings-chip-lock" title={`${item.price} coins`}>
                <span
                    className="material-symbols-outlined"
                    style={{ fontSize: "14px" }}
                >
                    lock
                </span>
            </span>
        )
    }

    return (
        <section className="settings-section">
            <h3 className="settings-section__title">{t("customization")}</h3>
            <div className="settings-customization">
                {players.map((player, idx) => (
                    <div
                        key={idx}
                        className={`settings-custom-player settings-icons__player--${idx}${playerCardBgs[idx] ? " settings-card-bg--" + playerCardBgs[idx] : ""}`}
                    >
                        <span className="settings-icons__name">
                            <PlayerAvatar playerIdx={idx} size={24} />
                            {player.name}
                        </span>

                        <div className="settings-custom-row">
                            <span className="settings-custom-label">
                                {t("frameLabel")}
                            </span>
                            <div className="settings-chip-group">
                                {FRAME_KEYS.map((key) => {
                                    const locked = !canUse(idx, "frame", key)
                                    return (
                                        <button
                                            key={key}
                                            type="button"
                                            className={`settings-chip${(playerFrames[idx] || "none") === key ? " settings-chip--active" : ""}${locked ? " settings-chip--locked" : ""}`}
                                            onClick={() =>
                                                !locked &&
                                                setPlayerFrame(idx, key)
                                            }
                                            disabled={locked}
                                            title={locked ? t("buyInShop") : ""}
                                        >
                                            {t(FRAME_LABELS[key])}
                                            {locked && renderLock("frame", key)}
                                        </button>
                                    )
                                })}
                            </div>
                        </div>

                        <div className="settings-custom-row">
                            <span className="settings-custom-label">
                                {t("accessoryLabel")}
                            </span>
                            <div className="settings-chip-group">
                                {ACCESSORY_KEYS.map((key) => {
                                    const locked = !canUse(
                                        idx,
                                        "accessory",
                                        key,
                                    )
                                    return (
                                        <button
                                            key={key}
                                            type="button"
                                            className={`settings-chip${(playerAccessories[idx] || "none") === key ? " settings-chip--active" : ""}${locked ? " settings-chip--locked" : ""}`}
                                            onClick={() =>
                                                !locked &&
                                                setPlayerAccessory(idx, key)
                                            }
                                            disabled={locked}
                                            title={locked ? t("buyInShop") : ""}
                                        >
                                            {t(ACCESSORY_LABELS[key])}
                                            {locked &&
                                                renderLock("accessory", key)}
                                        </button>
                                    )
                                })}
                            </div>
                        </div>

                        <div className="settings-custom-row">
                            <span className="settings-custom-label">
                                {t("cardBgLabel")}
                            </span>
                            <div className="settings-chip-group">
                                {CARD_BG_OPTIONS.map((opt) => {
                                    const locked = !canUse(
                                        idx,
                                        "cardBg",
                                        opt.value,
                                    )
                                    return (
                                        <button
                                            key={opt.value}
                                            type="button"
                                            className={`settings-chip${(playerCardBgs[idx] || "") === opt.value ? " settings-chip--active" : ""}${locked ? " settings-chip--locked" : ""}`}
                                            onClick={() =>
                                                !locked &&
                                                setPlayerCardBg(idx, opt.value)
                                            }
                                            disabled={locked}
                                            title={locked ? t("buyInShop") : ""}
                                        >
                                            {t(opt.label)}
                                            {locked &&
                                                renderLock("cardBg", opt.value)}
                                        </button>
                                    )
                                })}
                            </div>
                        </div>
                    </div>
                ))}
            </div>
        </section>
    )
}

function HostSection({
    hostVoiceEnabled,
    toggleHostVoice,
    hostTextEnabled,
    toggleHostText,
    t,
}) {
    return (
        <section className="settings-section">
            <h3 className="settings-section__title">{t("hostSection")}</h3>
            <div className="settings-host">
                <label className="settings-sound__toggle">
                    <input
                        type="checkbox"
                        checked={hostVoiceEnabled}
                        onChange={toggleHostVoice}
                    />
                    <span></span>
                    <span>{t("hostVoice")}</span>
                </label>
                <label className="settings-sound__toggle">
                    <input
                        type="checkbox"
                        checked={hostTextEnabled}
                        onChange={toggleHostText}
                    />
                    <span></span>
                    <span>{t("hostText")}</span>
                </label>
            </div>
        </section>
    )
}

export default SettingsModal
