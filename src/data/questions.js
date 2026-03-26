import data from "@/data/questions.json"

export const ROUND1_THEMES = data.round1.themes
export const ROUND2_THEMES = data.round2.themes
export const ROUND1_THEMES_EN = data.round1.themesEn || data.round1.themes
export const ROUND2_THEMES_EN = data.round2.themesEn || data.round2.themes
export const FINAL_THEMES = data.final.themes

/* Обычные вопросы по раундам */
export const round1Questions = data.round1.normalQuestions
export const round2Questions = data.round2.normalQuestions

/* Спецвопросы по раундам */
export const round1CatInBag = data.round1.specialQuestions.catInBag
export const round1Auction = data.round1.specialQuestions.auction
export const round1Balancing = data.round1.specialQuestions.balancing ?? []
export const round2CatInBag = data.round2.specialQuestions.catInBag
export const round2Auction = data.round2.specialQuestions.auction
export const round2Balancing = data.round2.specialQuestions.balancing ?? []

/* Банк тем для "Кота в мешке" -- берём из финального раунда */
export const CAT_IN_BAG_THEME_BANK = data.final.themes.map((t) => t.name)

// Дебаг: проверяем что данные загрузились
if (!round1Questions || !round2Questions) {
    console.error("CRITICAL: Questions not loaded!", {
        round1Questions,
        round2Questions,
        dataRound1: data.round1,
        dataRound2: data.round2,
    })
}
