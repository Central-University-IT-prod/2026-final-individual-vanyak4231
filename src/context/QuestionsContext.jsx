import { createContext, useContext, useState, useCallback } from "react"
import defaultData from "@/data/questions.json"

const STORAGE_KEY = "tvoya-igra-custom-questions"
const PACKS_KEY = "tvoya-igra-question-packs"
const ACTIVE_PACK_KEY = "tvoya-igra-active-pack"

const QuestionsContext = createContext()

function loadCustomQuestions() {
    try {
        const raw = localStorage.getItem(STORAGE_KEY)
        return raw ? JSON.parse(raw) : null
    } catch {
        return null
    }
}

function saveCustomQuestions(data) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
}

function loadPacks() {
    try {
        const raw = localStorage.getItem(PACKS_KEY)
        return raw ? JSON.parse(raw) : []
    } catch {
        return []
    }
}

function savePacks(packs) {
    localStorage.setItem(PACKS_KEY, JSON.stringify(packs))
}

function loadActivePackId() {
    return localStorage.getItem(ACTIVE_PACK_KEY) || null
}

function saveActivePackId(id) {
    if (id) localStorage.setItem(ACTIVE_PACK_KEY, id)
    else localStorage.removeItem(ACTIVE_PACK_KEY)
}

/** Валидация формата вопросов при импорте */
export function validateQuestionsData(data) {
    const errors = []

    if (!data || typeof data !== "object") {
        return ["Файл не содержит корректный JSON-объект."]
    }

    for (const round of ["round1", "round2"]) {
        if (!data[round]) {
            errors.push(`Отсутствует раздел "${round}".`)
            continue
        }
        const r = data[round]
        if (!Array.isArray(r.themes)) {
            errors.push(`${round}: поле "themes" должно быть массивом.`)
        } else if (r.themes.length < 1) {
            errors.push(`${round}: нужна хотя бы 1 тема.`)
        }
        if (!Array.isArray(r.values)) {
            errors.push(`${round}: поле "values" должно быть массивом чисел.`)
        }
        if (!Array.isArray(r.normalQuestions)) {
            errors.push(
                `${round}: поле "normalQuestions" должно быть массивом.`,
            )
        } else {
            r.normalQuestions.forEach((q, i) => {
                if (!q.text || typeof q.text !== "string") {
                    errors.push(
                        `${round}: вопрос #${i + 1} не содержит текста.`,
                    )
                }
                if (!q.answer || typeof q.answer !== "string") {
                    errors.push(
                        `${round}: вопрос #${i + 1} не содержит ответа.`,
                    )
                }
                if (q.image && typeof q.image !== "string") {
                    errors.push(
                        `${round}: вопрос #${i + 1} содержит некорректное поле "image".`,
                    )
                }
            })
        }
        if (!r.specialQuestions || typeof r.specialQuestions !== "object") {
            errors.push(
                `${round}: поле "specialQuestions" должно быть объектом.`,
            )
        }
    }

    if (!data.final) {
        errors.push('Отсутствует раздел "final".')
    } else {
        if (!Array.isArray(data.final.themes) || data.final.themes.length < 1) {
            errors.push("final: нужна хотя бы 1 тема.")
        } else {
            data.final.themes.forEach((t, i) => {
                if (!t.name)
                    errors.push(`final: тема #${i + 1} не имеет названия.`)
                if (!Array.isArray(t.questions) || t.questions.length < 1) {
                    errors.push(
                        `final: тема "${t.name || i + 1}" не содержит вопросов.`,
                    )
                }
            })
        }
    }

    /* -- Проверка дублирующихся тем -- */
    // Внутри каждого раунда
    for (const round of ["round1", "round2"]) {
        if (!data[round] || !Array.isArray(data[round].themes)) continue
        const lower = data[round].themes.map((th) =>
            (th || "").toLowerCase().trim(),
        )
        const seen = new Set()
        for (const th of lower) {
            if (th === "") continue
            if (seen.has(th)) {
                errors.push(
                    `${round}: найдены дублирующиеся темы. Названия тем должны быть уникальными.`,
                )
                break
            }
            seen.add(th)
        }
    }
    // Между раундами
    if (data.round1?.themes && data.round2?.themes) {
        const r1 = new Set(
            data.round1.themes
                .map((th) => (th || "").toLowerCase().trim())
                .filter(Boolean),
        )
        for (const th of data.round2.themes) {
            const low = (th || "").toLowerCase().trim()
            if (low && r1.has(low)) {
                errors.push(
                    `Тема "${th}" встречается и в round1, и в round2. Темы между раундами не должны повторяться.`,
                )
                break
            }
        }
    }

    return errors
}

