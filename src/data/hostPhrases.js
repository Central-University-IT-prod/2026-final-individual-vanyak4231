/**
 * Фразы виртуального ведущего.
 * Переводы хранятся в i18n (ru.js / en.js) под ключами вида hostEventN.
 * Этот файл управляет количеством фраз для каждого события и логикой выбора.
 */
import i18n from "@/i18n"

/**
 * Количество фраз для каждого события.
 * При добавлении новых фраз в i18n нужно увеличить счётчик здесь.
 */
const HOST_PHRASE_COUNTS = {
    gameStart: 6,
    correctAnswer: 7,
    wrongAnswer: 7,
    timeout: 6,
    auctionStart: 6,
    auctionBid: 5,
    balancingStart: 6,
    catInBagStart: 6,
    catInBagPass: 5,
    roundChange: 6,
    finalStart: 6,
    questionSelect: 6,
    roundResults: 5,
    readQuestion: 3,
}

function capitalize(str) {
    return str.charAt(0).toUpperCase() + str.slice(1)
}

/**
 * Получить случайную фразу по событию.
 * @param {string} event - ключ события (напр. "correctAnswer")
 * @param {Object} [replacements] - подстановки для i18n-интерполяции
 * @returns {string}
 */
export function getHostPhrase(event, replacements = {}) {
    const count = HOST_PHRASE_COUNTS[event]
    if (!count) return ""
    const idx = Math.floor(Math.random() * count)
    const key = `host${capitalize(event)}${idx}`
    const phrase = i18n.t(key, replacements)
    // Если ключ не найден, i18next вернёт сам ключ - возвращаем пустую строку
    return phrase === key ? "" : phrase
}

