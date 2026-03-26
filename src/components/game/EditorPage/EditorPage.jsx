import { useState, useEffect, useCallback, useRef } from "react"
import { useNavigate } from "react-router-dom"
import { useTranslation } from "react-i18next"
import { useQuestions } from "@/context/QuestionsContext"
import { getAvailableImages, getQuestionImage } from "@/utils/questionImages"
import { ROUND_VALUES } from "@/constants/game"
import "./EditorPage.css"

function EditorPage() {
    const navigate = useNavigate()
    const { t, i18n } = useTranslation()
    const {
        getQuestions,
        saveQuestions,
        resetToDefaults,
        hasCustomQuestions,
        getDefaults,
        getPacksList,
        activePackId,
        saveAsPack,
        loadPack,
        deletePack,
        renamePack,
        updateActivePack,
        importQuestions,
        exportQuestions,
    } = useQuestions()
    const [data, setData] = useState(null)
    const [activeTab, setActiveTab] = useState("round1")
    const [showResetConfirm, setShowResetConfirm] = useState(false)
    const [saved, setSaved] = useState(false)
    const [expandedThemes, setExpandedThemes] = useState({})
    const [importError, setImportError] = useState(null)
    const [importSuccess, setImportSuccess] = useState(null)
    const [showPackNameInput, setShowPackNameInput] = useState(false)
    const [packName, setPackName] = useState("")
    const [showDeleteConfirm, setShowDeleteConfirm] = useState(null)
    const [editorLang, setEditorLang] = useState(i18n.language || "ru")
    const [duplicateWarning, setDuplicateWarning] = useState(null)
    const fileInputRef = useRef(null)

    // Загрузка данных
    useEffect(() => {
        setData(structuredClone(getQuestions()))
    }, [getQuestions])

    const handleSave = useCallback(() => {
        if (!data) return
        // Проверка дублирующихся тем
        for (const [roundKey, roundNum] of [
            ["round1", 1],
            ["round2", 2],
        ]) {
            const themes = data[roundKey]?.themes || []
            const lower = themes.map((th) => th.toLowerCase().trim())
            if (lower.some((th, i) => th !== "" && lower.indexOf(th) !== i)) {
                setDuplicateWarning(t("errDuplicateTheme", { round: roundNum }))
                return
            }
        }
        setDuplicateWarning(null)
        saveQuestions(data)
        updateActivePack(data)
        setSaved(true)
        setTimeout(() => setSaved(false), 2000)
    }, [data, saveQuestions, updateActivePack, t])

    const handleReset = useCallback(() => {
        resetToDefaults()
        setData(structuredClone(getDefaults()))
        setShowResetConfirm(false)
        setSaved(false)
    }, [resetToDefaults, getDefaults])

    const toggleTheme = (key) => {
        setExpandedThemes((prev) => ({ ...prev, [key]: !prev[key] }))
    }

    /* --- Импорт/Экспорт --- */
    const handleImport = (e) => {
        const file = e.target.files?.[0]
        if (!file) return
        setImportError(null)
        setImportSuccess(null)
        const reader = new FileReader()
        reader.onload = (evt) => {
            try {
                const parsed = JSON.parse(evt.target.result)
                const result = importQuestions(
                    parsed,
                    file.name.replace(/\.json$/, ""),
                )
                if (result.success) {
                    setData(structuredClone(parsed))
                    setImportSuccess(
                        t("importSuccess", { name: result.pack.name }),
                    )
                    setTimeout(() => setImportSuccess(null), 4000)
                } else {
                    setImportError(result.errors.join("\n"))
                }
            } catch {
                setImportError(t("invalidJson"))
            }
        }
        reader.readAsText(file)
        e.target.value = ""
    }

    const handleSaveAsPack = () => {
        if (!packName.trim()) return
        saveAsPack(packName.trim())
        setShowPackNameInput(false)
        setPackName("")
    }

    const handleLoadPack = (id) => {
        loadPack(id)
        // getQuestions обновится через контекст, data обновится в useEffect
    }

    const handleDeletePack = (id) => {
        deletePack(id)
        setShowDeleteConfirm(null)
    }

    const packs = getPacksList()

    if (!data) return <div className="editor-page">{t("loading")}</div>

    const tabs = [
        { key: "round1", label: t("round1Tab") },
        { key: "round2", label: t("round2Tab") },
        { key: "special", label: t("specialTab") },
        { key: "final", label: t("finalTab") },
    ]

    return (
        <section className="editor-page">
            <div className="editor-page__header">
                <button
                    type="button"
                    className="editor-page__back"
                    onClick={() =>
                        navigate(
                            sessionStorage.getItem(
                                "tvoya-igra-last-main-route",
                            ) || "/",
                        )
                    }
                    aria-label={t("back")}
                >
                    <span className="material-symbols-outlined">
                        arrow_back
                    </span>
                </button>
                <h1>{t("editorTitle")}</h1>
                <div className="editor-page__actions">
                    {/* Импорт */}
                    <input
                        ref={fileInputRef}
                        type="file"
                        accept=".json"
                        className="editor-hidden-input"
                        onChange={handleImport}
                    />
                    <button
                        type="button"
                        className="editor-action-btn"
                        onClick={() => fileInputRef.current?.click()}
                        title={t("importTitle")}
                    >
                        <span className="material-symbols-outlined">
                            upload_file
                        </span>
                        {t("importBtn")}
                    </button>
                    {/* Экспорт */}
                    <button
                        type="button"
                        className="editor-action-btn"
                        onClick={exportQuestions}
                        title={t("exportTitle")}
                    >
                        <span className="material-symbols-outlined">
                            download
                        </span>
                        {t("exportBtn")}
                    </button>

                    {hasCustomQuestions() &&
                        (showResetConfirm ? (
                            <div className="editor-reset-confirm">
                                <span>{t("resetConfirm")}</span>
                                <button
                                    type="button"
                                    className="editor-reset-yes"
                                    onClick={handleReset}
                                >
                                    {t("yes")}
                                </button>
                                <button
                                    type="button"
                                    className="editor-reset-no"
                                    onClick={() => setShowResetConfirm(false)}
                                >
                                    {t("no")}
                                </button>
                            </div>
                        ) : (
                            <button
                                type="button"
                                className="editor-reset-btn"
                                onClick={() => setShowResetConfirm(true)}
                                title={t("resetToDefault")}
                            >
                                <span className="material-symbols-outlined">
                                    restart_alt
                                </span>
                            </button>
                        ))}
                    <button
                        type="button"
                        className={`editor-save-btn${saved ? " editor-save-btn--saved" : ""}`}
                        onClick={handleSave}
                    >
                        <span className="material-symbols-outlined">
                            {saved ? "check" : "save"}
                        </span>
                        {saved ? t("saved") : t("save")}
                    </button>
                </div>
            </div>

            {/* Сообщения импорта */}
            {importError && (
                <div className="editor-import-msg editor-import-msg--error">
                    <span className="material-symbols-outlined">error</span>
                    <div>
                        <strong>{t("importError")}</strong>
                        <pre>{importError}</pre>
                    </div>
                    <button type="button" onClick={() => setImportError(null)}>
                        <span className="material-symbols-outlined">close</span>
                    </button>
                </div>
            )}
            {importSuccess && (
                <div className="editor-import-msg editor-import-msg--success">
                    <span className="material-symbols-outlined">
                        check_circle
                    </span>
                    {importSuccess}
                    <button
                        type="button"
                        onClick={() => setImportSuccess(null)}
                    >
                        <span className="material-symbols-outlined">close</span>
                    </button>
                </div>
            )}

            {/* Управление наборами */}
            <div className="editor-packs">
                <div className="editor-packs__header">
                    <span
                        className="material-symbols-outlined"
                        style={{
                            fontSize: 18,
                            color: "var(--color-text-muted)",
                        }}
                    >
                        folder
                    </span>
                    <span className="editor-packs__title">
                        {t("packsTitle")}
                    </span>
                    <button
                        type="button"
                        className="editor-packs__add"
                        onClick={() => setShowPackNameInput(true)}
                        title={t("saveAsNewPack")}
                    >
                        <span className="material-symbols-outlined">add</span>
                    </button>
                </div>

                {showPackNameInput && (
                    <div className="editor-packs__new">
                        <input
                            type="text"
                            className="editor-packs__name-input"
                            placeholder={t("packNamePlaceholder")}
                            value={packName}
                            onChange={(e) => setPackName(e.target.value)}
                            onKeyDown={(e) =>
                                e.key === "Enter" && handleSaveAsPack()
                            }
                            autoFocus
                        />
                        <button
                            type="button"
                            className="editor-packs__save"
                            onClick={handleSaveAsPack}
                        >
                            <span className="material-symbols-outlined">
                                check
                            </span>
                        </button>
                        <button
                            type="button"
                            className="editor-packs__cancel"
                            onClick={() => {
                                setShowPackNameInput(false)
                                setPackName("")
                            }}
                        >
                            <span className="material-symbols-outlined">
                                close
                            </span>
                        </button>
                    </div>
                )}

                <div className="editor-packs__list">
                    <button
                        type="button"
                        className={`editor-packs__item${!activePackId ? " editor-packs__item--active" : ""}`}
                        onClick={() => handleLoadPack("default")}
                    >
                        <span
                            className="material-symbols-outlined"
                            style={{ fontSize: 16 }}
                        >
                            home
                        </span>
                        {t("defaultPack")}
                    </button>
                    {packs.map((pack) => (
                        <div
                            key={pack.id}
                            className={`editor-packs__item${activePackId === pack.id ? " editor-packs__item--active" : ""}`}
                        >
                            <button
                                type="button"
                                className="editor-packs__item-btn"
                                onClick={() => handleLoadPack(pack.id)}
                            >
                                <span
                                    className="material-symbols-outlined"
                                    style={{ fontSize: 16 }}
                                >
                                    description
                                </span>
                                {pack.name}
                            </button>
                            {showDeleteConfirm === pack.id ? (
                                <div className="editor-packs__delete-confirm">
                                    <button
                                        type="button"
                                        onClick={() =>
                                            handleDeletePack(pack.id)
                                        }
                                    >
                                        {t("yes")}
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() =>
                                            setShowDeleteConfirm(null)
                                        }
                                    >
                                        {t("no")}
                                    </button>
                                </div>
                            ) : (
                                <button
                                    type="button"
                                    className="editor-packs__delete"
                                    onClick={() =>
                                        setShowDeleteConfirm(pack.id)
                                    }
                                    title={t("deletePack")}
                                >
                                    <span
                                        className="material-symbols-outlined"
                                        style={{ fontSize: 16 }}
                                    >
                                        delete
                                    </span>
                                </button>
                            )}
                        </div>
                    ))}
                </div>
            </div>

            {/* Переключатель языка редактора */}
            <div className="editor-lang-toggle">
                <span className="editor-lang-label">
                    {t("editorLangLabel")}
                </span>
                <button
                    type="button"
                    className={`editor-lang-btn${editorLang === "ru" ? " editor-lang-btn--active" : ""}`}
                    onClick={() => setEditorLang("ru")}
                >
                    {t("editorLangRu")}
                </button>
                <button
                    type="button"
                    className={`editor-lang-btn${editorLang === "en" ? " editor-lang-btn--active" : ""}`}
                    onClick={() => setEditorLang("en")}
                >
                    {t("editorLangEn")}
                </button>
            </div>

            {/* Предупреждение о дублях */}
            {duplicateWarning && (
                <div className="editor-import-msg editor-import-msg--error">
                    <span className="material-symbols-outlined">warning</span>
                    {duplicateWarning}
                    <button
                        type="button"
                        onClick={() => setDuplicateWarning(null)}
                    >
                        <span className="material-symbols-outlined">close</span>
                    </button>
                </div>
            )}

            {/* Табы */}
            <div className="editor-tabs">
                {tabs.map((tab) => (
                    <button
                        key={tab.key}
                        type="button"
                        className={`editor-tab${activeTab === tab.key ? " editor-tab--active" : ""}`}
                        onClick={() => setActiveTab(tab.key)}
                    >
                        {tab.label}
                    </button>
                ))}
            </div>

            <div className="editor-content">
                {activeTab === "round1" && (
                    <RoundEditor
                        data={data}
                        setData={setData}
                        round="round1"
                        roundNum={1}
                        expanded={expandedThemes}
                        toggle={toggleTheme}
                        editorLang={editorLang}
                    />
                )}
                {activeTab === "round2" && (
                    <RoundEditor
                        data={data}
                        setData={setData}
                        round="round2"
                        roundNum={2}
                        expanded={expandedThemes}
                        toggle={toggleTheme}
                        editorLang={editorLang}
                    />
                )}
                {activeTab === "special" && (
                    <SpecialEditor
                        data={data}
                        setData={setData}
                        editorLang={editorLang}
                    />
                )}
                {activeTab === "final" && (
                    <FinalEditor
                        data={data}
                        setData={setData}
                        editorLang={editorLang}
                    />
                )}
            </div>
        </section>
    )
}

