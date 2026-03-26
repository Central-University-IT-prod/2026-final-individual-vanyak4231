import { describe, expect, it } from "vitest"
import {
    findBestRussianVoice,
    loadHostMessages,
} from "@/context/HostContext"

const HOST_MESSAGES_KEY = "tvoya-igra-host-messages"

/** Helper to create a fake voice object */
function makeVoice({ name, lang, localService = true }) {
    return { name, lang, localService }
}

describe("findBestRussianVoice", () => {
    it("returns null for empty array", () => {
        expect(findBestRussianVoice([])).toBeNull()
    })

    it("returns null when no Russian voices are present", () => {
        const voices = [
            makeVoice({ name: "Alex", lang: "en-US" }),
            makeVoice({ name: "Victoria", lang: "en-GB" }),
        ]
        expect(findBestRussianVoice(voices)).toBeNull()
    })

    it("picks a Russian voice when available", () => {
        const voices = [
            makeVoice({ name: "Irina", lang: "ru-RU" }),
            makeVoice({ name: "Alex", lang: "en-US" }),
        ]
        const result = findBestRussianVoice(voices)
        expect(result).not.toBeNull()
        expect(result.lang.startsWith("ru") || result.lang === "ru-RU").toBe(true)
    })

    it("prefers Google Russian voice over plain Irina", () => {
        const googleVoice = makeVoice({ name: "Google Russian Female", lang: "ru-RU" })
        const irinaVoice = makeVoice({ name: "Irina", lang: "ru-RU" })
        const voices = [irinaVoice, googleVoice]
        expect(findBestRussianVoice(voices)).toBe(googleVoice)
    })

    it("prefers Yandex/Alice voice over plain Irina", () => {
        const yandexVoice = makeVoice({ name: "Yandex Alice", lang: "ru-RU" })
        const irinaVoice = makeVoice({ name: "Irina", lang: "ru-RU" })
        const voices = [irinaVoice, yandexVoice]
        expect(findBestRussianVoice(voices)).toBe(yandexVoice)
    })

    it("prefers cloud voice (localService=false) over local Irina", () => {
        const cloudVoice = makeVoice({ name: "Cloud Russian", lang: "ru-RU", localService: false })
        const irinaVoice = makeVoice({ name: "Irina", lang: "ru-RU", localService: true })
        const voices = [irinaVoice, cloudVoice]
        expect(findBestRussianVoice(voices)).toBe(cloudVoice)
    })

    it("prefers Microsoft Pavel over plain Irina", () => {
        const pavelVoice = makeVoice({ name: "Microsoft Pavel", lang: "ru-RU" })
        const irinaVoice = makeVoice({ name: "Irina", lang: "ru-RU" })
        const voices = [irinaVoice, pavelVoice]
        expect(findBestRussianVoice(voices)).toBe(pavelVoice)
    })

    it("falls back to the first available Russian voice when all are Irina-like", () => {
        const voice1 = makeVoice({ name: "ru-RU System", lang: "ru-RU" })
        const voice2 = makeVoice({ name: "Irina", lang: "ru-RU" })
        const voices = [voice1, voice2]
        // Neither triggers priorities 0-7 cleanly; algo should still return something
        expect(findBestRussianVoice(voices)).not.toBeNull()
    })
})

describe("loadHostMessages", () => {
    it("returns empty array when localStorage is empty", () => {
        expect(loadHostMessages()).toEqual([])
    })

    it("parses stored messages from localStorage", () => {
        const messages = [
            { id: 1, text: "Hello", timestamp: 1000 },
            { id: 2, text: "World", timestamp: 2000 },
        ]
        localStorage.setItem(HOST_MESSAGES_KEY, JSON.stringify(messages))
        const result = loadHostMessages()
        expect(result).toHaveLength(2)
        expect(result[0].text).toBe("Hello")
        expect(result[1].text).toBe("World")
    })

    it("assigns negative id to messages without id (legacy migration)", () => {
        const messages = [
            { text: "No id here", timestamp: 1000 },
        ]
        localStorage.setItem(HOST_MESSAGES_KEY, JSON.stringify(messages))
        const result = loadHostMessages()
        expect(result[0].id).toBe(-1)
    })

    it("returns empty array when localStorage contains invalid JSON", () => {
        localStorage.setItem(HOST_MESSAGES_KEY, "not valid json {{")
        const result = loadHostMessages()
        expect(result).toEqual([])
    })

    it("preserves valid ids from stored messages", () => {
        const messages = [{ id: 42, text: "Test", timestamp: 100 }]
        localStorage.setItem(HOST_MESSAGES_KEY, JSON.stringify(messages))
        const result = loadHostMessages()
        expect(result[0].id).toBe(42)
    })
})
