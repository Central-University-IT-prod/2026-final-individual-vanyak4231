/**
 * tests/unit/question-images.spec.js
 *
 * Tests for src/utils/questionImages.js
 * Uses vitest's native import.meta.glob support - no manual mock needed.
 */
import { describe, expect, it } from "vitest"
import { getQuestionImage, getAvailableImages } from "@/utils/questionImages"

describe("getQuestionImage", () => {
    it("returns null for undefined imageName", () => {
        expect(getQuestionImage(undefined)).toBeNull()
    })

    it("returns null for null imageName", () => {
        expect(getQuestionImage(null)).toBeNull()
    })

    it("returns null for empty string imageName", () => {
        expect(getQuestionImage("")).toBeNull()
    })

    it("returns null for a non-existent image file name", () => {
        expect(getQuestionImage("does_not_exist_xyz.png")).toBeNull()
    })

    it("returns a non-null value for an existing image (airbnb.svg)", () => {
        // The file exists in src/assets/images/
        const result = getQuestionImage("airbnb.svg")
        expect(result).not.toBeNull()
    })

    it("returns a non-null value for an existing PNG image (cat.png)", () => {
        const result = getQuestionImage("cat.png")
        expect(result).not.toBeNull()
    })
})

describe("getAvailableImages", () => {
    it("returns an array", () => {
        expect(Array.isArray(getAvailableImages())).toBe(true)
    })

    it("returns a non-empty array (images exist in the asset folder)", () => {
        expect(getAvailableImages().length).toBeGreaterThan(0)
    })

    it("all returned entries are strings (file names)", () => {
        for (const name of getAvailableImages()) {
            expect(typeof name).toBe("string")
            expect(name.length).toBeGreaterThan(0)
        }
    })

    it("includes known image file names", () => {
        const images = getAvailableImages()
        expect(images).toContain("airbnb.svg")
        expect(images).toContain("cat.png")
    })
})
