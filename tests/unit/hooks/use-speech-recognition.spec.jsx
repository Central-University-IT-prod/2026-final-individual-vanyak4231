// Тесты для хука распознавания речи.
import { useEffect } from "react"
import { act, render, waitFor } from "@testing-library/react"
import { describe, expect, it, vi, beforeEach, afterEach } from "vitest"

// Создает мок класса SpeechRecognition и хранит созданные экземпляры.
function createMockRecognitionClass() {
    const instances = []

    class MockRecognition {
        constructor() {
            this.lang = ""
            this.interimResults = false
            this.continuous = false
            this.maxAlternatives = 1
            this.onresult = null
            this.onerror = null
            this.onend = null
            this.start = vi.fn()
            this.abort = vi.fn()
            instances.push(this)
        }
    }

    MockRecognition.instances = instances
    return MockRecognition
}

// Рендерит хук и возвращает доступ к его api.
async function renderHook(module, onResult = vi.fn()) {
    const { useSpeechRecognition } = module
    let api
    function Probe() {
        const hookApi = useSpeechRecognition(onResult)
        useEffect(() => { api = hookApi }, [hookApi])
        return null
    }
    render(<Probe />)
    await waitFor(() => expect(api).toBeDefined())
    return { getApi: () => api }
}

describe("useSpeechRecognition – API unavailable", () => {
    beforeEach(() => {
        vi.resetModules()
        // Убирает браузерный api распознавания речи.
        vi.stubGlobal("SpeechRecognition", undefined)
        vi.stubGlobal("webkitSpeechRecognition", undefined)
    })

    afterEach(() => {
        vi.unstubAllGlobals()
    })

    it("isSupported is false when SpeechRecognition is not in window", async () => {
        const mod = await import("@/hooks/useSpeechRecognition")
        const { getApi } = await renderHook(mod)
        expect(getApi().isSupported).toBe(false)
    })

    it("start() sets error to 'not-supported' when API is unavailable", async () => {
        const mod = await import("@/hooks/useSpeechRecognition")
        const { getApi } = await renderHook(mod)

        await act(async () => { await getApi().start() })
        await waitFor(() => expect(getApi().error).toBe("not-supported"))
    })
})