export function QuestionsProvider({ children }) {
    const [customQuestions, setCustomQuestions] = useState(loadCustomQuestions)
    const [packs, setPacks] = useState(loadPacks)
    const [activePackId, setActivePackId] = useState(loadActivePackId)

    /** Получить текущие вопросы (кастомные или дефолтные) */
    const getQuestions = useCallback(() => {
        return customQuestions || defaultData
    }, [customQuestions])

    /** Проверить, есть ли кастомные вопросы */
    const hasCustomQuestions = useCallback(() => {
        return customQuestions !== null
    }, [customQuestions])

    /** Сохранить полный набор вопросов */
    const saveQuestions = useCallback((data) => {
        setCustomQuestions(data)
        saveCustomQuestions(data)
    }, [])

    /** Сбросить к дефолтным */
    const resetToDefaults = useCallback(() => {
        setCustomQuestions(null)
        localStorage.removeItem(STORAGE_KEY)
        setActivePackId(null)
        saveActivePackId(null)
    }, [])

    /** Получить дефолтные вопросы (для сравнения / reset) */
    const getDefaults = useCallback(() => defaultData, [])

    /* --- Управление наборами (пакетами) --- */

    /** Получить список пакетов */
    const getPacksList = useCallback(() => packs, [packs])

    /** Сохранить текущие вопросы как новый пакет */
    const saveAsPack = useCallback(
        (name) => {
            const data = customQuestions || defaultData
            const pack = {
                id: `pack-${Date.now()}`,
                name,
                data: structuredClone(data),
                createdAt: new Date().toISOString(),
            }
            const next = [...packs, pack]
            setPacks(next)
            savePacks(next)
            setActivePackId(pack.id)
            saveActivePackId(pack.id)
            return pack
        },
        [customQuestions, packs],
    )

    /** Загрузить пакет как текущий набор */
    const loadPack = useCallback(
        (id) => {
            if (id === "default") {
                resetToDefaults()
                return
            }
            const pack = packs.find((p) => p.id === id)
            if (!pack) return
            setCustomQuestions(structuredClone(pack.data))
            saveCustomQuestions(structuredClone(pack.data))
            setActivePackId(id)
            saveActivePackId(id)
        },
        [packs, resetToDefaults],
    )

    /** Удалить пакет */
    const deletePack = useCallback(
        (id) => {
            const next = packs.filter((p) => p.id !== id)
            setPacks(next)
            savePacks(next)
            if (activePackId === id) {
                setActivePackId(null)
                saveActivePackId(null)
            }
        },
        [packs, activePackId],
    )

    /** Переименовать пакет */
    const renamePack = useCallback(
        (id, name) => {
            const next = packs.map((p) => (p.id === id ? { ...p, name } : p))
            setPacks(next)
            savePacks(next)
        },
        [packs],
    )

    /** Обновить данные в текущем активном пакете (при сохранении) */
    const updateActivePack = useCallback(
        (data) => {
            if (!activePackId) return
            const next = packs.map((p) =>
                p.id === activePackId
                    ? { ...p, data: structuredClone(data) }
                    : p,
            )
            setPacks(next)
            savePacks(next)
        },
        [packs, activePackId],
    )

    /** Импортировать данные из файла */
    const importQuestions = useCallback(
        (data, name) => {
            const errors = validateQuestionsData(data)
            if (errors.length > 0) return { success: false, errors }
            // Сохранить как кастомные вопросы
            setCustomQuestions(data)
            saveCustomQuestions(data)
            // Также сохранить как пакет
            const pack = {
                id: `pack-${Date.now()}`,
                name: name || "Импортированный набор",
                data: structuredClone(data),
                createdAt: new Date().toISOString(),
            }
            const next = [...packs, pack]
            setPacks(next)
            savePacks(next)
            setActivePackId(pack.id)
            saveActivePackId(pack.id)
            return { success: true, pack }
        },
        [packs],
    )

    /** Экспортировать текущие вопросы */
    const exportQuestions = useCallback(() => {
        const data = customQuestions || defaultData
        const json = JSON.stringify(data, null, 2)
        const blob = new Blob([json], { type: "application/json" })
        const url = URL.createObjectURL(blob)
        const a = document.createElement("a")
        a.href = url
        a.download = `tvoya-igra-questions-${new Date().toISOString().slice(0, 10)}.json`
        a.click()
        URL.revokeObjectURL(url)
    }, [customQuestions])

    const value = {
        getQuestions,
        hasCustomQuestions,
        saveQuestions,
        resetToDefaults,
        getDefaults,
        // Пакеты
        getPacksList,
        activePackId,
        saveAsPack,
        loadPack,
        deletePack,
        renamePack,
        updateActivePack,
        // Импорт/экспорт
        importQuestions,
        exportQuestions,
        validateQuestionsData,
    }

    return (
        <QuestionsContext.Provider value={value}>
            {children}
        </QuestionsContext.Provider>
    )
}

export function useQuestions() {
    const context = useContext(QuestionsContext)
    if (!context) {
        throw new Error("useQuestions must be used within QuestionsProvider")
    }
    return context
}

