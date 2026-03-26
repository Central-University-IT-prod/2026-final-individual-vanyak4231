/**
 * Генерация финальных титров с юмористическими комментариями.
 * На основе scoreHistory и массива players формирует массив «карточек».
 */
import i18n from "@/i18n"

/** Шуточные реплики для каждой номинации (ключи переводов) */
const PHRASES = {
    winner: ["phraseWinner1", "phraseWinner2", "phraseWinner3"],
    loser: ["phraseLoser1", "phraseLoser2", "phraseLoser3"],
    mistakes: ["phraseMistakes1", "phraseMistakes2", "phraseMistakes3"],
    riskyBets: ["phraseRisky1", "phraseRisky2", "phraseRisky3"],
    streak: ["phraseStreak1", "phraseStreak2", "phraseStreak3"],
    peaceful: ["phrasePeaceful1", "phrasePeaceful2", "phrasePeaceful3"],
    comeback: ["phraseComeback1", "phraseComeback2", "phraseComeback3"],
}

function pick(arr) {
    return i18n.t(arr[Math.floor(Math.random() * arr.length)])
}

/**
 * @param {Array} players  - state.players
 * @param {Array} history  - state.scoreHistory
 * @returns {Array<{playerIdx, name, title, subtitle, stat}>}
 */
export default function generateCredits(players = [], history = []) {
    const cards = []
    if (!players.length) return cards

    const stats = players.map((p, idx) => {
        const entries = history.filter((e) => e.playerIdx === idx)
        const correct = entries.filter((e) => e.delta > 0)
        const wrong = entries.filter((e) => e.delta < 0)
        const totalPlus = correct.reduce((s, e) => s + e.delta, 0)
        const totalMinus = wrong.reduce((s, e) => s + Math.abs(e.delta), 0)

        // Лучшая серия правильных ответов подряд
        let bestStreak = 0
        let cur = 0
        for (const e of entries) {
            if (e.delta > 0) {
                cur++
                bestStreak = Math.max(bestStreak, cur)
            } else cur = 0
        }

        // Камбэк: был в минусе и вышел в плюс
        let wasNegative = false
        let running = 0
        for (const e of entries) {
            running += e.delta
            if (running < 0) wasNegative = true
        }
        const hadComeback = wasNegative && p.score > 0

        // Самые крупные ставки
        const bigBets = entries.filter(
            (e) =>
                e.reason &&
                (e.reason.includes("аукцион") ||
                    e.reason.includes("ва-банк") ||
                    e.reason.includes("ставк")),
        )
        const maxBet = bigBets.reduce(
            (m, e) => Math.max(m, Math.abs(e.delta)),
            0,
        )

        return {
            idx,
            name: p.name,
            score: p.score,
            correct: correct.length,
            wrong: wrong.length,
            totalPlus,
            totalMinus,
            bestStreak,
            hadComeback,
            maxBet,
            bigBets: bigBets.length,
            total: entries.length,
        }
    })

    // Сортируем по очкам для определения позиций
    const sorted = [...stats].sort((a, b) => b.score - a.score)

    // Победитель
    const winner = sorted[0]
    cards.push({
        playerIdx: winner.idx,
        name: winner.name,
        icon: "emoji_events",
        title: i18n.t("creditWinner"),
        subtitle: pick(PHRASES.winner),
        stat: i18n.t("creditWinnerStat", {
            score: winner.score,
            correct: winner.correct,
        }),
    })

    // Аутсайдер
    const loser = sorted[sorted.length - 1]
    if (loser.idx !== winner.idx) {
        cards.push({
            playerIdx: loser.idx,
            name: loser.name,
            icon: "theater_comedy",
            title: i18n.t("creditLoser"),
            subtitle: pick(PHRASES.loser),
            stat: i18n.t("creditLoserStat", { score: loser.score }),
        })
    }

    // Больше всех ошибок
    const mostMistakes = [...stats].sort((a, b) => b.wrong - a.wrong)[0]
    if (mostMistakes.wrong > 0) {
        cards.push({
            playerIdx: mostMistakes.idx,
            name: mostMistakes.name,
            icon: "error",
            title: i18n.t("creditMistakes"),
            subtitle: pick(PHRASES.mistakes),
            stat: i18n.t("creditMistakesStat", {
                wrong: mostMistakes.wrong,
                total: mostMistakes.total,
            }),
        })
    }

    // Рискованные ставки
    const riskiest = [...stats].sort((a, b) => b.maxBet - a.maxBet)[0]
    if (riskiest.maxBet > 0) {
        cards.push({
            playerIdx: riskiest.idx,
            name: riskiest.name,
            icon: "casino",
            title: i18n.t("creditRisky"),
            subtitle: pick(PHRASES.riskyBets),
            stat: i18n.t("creditRiskyStat", { bet: riskiest.maxBet }),
        })
    }

    // Лучшая серия
    const bestStreaker = [...stats].sort(
        (a, b) => b.bestStreak - a.bestStreak,
    )[0]
    if (bestStreaker.bestStreak >= 2) {
        cards.push({
            playerIdx: bestStreaker.idx,
            name: bestStreaker.name,
            icon: "local_fire_department",
            title: i18n.t("creditStreak"),
            subtitle: pick(PHRASES.streak),
            stat: i18n.t("creditStreakStat", {
                streak: bestStreaker.bestStreak,
            }),
        })
    }

    // Камбэк
    const comebackPlayer = stats.find((s) => s.hadComeback)
    if (comebackPlayer) {
        cards.push({
            playerIdx: comebackPlayer.idx,
            name: comebackPlayer.name,
            icon: "trending_up",
            title: i18n.t("creditComeback"),
            subtitle: pick(PHRASES.comeback),
            stat: i18n.t("creditComebackStat", { score: comebackPlayer.score }),
        })
    }

    // Добрый игрок (наименьшее кол-во ответов)
    const peaceful = [...stats].sort((a, b) => a.total - b.total)[0]
    if (peaceful.total > 0 && peaceful.idx !== winner.idx) {
        cards.push({
            playerIdx: peaceful.idx,
            name: peaceful.name,
            title: i18n.t("creditPeaceful"),
            subtitle: pick(PHRASES.peaceful),
            stat: i18n.t("creditPeacefulStat", { total: peaceful.total }),
        })
    }

    return cards
}
