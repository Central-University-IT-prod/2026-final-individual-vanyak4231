import { test, expect } from "@playwright/test"
import { openApp, enableDevMode } from "../helpers/gameHelpers.js"

// Создает профиль через страницу профилей.
async function createsProfile({ page }) {
    await openApp(page)
    await page.getByRole("button", { name: "Профили" }).click()
    await expect(
        page.getByRole("heading", { name: "Профили игроков" }),
    ).toBeVisible()
    await page.getByRole("button", { name: "Создать профиль" }).click()
    await page.getByPlaceholder("Имя нового профиля").fill("Тестер")
    await page.getByRole("button", { name: "Создать" }).click()
    await expect(
        page.locator(".profile-card__name", { hasText: "Тестер" }),
    ).toBeVisible()
}

// Проверяет покупку предмета в магазине в dev mode.
async function buysItemInShop({ page }) {
    await openApp(page)
    await page.getByRole("button", { name: "Профили" }).click()
    await page.getByRole("button", { name: "Создать профиль" }).click()
    await page.getByPlaceholder("Имя нового профиля").fill("Покупатель")
    await page.getByRole("button", { name: "Создать" }).click()

    await enableDevMode(page)
    await page.getByRole("button", { name: "Магазин" }).click()
    await expect(page.getByRole("dialog", { name: "Магазин" })).toBeVisible()
    await page.getByRole("button", { name: /\+500/ }).click()

    const firstBuyButton = page.locator(".shop-item-card__buy").first()
    await firstBuyButton.click()
    await expect(
        page.locator(".shop-item-card__badge--owned").first(),
    ).toBeVisible()
}

// Проверяет открытие раздела статистики.
async function opensStatsPage({ page }) {
    await openApp(page)
    await page.getByRole("button", { name: "Статистика" }).click()
    await expect(
        page.getByRole("heading", { name: "Статистика" }),
    ).toBeVisible()
    await expect(page.getByText("Нет сыгранных партий")).toBeVisible()
}

test("профили позволяют создать нового игрока", createsProfile)
test("магазин позволяет покупать предметы за монеты", buysItemInShop)
test("страница статистики доступна из шапки", opensStatsPage)
