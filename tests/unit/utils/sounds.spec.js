/**
 * tests/unit/sounds.spec.js
 *
 * Tests for src/utils/sounds.js
 *
 * AudioContext is fully mocked via vi.stubGlobal so NO audio is produced
 * during testing. All calls to the Web Audio API hit mock objects only.
 */
import { describe, expect, it, vi, beforeEach, afterEach } from "vitest"

// ---------- AudioContext mock factory ----------
function createMockAudioContext(state = "running") {
    const ctx = {
        state,
        currentTime: 0,
        destination: {},
        resume: vi.fn(),
        createOscillator: vi.fn(() => ({
            type: "sine",
            frequency: {
                value: 0,
                setValueAtTime: vi.fn(),
                exponentialRampToValueAtTime: vi.fn(),
            },
            connect: vi.fn(),
            start: vi.fn(),
            stop: vi.fn(),
        })),
        createGain: vi.fn(() => ({
            gain: {
                value: 0,
                exponentialRampToValueAtTime: vi.fn(),
            },
            connect: vi.fn(),
        })),
    }
    return ctx
}

let mockCtxInstance

beforeEach(() => {
    mockCtxInstance = createMockAudioContext()
    // Use a regular (non-arrow) function so `new AudioContext()` works correctly
    function MockAudioContextCtor() { return mockCtxInstance }
    vi.stubGlobal("AudioContext", vi.fn(MockAudioContextCtor))
    // Reset module so `audioCtx` module-level variable is cleared each test
    vi.resetModules()
})

afterEach(() => {
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
})

// Helper to import fresh sounds module after reset
async function soundsModule() {
    return import("@/utils/sounds")
}

describe("sounds.js with mocked AudioContext", () => {
    it("playBuzz – creates an oscillator without real audio", async () => {
        const { playBuzz } = await soundsModule()
        playBuzz(50)
        expect(window.AudioContext).toHaveBeenCalledTimes(1)
        expect(mockCtxInstance.createOscillator).toHaveBeenCalled()
        expect(mockCtxInstance.createGain).toHaveBeenCalled()
    })

    it("playBuzz oscillator is started and stopped", async () => {
        const { playBuzz } = await soundsModule()
        playBuzz(80)
        const osc = mockCtxInstance.createOscillator.mock.results[0].value
        expect(osc.start).toHaveBeenCalled()
        expect(osc.stop).toHaveBeenCalled()
    })

    it("playCorrect – creates 3 oscillators (one per note)", async () => {
        const { playCorrect } = await soundsModule()
        playCorrect(70)
        expect(mockCtxInstance.createOscillator).toHaveBeenCalledTimes(3)
    })

    it("playWrong – creates exactly 1 oscillator", async () => {
        const { playWrong } = await soundsModule()
        playWrong(60)
        expect(mockCtxInstance.createOscillator).toHaveBeenCalledTimes(1)
    })

    it("playClick – creates an oscillator", async () => {
        const { playClick } = await soundsModule()
        playClick(50)
        expect(mockCtxInstance.createOscillator).toHaveBeenCalled()
    })

    it("playSpecial – creates 3 oscillators", async () => {
        const { playSpecial } = await soundsModule()
        playSpecial(50)
        expect(mockCtxInstance.createOscillator).toHaveBeenCalledTimes(3)
    })

    it("playRoundEnd – creates 4 oscillators", async () => {
        const { playRoundEnd } = await soundsModule()
        playRoundEnd(50)
        expect(mockCtxInstance.createOscillator).toHaveBeenCalledTimes(4)
    })

    it("getContext resumes AudioContext when state is 'suspended'", async () => {
        mockCtxInstance = createMockAudioContext("suspended")
        function MockAudioContextCtor() { return mockCtxInstance }
        vi.stubGlobal("AudioContext", vi.fn(MockAudioContextCtor))

        const { playClick } = await soundsModule()
        playClick(50)

        expect(mockCtxInstance.resume).toHaveBeenCalled()
    })

    it("gain.value is proportional to volume", async () => {
        const { playBuzz } = await soundsModule()
        playBuzz(100)
        const gainNode = mockCtxInstance.createGain.mock.results[0].value
        // gain.value = (100/100) * 0.1 = 0.1
        expect(gainNode.gain.value).toBeCloseTo(0.1)
    })
})
