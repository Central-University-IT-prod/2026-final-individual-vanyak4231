import path from "path"
import { test, expect } from "@playwright/test"
import { openApp } from "../helpers/gameHelpers.js"

// Проверяет импорт с ошибкой валидации структуры.
async function showsImportValidationError({ page }) {
    await openApp(page)
    await page.getByRole("button", { name: "Редактор вопросов" }).click()
    await expect(
        page.getByRole("heading", { name: "Редактор вопросов" }),
    ).toBeVisible()

    const invalidFile = path.resolve("tests/fixtures/questions-invalid.json")
    await page.locator("input[type='file']").setInputFiles(invalidFile)
    await expect(page.locator(".editor-import-msg--error")).toBeVisible()
}

// Проверяет успешный импорт валидного файла.
async function importsValidQuestionPack({ page }) {
    await openApp(page)
    await page.getByRole("button", { name: "Редактор вопросов" }).click()

    const validFile = path.resolve("tests/fixtures/questions-valid.json")
    await page.locator("input[type='file']").setInputFiles(validFile)
    await expect(page.locator(".editor-import-msg--success")).toBeVisible()
}

// Проверяет экспорт вопросов в json файл.
async function exportsQuestionPackToFile({ page }) {
    await openApp(page)
    await page.getByRole("button", { name: "Редактор вопросов" }).click()

    const downloadPromise = page.waitForEvent("download")
    await page.getByRole("button", { name: "Экспорт" }).click()
    const download = await downloadPromise
    expect(
        download.suggestedFilename(),
        "Экспорт должен отдать json файл",
    ).toContain(".json")
}

test(
    "импорт вопросов показывает ошибку на неверном формате",
    showsImportValidationError,
)
test("импорт вопросов принимает корректный json", importsValidQuestionPack)
test("экспорт вопросов скачивает json файл", exportsQuestionPackToFile)