/* -------- Раунд -------- */
function RoundEditor({
    data,
    setData,
    round,
    roundNum,
    expanded,
    toggle,
    editorLang = "ru",
}) {
    const { t } = useTranslation()
    const roundData = data[round]
    if (!roundData) return null

    const themes = roundData.themes || []
    const questions = roundData.normalQuestions || []
    const values = ROUND_VALUES[roundNum]

    // Определяем дублирующиеся темы
    const lowerThemes = themes.map((th) => th.toLowerCase().trim())
    const isDuplicateTheme = (idx) => {
        const val = lowerThemes[idx] || ""
        return val !== "" && lowerThemes.filter((v) => v === val).length > 1
    }

    const updateThemeName = (idx, name) => {
        const next = structuredClone(data)
        if (editorLang === "en") {
            if (!next[round].themesEn)
                next[round].themesEn = [...(next[round].themes || [])].map(
                    () => "",
                )
            next[round].themesEn[idx] = name
        } else {
            const oldName = next[round].themes[idx]
            next[round].themes[idx] = name
            // Обновить theme в вопросах
            next[round].normalQuestions = next[round].normalQuestions.map(
                (q) => (q.theme === oldName ? { ...q, theme: name } : q),
            )
        }
        setData(next)
    }

    const updateQuestion = (theme, value, field, val) => {
        const next = structuredClone(data)
        const q = next[round].normalQuestions.find(
            (q) => q.theme === theme && q.value === value,
        )
        if (q) {
            q[field] = val
        }
        setData(next)
    }

    const addTheme = () => {
        if (themes.length >= 6) return
        const next = structuredClone(data)
        const newName = `${t("newTheme", { n: themes.length + 1 })}`
        next[round].themes.push(newName)
        values.forEach((v) => {
            next[round].normalQuestions.push({
                theme: newName,
                value: v,
                text: "",
                answer: "",
            })
        })
        setData(next)
    }

    const removeTheme = (idx) => {
        const next = structuredClone(data)
        const name = next[round].themes[idx]
        next[round].themes.splice(idx, 1)
        next[round].normalQuestions = next[round].normalQuestions.filter(
            (q) => q.theme !== name,
        )
        setData(next)
    }

    return (
        <div className="round-editor">
            <div className="round-editor__info">
                <span
                    className="material-symbols-outlined"
                    style={{ color: "var(--color-text-muted)", fontSize: 18 }}
                >
                    info
                </span>
                <span>
                    {t("roundInfo", {
                        n: roundNum,
                        count: themes.length,
                        values: values.join(", "),
                    })}
                </span>
            </div>

            {themes.map((theme, tIdx) => {
                const themeKey = `${round}-${tIdx}`
                const isExpanded = expanded[themeKey]
                const themeQuestions = questions
                    .filter((q) => q.theme === theme)
                    .sort((a, b) => a.value - b.value)

                return (
                    <div key={tIdx} className="editor-theme">
                        <div
                            className="editor-theme__header"
                            onClick={() => toggle(themeKey)}
                        >
                            <span
                                className={`material-symbols-outlined editor-theme__chevron${isExpanded ? " editor-theme__chevron--open" : ""}`}
                            >
                                chevron_right
                            </span>
                            <input
                                type="text"
                                className={`editor-theme__name${isDuplicateTheme(tIdx) ? " editor-theme__name--duplicate" : ""}`}
                                value={
                                    editorLang === "en"
                                        ? roundData.themesEn?.[tIdx] || ""
                                        : theme
                                }
                                onChange={(e) =>
                                    updateThemeName(tIdx, e.target.value)
                                }
                                onClick={(e) => e.stopPropagation()}
                                placeholder={t("themePlaceholder")}
                            />
                            <span className="editor-theme__count">
                                {themeQuestions.length}/5
                            </span>
                            {themes.length > 1 && (
                                <button
                                    type="button"
                                    className="editor-theme__remove"
                                    onClick={(e) => {
                                        e.stopPropagation()
                                        removeTheme(tIdx)
                                    }}
                                    title={t("deleteTheme")}
                                >
                                    <span className="material-symbols-outlined">
                                        close
                                    </span>
                                </button>
                            )}
                        </div>

                        <div
                            className={`editor-theme__body${isExpanded ? " editor-theme__body--open" : ""}`}
                        >
                            <div className="editor-theme__body__inner">
                                <div className="editor-theme__questions">
                                    {values.map((v) => {
                                        const q = themeQuestions.find(
                                            (q) => q.value === v,
                                        )
                                        return (
                                            <div
                                                key={v}
                                                className="editor-question"
                                            >
                                                <div className="editor-question__value">
                                                    {v}
                                                </div>
                                                <div className="editor-question__fields">
                                                    <textarea
                                                        className="editor-question__text"
                                                        value={
                                                            editorLang === "en"
                                                                ? q?.textEn ||
                                                                  ""
                                                                : q?.text || ""
                                                        }
                                                        onChange={(e) =>
                                                            updateQuestion(
                                                                theme,
                                                                v,
                                                                editorLang ===
                                                                    "en"
                                                                    ? "textEn"
                                                                    : "text",
                                                                e.target.value,
                                                            )
                                                        }
                                                        placeholder={
                                                            editorLang === "en"
                                                                ? t(
                                                                      "questionTextEn",
                                                                  )
                                                                : t(
                                                                      "questionText",
                                                                  )
                                                        }
                                                        rows={2}
                                                    />
                                                    <input
                                                        type="text"
                                                        className="editor-question__answer"
                                                        value={
                                                            editorLang === "en"
                                                                ? q?.answerEn ||
                                                                  ""
                                                                : q?.answer ||
                                                                  ""
                                                        }
                                                        onChange={(e) =>
                                                            updateQuestion(
                                                                theme,
                                                                v,
                                                                editorLang ===
                                                                    "en"
                                                                    ? "answerEn"
                                                                    : "answer",
                                                                e.target.value,
                                                            )
                                                        }
                                                        placeholder={
                                                            editorLang === "en"
                                                                ? t("answerEn")
                                                                : t("answer")
                                                        }
                                                    />
                                                    <div className="editor-question__image-row">
                                                        <select
                                                            className="editor-question__image-select"
                                                            value={
                                                                q?.image || ""
                                                            }
                                                            onChange={(e) =>
                                                                updateQuestion(
                                                                    theme,
                                                                    v,
                                                                    "image",
                                                                    e.target
                                                                        .value ||
                                                                        undefined,
                                                                )
                                                            }
                                                        >
                                                            <option value="">
                                                                {t("noImage")}
                                                            </option>
                                                            {getAvailableImages().map(
                                                                (img) => (
                                                                    <option
                                                                        key={
                                                                            img
                                                                        }
                                                                        value={
                                                                            img
                                                                        }
                                                                    >
                                                                        {img}
                                                                    </option>
                                                                ),
                                                            )}
                                                        </select>
                                                        {q?.image &&
                                                            getQuestionImage(
                                                                q.image,
                                                            ) && (
                                                                <img
                                                                    src={getQuestionImage(
                                                                        q.image,
                                                                    )}
                                                                    alt={t(
                                                                        "previewAlt",
                                                                    )}
                                                                    className="editor-question__image-preview"
                                                                />
                                                            )}
                                                    </div>
                                                </div>
                                            </div>
                                        )
                                    })}
                                </div>
                            </div>
                        </div>
                    </div>
                )
            })}

            {themes.length < 6 && (
                <button
                    type="button"
                    className="editor-add-btn"
                    onClick={addTheme}
                >
                    <span className="material-symbols-outlined">add</span>
                    {t("addTheme")}
                </button>
            )}
        </div>
    )
}

