import { useState } from "react"
import { useNavigate } from "react-router-dom"
import { useTranslation } from "react-i18next"
import {
    PLAYER_KEYS,
    KEY_LABELS,
    MAX_NAME_LENGTH,
    MIN_PLAYERS,
    MAX_PLAYERS,
} from "@/constants/game"
import { useHost } from "@/context/HostContext"
import { useProfiles, MAX_PROFILES } from "@/context/ProfileContext"
import { useSettings } from "@/context/SettingsContext"
import "./GameSetup.css"

function GameSetup() {
    const navigate = useNavigate()
    const { t } = useTranslation()
    const host = useHost()
    const { profiles, createProfile, findProfileByName, canCreateProfiles } =
        useProfiles()
    const {
        setPlayerIcon,
        setPlayerFrame,
        setPlayerAccessory,
        setPlayerCardBg,
        resetPlayerCosmetics,
    } = useSettings()
    const [playerCount, setPlayerCount] = useState(3)
    const [players, setPlayers] = useState(
        PLAYER_KEYS.map((keyCode) => ({
            name: "",
            key: KEY_LABELS[keyCode],
            keyCode,
            profileId: null,
        })),
    )
    const [errors, setErrors] = useState([])

    const activePlayers = players.slice(0, playerCount)

    const handleChange = (index, value) => {
        const next = [...players]
        next[index].name = value.slice(0, MAX_NAME_LENGTH)
        const trimmed = value.trim().toLowerCase()
        const matched = profiles.find(
            (p) => p.name.trim().toLowerCase() === trimmed,
        )
        if (matched && !next[index].profileId) {
            next[index].profileId = matched.id
            if (matched.icon) setPlayerIcon(index, matched.icon)
            if (matched.frame && matched.frame !== "none")
                setPlayerFrame(index, matched.frame)
            if (matched.accessory && matched.accessory !== "none")
                setPlayerAccessory(index, matched.accessory)
            if (matched.cardBg) setPlayerCardBg(index, matched.cardBg)
        } else if (!matched && next[index].profileId) {
            next[index].profileId = null
            resetPlayerCosmetics(index)
        }
        setPlayers(next)
        setErrors([])
    }

    const handleSelectProfile = (index, profileId) => {
        const next = [...players]
        if (!profileId) {
            next[index].profileId = null
            next[index].name = ""
            resetPlayerCosmetics(index)
            setPlayers(next)
            return
        }
        const profile = profiles.find((p) => p.id === profileId)
        if (!profile) return
        next[index].name = profile.name
        next[index].profileId = profile.id
        if (profile.icon) setPlayerIcon(index, profile.icon)
        if (profile.frame && profile.frame !== "none")
            setPlayerFrame(index, profile.frame)
        if (profile.accessory && profile.accessory !== "none")
            setPlayerAccessory(index, profile.accessory)
        if (profile.cardBg) setPlayerCardBg(index, profile.cardBg)
        setPlayers(next)
        setErrors([])
    }

    const validate = () => {
        const errs = []
        const trimmedNames = activePlayers.map((p) =>
            p.name.trim().toLowerCase(),
        )
        let guestsToCreate = 0

        activePlayers.forEach((p, i) => {
            const trimmed = p.name.trim()
            if (!trimmed) {
                errs.push(
                    t("player") + " " + (i + 1) + ": " + t("errEmptyName"),
                )
            } else if (trimmed.length > MAX_NAME_LENGTH) {
                errs.push(t("player") + " " + (i + 1) + ": " + t("errLongName"))
            } else if (trimmedNames.indexOf(trimmedNames[i]) !== i) {
                errs.push(
                    t("player") + " " + (i + 1) + ": " + t("errDuplicateName"),
                )
            } else if (!p.profileId) {
                const existing = findProfileByName(trimmed)
                if (existing) {
                    errs.push(
                        t("player") +
                            " " +
                            (i + 1) +
                            ": " +
                            t("errProfileExists", { name: existing.name }),
                    )
                } else {
                    guestsToCreate++
                }
            }
        })

        if (guestsToCreate > 0 && !canCreateProfiles(guestsToCreate)) {
            errs.push(t("errMaxProfiles", { max: MAX_PROFILES }))
        }

        setErrors(errs)
        return errs.length === 0
    }

    const handleStart = () => {
        if (!validate()) return

        const finalPlayers = activePlayers.map((p, i) => {
            if (p.profileId) {
                return { ...p }
            }
            resetPlayerCosmetics(i)
            const defaultIcon = "face"
            const newProfile = createProfile({
                name: p.name.trim(),
                icon: defaultIcon,
            })
            setPlayerIcon(i, defaultIcon)
            return { ...p, profileId: newProfile.id }
        })

        const gameState = {
            players: finalPlayers.map((p) => ({
                name: p.name.trim(),
                key: p.keyCode,
                score: 0,
                profileId: p.profileId,
            })),
            round: 1,
            currentPlayerIndex: 0,
        }
        localStorage.setItem("tvoya-igra", JSON.stringify(gameState))
        host.clearMessages()
        host.react("gameStart")
        navigate("/game")
    }

    return (
        <section className="game-setup" data-onboarding="setup">
            <h1>{t("appTitle")}</h1>

            <div
                className="player-count-selector"
                data-onboarding="player-count"
            >
                <span className="player-count-label">{t("playerCount")}</span>
                <div className="player-count-buttons">
                    {Array.from(
                        { length: MAX_PLAYERS - MIN_PLAYERS + 1 },
                        (_, i) => {
                            const n = MIN_PLAYERS + i
                            return (
                                <button
                                    key={n}
                                    type="button"
                                    className={
                                        "player-count-btn" +
                                        (n === playerCount ? " active" : "")
                                    }
                                    onClick={() => setPlayerCount(n)}
                                >
                                    {n}
                                </button>
                            )
                        },
                    )}
                </div>
            </div>

            <p className="setup-intro">{t("enterNames")}</p>
            <div className="players-form" data-onboarding="players-form">
                {activePlayers.map((p, i) => (
                    <div key={i} className="player-input">
                        <label htmlFor={"player-" + i}>
                            {t("player")} {i + 1}
                        </label>

                        <select
                            className="player-profile-select"
                            value={p.profileId || ""}
                            onChange={(e) =>
                                handleSelectProfile(i, e.target.value)
                            }
                        >
                            <option value="">{t("newProfile")}</option>
                            {profiles.map((prof) => (
                                <option key={prof.id} value={prof.id}>
                                    {prof.name}
                                </option>
                            ))}
                        </select>

                        <div className="input-wrap">
                            <input
                                id={"player-" + i}
                                type="text"
                                value={p.name}
                                onChange={(e) =>
                                    handleChange(i, e.target.value)
                                }
                                placeholder=" "
                                maxLength={MAX_NAME_LENGTH}
                                autoComplete="off"
                            />
                            <span className="floating-label">{t("name")}</span>
                        </div>

                        <span className={"player-key player-key-" + i}>
                            {t("keyLabel")}{" "}
                            <kbd>
                                {p.key === "Space" ? t("keySpace") : p.key}
                            </kbd>
                        </span>
                    </div>
                ))}
            </div>
            {errors.length > 0 && (
                <div className="errors-alert">
                    <span className="errors-icon" aria-hidden="true">
                        <svg
                            width="40"
                            height="40"
                            fill="currentColor"
                            viewBox="0 0 16 16"
                        >
                            <path d="M8.982 1.566a1.13 1.13 0 0 0-1.96 0L.165 13.233c-.457.778.091 1.767.98 1.767h13.713c.889 0 1.438-.99.98-1.767L8.982 1.566zM8 5c.535 0 .954.462.9.995l-.35 3.507a.552.552 0 0 1-1.1 0L7.1 5.995A.905.905 0 0 1 8 5zm.002 6a1 1 0 1 1 0 2 1 1 0 0 1 0-2z" />
                        </svg>
                    </span>
                    <ul className="errors" role="alert">
                        {errors.map((e, idx) => (
                            <li key={idx}>{e}</li>
                        ))}
                    </ul>
                </div>
            )}
            <button type="button" className="btn-primary" onClick={handleStart}>
                {t("startGame")}
            </button>
        </section>
    )
}

export default GameSetup
