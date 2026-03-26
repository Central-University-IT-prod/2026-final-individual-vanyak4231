import { describe, expect, it } from "vitest"
import {
    SHOP_ITEMS,
    SHOP_CATEGORIES,
    getItemId,
    getShopItem,
    requiresPurchase,
} from "@/constants/shopItems"

describe("SHOP_CATEGORIES", () => {
    it("has three categories: frame, accessory, cardBg", () => {
        const keys = SHOP_CATEGORIES.map((c) => c.key)
        expect(keys).toContain("frame")
        expect(keys).toContain("accessory")
        expect(keys).toContain("cardBg")
    })
})

describe("SHOP_ITEMS", () => {
    it("is a non-empty array", () => {
        expect(Array.isArray(SHOP_ITEMS)).toBe(true)
        expect(SHOP_ITEMS.length).toBeGreaterThan(0)
    })

    it("every item has required fields: id, type, value, label, price", () => {
        for (const item of SHOP_ITEMS) {
            expect(item).toHaveProperty("id")
            expect(item).toHaveProperty("type")
            expect(item).toHaveProperty("value")
            expect(item).toHaveProperty("label")
            expect(item).toHaveProperty("price")
        }
    })
})

describe("getItemId", () => {
    it("returns null for falsy value (undefined)", () => {
        expect(getItemId("frame", undefined)).toBeNull()
    })

    it("returns null for empty string", () => {
        expect(getItemId("frame", "")).toBeNull()
    })

    it("returns null for 'none' value", () => {
        expect(getItemId("frame", "none")).toBeNull()
        expect(getItemId("accessory", "none")).toBeNull()
        expect(getItemId("cardBg", "none")).toBeNull()
    })

    it("maps cardBg type to cardbg prefix", () => {
        const id = getItemId("cardBg", "dots")
        expect(id).toBe("cardbg-dots")
    })

    it("uses type directly as prefix for non-cardBg types", () => {
        expect(getItemId("frame", "gold")).toBe("frame-gold")
        expect(getItemId("accessory", "crown")).toBe("accessory-crown")
    })
})

describe("getShopItem", () => {
    it("returns null for non-existent id", () => {
        expect(getShopItem("frame-nonexistent-xyz-999")).toBeNull()
    })

    it("returns null for null/undefined id", () => {
        expect(getShopItem(null)).toBeNull()
        expect(getShopItem(undefined)).toBeNull()
    })

    it("returns the correct item when id exists", () => {
        // Use an actual item from SHOP_ITEMS
        const firstItem = SHOP_ITEMS[0]
        const result = getShopItem(firstItem.id)
        expect(result).toBe(firstItem)
    })
})

describe("requiresPurchase", () => {
    it("returns false for falsy value", () => {
        expect(requiresPurchase("frame", undefined)).toBe(false)
        expect(requiresPurchase("frame", null)).toBe(false)
        expect(requiresPurchase("frame", "")).toBe(false)
    })

    it("returns false for 'none' value", () => {
        expect(requiresPurchase("frame", "none")).toBe(false)
        expect(requiresPurchase("accessory", "none")).toBe(false)
        expect(requiresPurchase("cardBg", "none")).toBe(false)
    })

    it("returns true for any non-none non-falsy value (has an id)", () => {
        // getItemId returns non-null, so requiresPurchase => true
        expect(requiresPurchase("frame", "gold")).toBe(true)
        expect(requiresPurchase("cardBg", "dots")).toBe(true)
        expect(requiresPurchase("accessory", "crown")).toBe(true)
    })
})