/* -------- Спецвопросы -------- */
function SpecialEditor({ data, setData, editorLang = "ru" }) {
    const { t } = useTranslation()
    const sections = [
        {
            key: "catInBag",
            label: t("specialCatInBag"),
            icon: "pets",
            rounds: ["round1", "round2"],
        },
        {
            key: "auction",
            label: t("specialAuction"),
            icon: "gavel",
            rounds: ["round1", "round2"],
        },
        {
            key: "balancing",
            label: t("specialBalancing"),
            icon: "balance",
            rounds: ["round1", "round2"],
        },
    ]

    const updateSpecial = (round, type, idx, field, value) => {
        const next = structuredClone(data)
        next[round].specialQuestions[type][idx][field] = value
        setData(next)
    }

    const addSpecial = (round, type) => {
        const next = structuredClone(data)
        if (!next[round].specialQuestions[type])
            next[round].specialQuestions[type] = []
        next[round].specialQuestions[type].push({ text: "", answer: "" })
        setData(next)
    }

    const removeSpecial = (round, type, idx) => {
        const next = structuredClone(data)
        next[round].specialQuestions[type].splice(idx, 1)
        setData(next)
    }

    return (
        <div className="special-editor">
            {sections.map(({ key, label, icon, rounds }) => (
                <div key={key} className="special-editor__section">
                    <h3 className="special-editor__title">
                        <span className="material-symbols-outlined">
                            {icon}
                        </span>
                        {label}
                    </h3>
                    {rounds.map((round) => {
                        const roundLabel =
                            round === "round1" ? t("round1Tab") : t("round2Tab")
                        const items = data[round]?.specialQuestions?.[key] || []
                        return (
                            <div key={round} className="special-editor__round">
                                <span className="special-editor__round-label">
                                    {roundLabel}
                                </span>
                                {items.map((item, idx) => (
                                    <div
                                        key={idx}
                                        className="editor-question editor-question--special"
                                    >
                                        <div className="editor-question__fields">
                                            <textarea
                                                className="editor-question__text"
                                                value={
                                                    editorLang === "en"
                                                        ? item.textEn || ""
                                                        : item.text || ""
                                                }
                                                onChange={(e) =>
                                                    updateSpecial(
                                                        round,
                                                        key,
                                                        idx,
                                                        editorLang === "en"
                                                            ? "textEn"
                                                            : "text",
                                                        e.target.value,
                                                    )
                                                }
                                                placeholder={
                                                    editorLang === "en"
                                                        ? t("questionTextEn")
                                                        : t("questionText")
                                                }
                                                rows={2}
                                            />
                                            <input
                                                type="text"
                                                className="editor-question__answer"
                                                value={
                                                    editorLang === "en"
                                                        ? item.answerEn || ""
                                                        : item.answer || ""
                                                }
                                                onChange={(e) =>
                                                    updateSpecial(
                                                        round,
                                                        key,
                                                        idx,
                                                        editorLang === "en"
                                                            ? "answerEn"
                                                            : "answer",
                                                        e.target.value,
                                                    )
                                                }
                                                placeholder={
                                                    editorLang === "en"
                                                        ? t("answerEn")
                                                        : t("answer")
                                                }
                                            />
                                        </div>
                                        <button
                                            type="button"
                                            className="editor-question__remove"
                                            onClick={() =>
                                                removeSpecial(round, key, idx)
                                            }
                                        >
                                            <span className="material-symbols-outlined">
                                                close
                                            </span>
                                        </button>
                                    </div>
                                ))}
                                <button
                                    type="button"
                                    className="editor-add-btn editor-add-btn--sm"
                                    onClick={() => addSpecial(round, key)}
                                >
                                    <span className="material-symbols-outlined">
                                        add
                                    </span>
                                    {t("addQuestion")}
                                </button>
                            </div>
                        )
                    })}
                </div>
            ))}
        </div>
    )
}

