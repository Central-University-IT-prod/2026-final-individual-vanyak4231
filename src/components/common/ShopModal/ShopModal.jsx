import { useState, useEffect, useRef } from "react"
import { useTranslation } from "react-i18next"
import { useProfiles } from "@/context/ProfileContext"
import { useDevMode } from "@/context/DevModeContext"
import { SHOP_ITEMS, SHOP_CATEGORIES, getItemId } from "@/constants/shopItems"
import { FRAMES, ACCESSORIES } from "@/constants/customization"
import PlayerAvatar from "@/components/common/PlayerAvatar/PlayerAvatar"
import "./ShopModal.css"

function ShopModal({ isOpen, onClose }) {
    const { profiles, purchaseItem, hasItem, addCoins } = useProfiles()
    const { devMode } = useDevMode()
    const { t } = useTranslation()
    const [selectedProfileId, setSelectedProfileId] = useState("")
    const [activeCategory, setActiveCategory] = useState("frame")
    const [message, setMessage] = useState(null)
    const overlayRef = useRef(null)

    // Авто-выбор первого профиля
    useEffect(() => {
        if (isOpen && profiles.length > 0 && !selectedProfileId) {
            setSelectedProfileId(profiles[0].id)
        }
    }, [isOpen, profiles, selectedProfileId])

    useEffect(() => {
        if (!isOpen) return
        const handleKey = (e) => {
            if (e.key === "Escape") onClose()
        }
        window.addEventListener("keydown", handleKey)
        return () => window.removeEventListener("keydown", handleKey)
    }, [isOpen, onClose])

    const handleOverlayClick = (e) => {
        if (e.target === overlayRef.current) onClose()
    }

    if (!isOpen) return null

    const selectedProfile = profiles.find((p) => p.id === selectedProfileId)
    const coins = selectedProfile?.coins || 0
    const items = SHOP_ITEMS.filter((item) => item.type === activeCategory)

    const handleBuy = (item) => {
        if (!selectedProfile) {
            setMessage({ type: "error", text: t("selectProfile") })
            return
        }
        if (coins < item.price) {
            setMessage({ type: "error", text: t("notEnoughCoins") })
            setTimeout(() => setMessage(null), 2000)
            return
        }
        if (hasItem(selectedProfileId, item.id)) {
            setMessage({ type: "info", text: t("alreadyOwned") })
            setTimeout(() => setMessage(null), 2000)
            return
        }
        purchaseItem(selectedProfileId, item.id, item.price)
        setMessage({
            type: "success",
            text: t("itemPurchased", { label: item.label }),
        })
        setTimeout(() => setMessage(null), 2000)
    }

    return (
        <div
            className="shop-overlay"
            ref={overlayRef}
            onClick={handleOverlayClick}
        >
            <div className="shop-modal" role="dialog" aria-label={t("shop")}>
                <div className="shop-modal__header">
                    <h2 className="shop-modal__title">
                        <span className="material-symbols-outlined">
                            storefront
                        </span>
                        {t("shop")}
                    </h2>
                    <button
                        type="button"
                        className="shop-modal__close"
                        onClick={onClose}
                        aria-label={t("close")}
                    >
                        <span className="material-symbols-outlined">close</span>
                    </button>
                </div>

                {profiles.length === 0 ? (
                    <div className="shop-empty">
                        <span className="material-symbols-outlined shop-empty__icon">
                            person_off
                        </span>
                        <p>{t("createShopHint")}</p>
                        <p className="shop-empty__hint">
                            {t("shopHint")}
                            <span
                                className="material-symbols-outlined"
                                style={{
                                    fontSize: 18,
                                    verticalAlign: "middle",
                                }}
                            >
                                group
                            </span>
                            {t("inTopMenu")}
                        </p>
                    </div>
                ) : (
                    <>
                        {/* Выбор профиля + баланс */}
                        <div className="shop-profile-bar">
                            <select
                                className="shop-profile-select"
                                value={selectedProfileId}
                                onChange={(e) =>
                                    setSelectedProfileId(e.target.value)
                                }
                            >
                                {profiles.map((p) => (
                                    <option key={p.id} value={p.id}>
                                        {p.name}
                                    </option>
                                ))}
                            </select>
                            <div className="shop-balance">
                                <span className="material-symbols-outlined shop-coin-icon">
                                    monetization_on
                                </span>
                                <span className="shop-balance__value">
                                    {coins}
                                </span>
                            </div>
                            {devMode && selectedProfile && (
                                <button
                                    type="button"
                                    className="shop-dev-coins-btn"
                                    onClick={() =>
                                        addCoins(selectedProfileId, 500)
                                    }
                                >
                                    +500
                                    <span className="material-symbols-outlined">
                                        monetization_on
                                    </span>
                                </button>
                            )}
                        </div>

                        {/* Категории */}
                        <div className="shop-categories">
                            {SHOP_CATEGORIES.map((cat) => (
                                <button
                                    key={cat.key}
                                    type="button"
                                    className={`shop-category-btn${activeCategory === cat.key ? " shop-category-btn--active" : ""}`}
                                    onClick={() => setActiveCategory(cat.key)}
                                >
                                    <span className="material-symbols-outlined">
                                        {cat.icon}
                                    </span>
                                    {t(cat.label)}
                                </button>
                            ))}
                        </div>

                        {/* Сообщение */}
                        {message && (
                            <div
                                className={`shop-message shop-message--${message.type}`}
                            >
                                {message.text}
                            </div>
                        )}

                        {/* Товары */}
                        <div className="shop-items-grid">
                            {items.map((item) => {
                                const owned =
                                    selectedProfile &&
                                    hasItem(selectedProfileId, item.id)
                                const canAfford = coins >= item.price

                                // Получаем данные предмета из централизованной структуры
                                let itemData = null
                                if (item.type === "frame")
                                    itemData = FRAMES[item.value]
                                else if (item.type === "accessory")
                                    itemData = ACCESSORIES[item.value]

                                return (
                                    <div
                                        key={item.id}
                                        className={`shop-item-card${owned ? " shop-item-card--owned" : ""}${!canAfford && !owned ? " shop-item-card--expensive" : ""}`}
                                    >
                                        <div className="shop-item-card__preview">
                                            {/* Отображение рамки с применёнными стилями */}
                                            {item.type === "frame" &&
                                                itemData && (
                                                    <span
                                                        className="shop-frame-preview"
                                                        style={{
                                                            ...itemData.style,
                                                            width: "48px",
                                                            height: "48px",
                                                            borderRadius: "50%",
                                                            border: "3px solid",
                                                            display: "flex",
                                                            alignItems:
                                                                "center",
                                                            justifyContent:
                                                                "center",
                                                        }}
                                                    >
                                                        <span
                                                            className="material-symbols-outlined"
                                                            style={{
                                                                fontSize:
                                                                    "28px",
                                                                color: "var(--color-accent)",
                                                            }}
                                                        >
                                                            {item.icon}
                                                        </span>
                                                    </span>
                                                )}

                                            {/* Отображение аксессуара с правильной иконкой */}
                                            {item.type === "accessory" &&
                                                itemData && (
                                                    <span className="material-symbols-outlined shop-item-card__icon">
                                                        {itemData.icon ||
                                                            item.icon}
                                                    </span>
                                                )}

                                            {/* Отображение фона карточки */}
                                            {item.type === "cardBg" && (
                                                <span className="material-symbols-outlined shop-item-card__icon">
                                                    {item.icon}
                                                </span>
                                            )}
                                        </div>
                                        <div className="shop-item-card__info">
                                            <span className="shop-item-card__name">
                                                {t(item.label)}
                                            </span>
                                            <span className="shop-item-card__price">
                                                <span className="material-symbols-outlined shop-coin-icon-sm">
                                                    monetization_on
                                                </span>
                                                {item.price}
                                            </span>
                                        </div>
                                        {owned ? (
                                            <div className="shop-item-card__badge shop-item-card__badge--owned">
                                                <span className="material-symbols-outlined">
                                                    check_circle
                                                </span>
                                                {t("owned")}
                                            </div>
                                        ) : (
                                            <button
                                                type="button"
                                                className="shop-item-card__buy"
                                                onClick={() => handleBuy(item)}
                                                disabled={!canAfford}
                                            >
                                                {t("buy")}
                                            </button>
                                        )}
                                    </div>
                                )
                            })}
                        </div>
                    </>
                )}
            </div>
        </div>
    )
}

export default ShopModal
