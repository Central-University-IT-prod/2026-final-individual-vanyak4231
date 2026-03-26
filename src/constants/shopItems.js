/**
 * Определение товаров магазина.
 * Товары автоматически генерируются из централизованного файла customization.js
 * "none"-варианты (без рамки, без аксессуара, без фона) бесплатны и не требуют покупки.
 */

import { FRAMES, ACCESSORIES, CARD_BACKGROUNDS } from "./customization"

export const SHOP_CATEGORIES = [
    { key: "frame", label: "catFrames", icon: "frame_inspect" },
    { key: "accessory", label: "catAccessories", icon: "diamond" },
    { key: "cardBg", label: "catCardBg", icon: "palette" },
]

// Генерация товаров из централизованных данных
export const SHOP_ITEMS = [
    // Рамки
    ...Object.entries(FRAMES)
        .filter(([_, data]) => !data.free && data.price)
        .map(([key, data]) => ({
            id: `frame-${key}`,
            type: "frame",
            value: key,
            label: data.label,
            price: data.price,
            icon: data.shopIcon,
        })),

    // Аксессуары
    ...Object.entries(ACCESSORIES)
        .filter(([_, data]) => !data.free && data.price)
        .map(([key, data]) => ({
            id: `accessory-${key}`,
            type: "accessory",
            value: key,
            label: data.label,
            price: data.price,
            icon: data.shopIcon,
        })),

    // Фон карточки
    ...Object.entries(CARD_BACKGROUNDS)
        .filter(([_, data]) => !data.free && data.price)
        .map(([key, data]) => ({
            id: `cardbg-${key}`,
            type: "cardBg",
            value: key,
            label: data.label,
            price: data.price,
            icon: data.shopIcon,
        })),
]

/** Получить ID товара по типу и значению */
export function getItemId(type, value) {
    if (!value || value === "none" || value === "") return null
    const prefix = type === "cardBg" ? "cardbg" : type
    return `${prefix}-${value}`
}

/** Получить товар по ID */
export function getShopItem(id) {
    return SHOP_ITEMS.find((item) => item.id === id) ?? null
}

/** Проверить, требует ли значение покупки */
export function requiresPurchase(type, value) {
    if (!value || value === "none" || value === "") return false
    return getItemId(type, value) !== null
}
