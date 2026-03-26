import { useSettings } from "@/context/SettingsContext"
import { FRAMES, ACCESSORIES } from "@/constants/customization"
import "./PlayerAvatar.css"

export default function PlayerAvatar({ playerIdx, size = 32, className = "" }) {
    const { playerIcons, playerFrames, playerAccessories } = useSettings()

    const icon = playerIcons[playerIdx]
    const frame = playerFrames[playerIdx] || "none"
    const accessory = playerAccessories[playerIdx] || "none"

    if (!icon && frame === "none" && accessory === "none") return null

    const frameStyle = FRAMES[frame]?.style || {}
    const accIcon = ACCESSORIES[accessory]?.icon

    return (
        <span
            className={`player-avatar player-avatar--${playerIdx} ${className}`}
            style={{
                width: size,
                height: size,
                ...frameStyle,
                "--player-avatar-icon-size": `calc(${size}px * var(--player-avatar-icon-scale))`,
                "--player-avatar-accessory-size": `calc(${size}px * var(--player-avatar-accessory-scale))`,
            }}
        >
            {icon && (
                <span
                    className="material-symbols-outlined player-avatar__icon"
                    style={{ fontSize: "var(--player-avatar-icon-size)" }}
                >
                    {icon}
                </span>
            )}
            {accIcon && (
                <span
                    className="material-symbols-outlined player-avatar__accessory"
                    style={{ fontSize: "var(--player-avatar-accessory-size)" }}
                >
                    {accIcon}
                </span>
            )}
        </span>
    )
}