describe("useSpeechRecognition – API available", () => {
    let MockRecognition

    beforeEach(() => {
        vi.resetModules()
        MockRecognition = createMockRecognitionClass()
        vi.stubGlobal("SpeechRecognition", MockRecognition)
    })

    afterEach(() => {
        vi.unstubAllGlobals()
    })

    it("isSupported is true when SpeechRecognition exists", async () => {
        const mod = await import("@/hooks/useSpeechRecognition")
        const { getApi } = await renderHook(mod)
        expect(getApi().isSupported).toBe(true)
    })

    it("start() sets isListening to true, resolves to false when no speech (onend fired)", async () => {
        const mod = await import("@/hooks/useSpeechRecognition")
        const { getApi } = await renderHook(mod)

        let startPromise
        act(() => { startPromise = getApi().start() })

        await waitFor(() => expect(getApi().isListening).toBe(true))
        await waitFor(() => MockRecognition.instances.length >= 1)

        const inst = MockRecognition.instances[0]
        await act(async () => { inst.onend() })

        await startPromise
        await waitFor(() => expect(getApi().isListening).toBe(false))
    })

    it("start() calls onResult when speech is recognised (ru-RU)", async () => {
        const onResult = vi.fn()
        const mod = await import("@/hooks/useSpeechRecognition")
        const { getApi } = await renderHook(mod, onResult)

        act(() => { getApi().start() })
        await waitFor(() => MockRecognition.instances.length >= 1)

        const inst = MockRecognition.instances[0]
        await act(async () => {
            inst.onresult({
                results: [[{ transcript: "  hello  " }]],
            })
        })

        expect(onResult).toHaveBeenCalledWith("hello")
    })

    it("stop() sets isListening to false and aborts recognition", async () => {
        const mod = await import("@/hooks/useSpeechRecognition")
        const { getApi } = await renderHook(mod)

        act(() => { getApi().start() })
        await waitFor(() => expect(getApi().isListening).toBe(true))

        await act(async () => { getApi().stop() })
        await waitFor(() => expect(getApi().isListening).toBe(false))

        expect(MockRecognition.instances[0].abort).toHaveBeenCalled()
    })

    it("toggle() starts when not listening", async () => {
        const mod = await import("@/hooks/useSpeechRecognition")
        const { getApi } = await renderHook(mod)

        expect(getApi().isListening).toBe(false)
        act(() => { getApi().toggle() })
        await waitFor(() => expect(getApi().isListening).toBe(true))
    })

    it("toggle() stops when listening", async () => {
        const mod = await import("@/hooks/useSpeechRecognition")
        const { getApi } = await renderHook(mod)

        // Включает прослушивание перед проверкой toggle.
        act(() => { getApi().start() })
        await waitFor(() => expect(getApi().isListening).toBe(true))

        // Выключает прослушивание через toggle.
        await act(async () => { getApi().toggle() })
        await waitFor(() => expect(getApi().isListening).toBe(false))
    })

    it("onerror with 'aborted' resolves without retrying on en-US", async () => {
        const mod = await import("@/hooks/useSpeechRecognition")
        const { getApi } = await renderHook(mod)

        let startPromise
        act(() => { startPromise = getApi().start() })
        await waitFor(() => MockRecognition.instances.length >= 1)

        const inst = MockRecognition.instances[0]
        await act(async () => { inst.onerror({ error: "aborted" }) })

        await startPromise
        // Проверяет что повторная попытка не запускается после aborted.
        expect(MockRecognition.instances.length).toBe(1)
    })

    it("сохраняет текст ошибки при падении в английском режиме", async () => {
        const mod = await import("@/hooks/useSpeechRecognition")
        const { getApi } = await renderHook(mod)

        let startPromise
        act(() => {
            startPromise = getApi().start()
        })

        await waitFor(() => expect(MockRecognition.instances.length).toBe(1))
        await act(async () => {
            MockRecognition.instances[0].onerror({ error: "network" })
        })

        await startPromise
        expect(getApi().error).toBe("network")
        expect(getApi().isListening).toBe(false)
    })

    it("возвращает успешный результат при распознавании на английском", async () => {
        const onResult = vi.fn()
        const mod = await import("@/hooks/useSpeechRecognition")
        const { getApi } = await renderHook(mod, onResult)

        let startPromise
        act(() => {
            startPromise = getApi().start()
        })

        await waitFor(() => expect(MockRecognition.instances.length).toBe(1))
        await act(async () => {
            MockRecognition.instances[0].onresult({
                results: [[{ transcript: "answer" }]],
            })
        })

        await startPromise
        expect(onResult).toHaveBeenCalledWith("answer")
        expect(getApi().isListening).toBe(false)
        expect(getApi().error).toBeNull()
    })

    // Проверяет очистку ресурса распознавания при размонтировании.
    it("останавливает распознавание при размонтировании", async () => {
        const mod = await import("@/hooks/useSpeechRecognition")
        const { useSpeechRecognition } = mod

        let api

        // Создает компонент и отдает api наружу.
        function Probe({ onReady }) {
            const hookApi = useSpeechRecognition(() => {})
            useEffect(() => {
                onReady(hookApi)
            }, [hookApi, onReady])
            return null
        }

        const { unmount } = render(
            <Probe
                onReady={(value) => {
                    api = value
                }}
            />,
        )

        await waitFor(() => expect(api).toBeDefined())

        act(() => {
            api.start()
        })

        await waitFor(() => expect(MockRecognition.instances.length).toBeGreaterThan(0))

        unmount()

        const first = MockRecognition.instances[0]
        expect(first.abort).toHaveBeenCalled()
    })
})
