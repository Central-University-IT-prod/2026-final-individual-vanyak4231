import { useState } from "react"
import { useNavigate } from "react-router-dom"
import { useTranslation } from "react-i18next"
import { useProfiles } from "@/context/ProfileContext"
import { useStats } from "@/context/StatsContext"
import { useDevMode } from "@/context/DevModeContext"
import { AVAILABLE_ICONS } from "@/constants/icons"
import "./ProfilesPage.css"

function ProfilesPage() {
    const navigate = useNavigate()
    const { t, i18n } = useTranslation()
    const { profiles, createProfile, updateProfile, deleteProfile } =
        useProfiles()
    const { getProfileStats } = useStats()
    const { devMode } = useDevMode()
    const [editingId, setEditingId] = useState(null)
    const [showCreate, setShowCreate] = useState(false)
    const [form, setForm] = useState({ name: "", icon: "face" })
    const [deleteConfirm, setDeleteConfirm] = useState(null)
    const [devForm, setDevForm] = useState({ coins: 0, purchasedItems: "" })

    const handleCreate = () => {
        if (!form.name.trim()) return
        createProfile({ name: form.name.trim(), icon: form.icon })
        setForm({ name: "", icon: "face" })
        setShowCreate(false)
    }

    const handleUpdate = (id) => {
        if (!form.name.trim()) return
        const updateData = { name: form.name.trim(), icon: form.icon }

        // Добавляем dev-поля если режим разработчика включен
        if (devMode) {
            const coinsValue = parseInt(devForm.coins, 10)
            if (!isNaN(coinsValue)) {
                updateData.coins = coinsValue
            }

            // Обработка purchasedItems
            if (devForm.purchasedItems.trim()) {
                const items = devForm.purchasedItems
                    .split(",")
                    .map((s) => s.trim())
                    .filter(Boolean)
                updateData.purchasedItems = items
            } else {
                updateData.purchasedItems = []
            }
        }

        updateProfile(id, updateData)
        setEditingId(null)
        setForm({ name: "", icon: "face" })
        setDevForm({ coins: 0, purchasedItems: "" })
    }

    const handleDelete = (id) => {
        deleteProfile(id)
        setDeleteConfirm(null)
    }

    const startEdit = (profile) => {
        setEditingId(profile.id)
        setForm({ name: profile.name, icon: profile.icon || "face" })
        setDevForm({
            coins: profile.coins || 0,
            purchasedItems: (profile.purchasedItems || []).join(", "),
        })
        setShowCreate(false)
    }

    const cancelEdit = () => {
        setEditingId(null)
        setForm({ name: "", icon: "face" })
        setDevForm({ coins: 0, purchasedItems: "" })
    }

    return (
        <section className="profiles-page">
            <div className="profiles-page__header">
                <button
                    type="button"
                    className="profiles-page__back"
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
                <h1>{t("profilesHeading")}</h1>
            </div>

            {/* Список профилей */}
            <div className="profiles-list">
                {profiles.length === 0 && !showCreate && (
                    <div className="profiles-empty">
                        <span className="material-symbols-outlined profiles-empty__icon">
                            group_add
                        </span>
                        <p>{t("noProfiles")}</p>
                        <p className="profiles-empty__hint">
                            {t("createProfileHint")}
                        </p>
                    </div>
                )}

                {profiles.map((profile) => {
                    const stats = getProfileStats(profile.id)
                    const isEditing = editingId === profile.id

                    return (
                        <div key={profile.id} className="profile-card">
                            {isEditing ? (
                                <div className="profile-card__edit">
                                    <div className="profile-card__edit-form">
                                        <input
                                            type="text"
                                            className="profile-card__input"
                                            value={form.name}
                                            onChange={(e) =>
                                                setForm({
                                                    ...form,
                                                    name: e.target.value.slice(
                                                        0,
                                                        12,
                                                    ),
                                                })
                                            }
                                            placeholder={t("name")}
                                            maxLength={12}
                                            autoFocus
                                        />
                                        <div className="profile-card__icon-picker">
                                            {AVAILABLE_ICONS.map((icon) => (
                                                <button
                                                    key={icon}
                                                    type="button"
                                                    className={`profile-icon-btn${form.icon === icon ? " profile-icon-btn--active" : ""}`}
                                                    onClick={() =>
                                                        setForm({
                                                            ...form,
                                                            icon,
                                                        })
                                                    }
                                                >
                                                    <span className="material-symbols-outlined">
                                                        {icon}
                                                    </span>
                                                </button>
                                            ))}
                                        </div>

                                        {devMode && (
                                            <div className="profile-card__dev-fields">
                                                <div>
                                                    <label className="profile-card__dev-label">
                                                        {t("coins")}
                                                    </label>
                                                    <input
                                                        type="number"
                                                        className="profile-card__dev-input"
                                                        value={devForm.coins}
                                                        onChange={(e) =>
                                                            setDevForm({
                                                                ...devForm,
                                                                coins: e.target
                                                                    .value,
                                                            })
                                                        }
                                                        placeholder={t(
                                                            "coinsPlaceholder",
                                                        )}
                                                        min="0"
                                                    />
                                                </div>

                                                <div>
                                                    <label className="profile-card__dev-label">
                                                        {t("ownedItemsLabel")}
                                                    </label>
                                                    <input
                                                        type="text"
                                                        className="profile-card__dev-input"
                                                        value={
                                                            devForm.purchasedItems
                                                        }
                                                        onChange={(e) =>
                                                            setDevForm({
                                                                ...devForm,
                                                                purchasedItems:
                                                                    e.target
                                                                        .value,
                                                            })
                                                        }
                                                        placeholder={t(
                                                            "ownedItemsPlaceholder",
                                                        )}
                                                    />
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                    <div className="profile-card__edit-actions">
                                        <button
                                            type="button"
                                            className="btn-profile-save"
                                            onClick={() =>
                                                handleUpdate(profile.id)
                                            }
                                        >
                                            <span className="material-symbols-outlined">
                                                check
                                            </span>
                                            {t("save")}
                                        </button>
                                        <button
                                            type="button"
                                            className="btn-profile-cancel"
                                            onClick={cancelEdit}
                                        >
                                            {t("cancel")}
                                        </button>
                                    </div>
                                </div>
                            ) : (
                                <>
                                    <div className="profile-card__main">
                                        <div className="profile-card__avatar">
                                            <span className="material-symbols-outlined profile-card__avatar-icon">
                                                {profile.icon || "face"}
                                            </span>
                                        </div>
                                        <div className="profile-card__info">
                                            <span className="profile-card__name">
                                                {profile.name}
                                            </span>
                                            <div className="profile-card__stats">
                                                <span className="profile-card__coins">
                                                    <span
                                                        className="material-symbols-outlined"
                                                        style={{
                                                            fontSize: 16,
                                                            color: "#f59e0b",
                                                        }}
                                                    >
                                                        monetization_on
                                                    </span>
                                                    {profile.coins || 0}
                                                </span>
                                                <span className="profile-card__games">
                                                    {stats.totalGames}{" "}
                                                    {declGames(
                                                        stats.totalGames,
                                                        i18n.language,
                                                    )}
                                                </span>
                                                {stats.wins > 0 && (
                                                    <span className="profile-card__wins">
                                                        <span
                                                            className="material-symbols-outlined"
                                                            style={{
                                                                fontSize: 14,
                                                            }}
                                                        >
                                                            emoji_events
                                                        </span>
                                                        {stats.wins}
                                                    </span>
                                                )}
                                            </div>
                                            <div className="profile-card__items">
                                                {(profile.purchasedItems
                                                    ?.length || 0) > 0 && (
                                                    <span className="profile-card__items-count">
                                                        <span
                                                            className="material-symbols-outlined"
                                                            style={{
                                                                fontSize: 14,
                                                            }}
                                                        >
                                                            shopping_bag
                                                        </span>
                                                        {
                                                            profile
                                                                .purchasedItems
                                                                .length
                                                        }{" "}
                                                        {declItems(
                                                            profile
                                                                .purchasedItems
                                                                .length,
                                                            i18n.language,
                                                        )}
                                                    </span>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                    <div className="profile-card__actions">
                                        <button
                                            type="button"
                                            className="btn-profile-edit"
                                            onClick={() => startEdit(profile)}
                                            title={t("edit")}
                                        >
                                            <span className="material-symbols-outlined">
                                                edit
                                            </span>
                                        </button>
                                        {deleteConfirm === profile.id ? (
                                            <div className="profile-card__delete-confirm">
                                                <span>
                                                    {t("deleteConfirm")}
                                                </span>
                                                <button
                                                    type="button"
                                                    className="btn-profile-delete-yes"
                                                    onClick={() =>
                                                        handleDelete(profile.id)
                                                    }
                                                >
                                                    {t("yes")}
                                                </button>
                                                <button
                                                    type="button"
                                                    className="btn-profile-delete-no"
                                                    onClick={() =>
                                                        setDeleteConfirm(null)
                                                    }
                                                >
                                                    {t("no")}
                                                </button>
                                            </div>
                                        ) : (
                                            <button
                                                type="button"
                                                className="btn-profile-delete"
                                                onClick={() =>
                                                    setDeleteConfirm(profile.id)
                                                }
                                                title={t("delete")}
                                            >
                                                <span className="material-symbols-outlined">
                                                    delete
                                                </span>
                                            </button>
                                        )}
                                    </div>
                                </>
                            )}
                        </div>
                    )
                })}

                {/* Форма создания */}
                {showCreate ? (
                    <div className="profile-card profile-card--create">
                        <div className="profile-card__edit">
                            <div className="profile-card__edit-form">
                                <input
                                    type="text"
                                    className="profile-card__input"
                                    value={form.name}
                                    onChange={(e) =>
                                        setForm({
                                            ...form,
                                            name: e.target.value.slice(0, 12),
                                        })
                                    }
                                    placeholder={t("newProfilePlaceholder")}
                                    maxLength={12}
                                    autoFocus
                                    onKeyDown={(e) =>
                                        e.key === "Enter" && handleCreate()
                                    }
                                />
                                <div className="profile-card__icon-picker">
                                    {AVAILABLE_ICONS.map((icon) => (
                                        <button
                                            key={icon}
                                            type="button"
                                            className={`profile-icon-btn${form.icon === icon ? " profile-icon-btn--active" : ""}`}
                                            onClick={() =>
                                                setForm({ ...form, icon })
                                            }
                                        >
                                            <span className="material-symbols-outlined">
                                                {icon}
                                            </span>
                                        </button>
                                    ))}
                                </div>
                            </div>
                            <div className="profile-card__edit-actions">
                                <button
                                    type="button"
                                    className="btn-profile-save"
                                    onClick={handleCreate}
                                >
                                    <span className="material-symbols-outlined">
                                        check
                                    </span>
                                    {t("create")}
                                </button>
                                <button
                                    type="button"
                                    className="btn-profile-cancel"
                                    onClick={() => {
                                        setShowCreate(false)
                                        setForm({ name: "", icon: "face" })
                                    }}
                                >
                                    {t("cancel")}
                                </button>
                            </div>
                        </div>
                    </div>
                ) : (
                    <button
                        type="button"
                        className="profiles-add-btn"
                        onClick={() => {
                            setShowCreate(true)
                            setEditingId(null)
                            setForm({ name: "", icon: "face" })
                        }}
                    >
                        <span className="material-symbols-outlined">add</span>
                        {t("createProfile")}
                    </button>
                )}
            </div>
        </section>
    )
}

/** Склонение слова «игра» */
function declGames(n, lang) {
    if (lang === "en") return n === 1 ? "game" : "games"
    const abs = Math.abs(n) % 100
    const last = abs % 10
    if (abs > 10 && abs < 20) return "игр"
    if (last === 1) return "игра"
    if (last >= 2 && last <= 4) return "игры"
    return "игр"
}

/** Склонение слова «предмет» */
function declItems(n, lang) {
    if (lang === "en") return n === 1 ? "item" : "items"
    const abs = Math.abs(n) % 100
    const last = abs % 10
    if (abs > 10 && abs < 20) return "предметов"
    if (last === 1) return "предмет"
    if (last >= 2 && last <= 4) return "предмета"
    return "предметов"
}

export default ProfilesPage
