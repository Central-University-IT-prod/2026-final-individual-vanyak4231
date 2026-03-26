import { useCallback } from "react"
import { useSettings } from "@/context/SettingsContext"
import {
    playBuzz,
    playCorrect,
    playWrong,
    playClick,
    playSpecial,
    playRoundEnd,
} from "@/utils/sounds"

/** Хук для воспроизведения звуков с учётом настроек */
export function useSound() {
    const { soundEnabled, soundVolume } = useSettings()

    const play = useCallback(
        (fn) => {
            if (!soundEnabled || soundVolume === 0) return
            try {
                fn(soundVolume)
            } catch {
                // Web Audio API может быть недоступен
            }
        },
        [soundEnabled, soundVolume],
    )

    return {
        buzz: useCallback(() => play(playBuzz), [play]),
        correct: useCallback(() => play(playCorrect), [play]),
        wrong: useCallback(() => play(playWrong), [play]),
        click: useCallback(() => play(playClick), [play]),
        special: useCallback(() => play(playSpecial), [play]),
        roundEnd: useCallback(() => play(playRoundEnd), [play]),
    }
}
