import i18n from "i18next"
import { initReactI18next } from "react-i18next"
import ru from "./ru"
import en from "./en"

const LANG_KEY = "tvoya-igra-language"

i18n.use(initReactI18next).init({
    resources: {
        ru: { translation: ru },
        en: { translation: en },
    },
    lng: localStorage.getItem(LANG_KEY) || "ru",
    fallbackLng: "ru",
    interpolation: {
        escapeValue: false,
    },
})

/** Persist language choice */
i18n.on("languageChanged", (lng) => {
    localStorage.setItem(LANG_KEY, lng)
})

export default i18n
