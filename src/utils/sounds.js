/** SoundManager -- синтез звуков через Web Audio API */

let audioCtx = null

/** Инициализация AudioContext (вызывать по пользовательскому взаимодействию) */
function getContext() {
    if (!audioCtx) {
        audioCtx = new window.AudioContext()
    }
    if (audioCtx.state === "suspended") {
        audioCtx.resume()
    }
    return audioCtx
}

/** Создать GainNode с нужной громкостью (0-100 -> 0-1, внутренне уменьшено на 50%) */
function createGain(ctx, volume) {
    const gain = ctx.createGain()
    gain.gain.value = (volume / 100) * 0.1
    gain.connect(ctx.destination)
    return gain
}

/** Воспроизвести тон заданной частоты и длительности */
function playTone(frequency, duration, volume, type = "sine") {
    const ctx = getContext()
    const gain = createGain(ctx, volume)
    const osc = ctx.createOscillator()
    osc.type = type
    osc.frequency.value = frequency
    osc.connect(gain)
    osc.start(ctx.currentTime)
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration)
    osc.stop(ctx.currentTime + duration)
}

/** Игрок нажал кнопку ответа -- короткий beep */
export function playBuzz(volume) {
    playTone(880, 0.12, volume, "square")
}

/** Правильный ответ -- восходящий аккорд */
export function playCorrect(volume) {
    const ctx = getContext()
    const now = ctx.currentTime
    const notes = [523, 659, 784]
    notes.forEach((freq, i) => {
        const gain = createGain(ctx, volume * 0.8)
        const osc = ctx.createOscillator()
        osc.type = "sine"
        osc.frequency.value = freq
        osc.connect(gain)
        osc.start(now + i * 0.1)
        gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.1 + 0.35)
        osc.stop(now + i * 0.1 + 0.35)
    })
}

/** Неправильный ответ -- нисходящий тон */
export function playWrong(volume) {
    const ctx = getContext()
    const now = ctx.currentTime
    const gain = createGain(ctx, volume)
    const osc = ctx.createOscillator()
    osc.type = "sawtooth"
    osc.frequency.setValueAtTime(400, now)
    osc.frequency.exponentialRampToValueAtTime(200, now + 0.3)
    osc.connect(gain)
    osc.start(now)
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35)
    osc.stop(now + 0.35)
}

/** Клик по ячейке доски */
export function playClick(volume) {
    playTone(1200, 0.06, volume * 0.5, "sine")
}

/** Открытие спецвопроса */
export function playSpecial(volume) {
    const ctx = getContext()
    const now = ctx.currentTime
    ;[660, 880, 1100].forEach((freq, i) => {
        const gain = createGain(ctx, volume * 0.6)
        const osc = ctx.createOscillator()
        osc.type = "triangle"
        osc.frequency.value = freq
        osc.connect(gain)
        osc.start(now + i * 0.08)
        gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.08 + 0.2)
        osc.stop(now + i * 0.08 + 0.2)
    })
}

/** Конец раунда */
export function playRoundEnd(volume) {
    const ctx = getContext()
    const now = ctx.currentTime
    ;[523, 659, 784, 1047].forEach((freq, i) => {
        const gain = createGain(ctx, volume * 0.7)
        const osc = ctx.createOscillator()
        osc.type = "sine"
        osc.frequency.value = freq
        osc.connect(gain)
        osc.start(now + i * 0.15)
        gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.15 + 0.5)
        osc.stop(now + i * 0.15 + 0.5)
    })
}