/* -------- Финал -------- */
function FinalEditor({ data, setData, editorLang = "ru" }) {
    const { t } = useTranslation()
    const themes = data.final?.themes || []

    const updateFinalTheme = (idx, field, value) => {
        const next = structuredClone(data)
        if (field === "name") {
            if (editorLang === "en") {
                next.final.themes[idx].nameEn = value
            } else {
                next.final.themes[idx].name = value
            }
        } else {
            if (!next.final.themes[idx].questions) {
                next.final.themes[idx].questions = [{ text: "", answer: "" }]
            }
            // textEn / answerEn хранятся в том же объекте вопроса
            next.final.themes[idx].questions[0][field] = value
        }
        setData(next)
    }

    const addFinalTheme = () => {
        const next = structuredClone(data)
        next.final.themes.push({
            name: "",
            questions: [{ text: "", answer: "" }],
        })
        setData(next)
    }

    const removeFinalTheme = (idx) => {
        const next = structuredClone(data)
        next.final.themes.splice(idx, 1)
        setData(next)
    }

    return (
        <div className="final-editor">
            <div className="round-editor__info">
                <span
                    className="material-symbols-outlined"
                    style={{ color: "var(--color-text-muted)", fontSize: 18 }}
                >
                    info
                </span>
                <span>{t("finalThemesCount", { count: themes.length })}</span>
            </div>

            {themes.map((theme, idx) => {
                const q = theme.questions?.[0] || {}
                return (
                    <div key={idx} className="editor-final-theme">
                        <div className="editor-final-theme__header">
                            <input
                                type="text"
                                className="editor-theme__name"
                                value={
                                    editorLang === "en"
                                        ? theme.nameEn || ""
                                        : theme.name || ""
                                }
                                onChange={(e) =>
                                    updateFinalTheme(
                                        idx,
                                        "name",
                                        e.target.value,
                                    )
                                }
                                placeholder={t("finalThemePlaceholder")}
                            />
                            <button
                                type="button"
                                className="editor-theme__remove"
                                onClick={() => removeFinalTheme(idx)}
                                title={t("delete")}
                            >
                                <span className="material-symbols-outlined">
                                    close
                                </span>
                            </button>
                        </div>
                        <div className="editor-question__fields">
                            <textarea
                                className="editor-question__text"
                                value={
                                    editorLang === "en"
                                        ? q.textEn || ""
                                        : q.text || ""
                                }
                                onChange={(e) =>
                                    updateFinalTheme(
                                        idx,
                                        editorLang === "en" ? "textEn" : "text",
                                        e.target.value,
                                    )
                                }
                                placeholder={
                                    editorLang === "en"
                                        ? t("questionTextEn")
                                        : t("questionText")
                                }
                                rows={2}
                            />
                            <input
                                type="text"
                                className="editor-question__answer"
                                value={
                                    editorLang === "en"
                                        ? q.answerEn || ""
                                        : q.answer || ""
                                }
                                onChange={(e) =>
                                    updateFinalTheme(
                                        idx,
                                        editorLang === "en"
                                            ? "answerEn"
                                            : "answer",
                                        e.target.value,
                                    )
                                }
                                placeholder={
                                    editorLang === "en"
                                        ? t("answerEn")
                                        : t("answer")
                                }
                            />
                        </div>
                    </div>
                )
            })}

            <button
                type="button"
                className="editor-add-btn"
                onClick={addFinalTheme}
            >
                <span className="material-symbols-outlined">add</span>
                {t("addFinalTheme")}
            </button>
        </div>
    )
}

export default EditorPage
