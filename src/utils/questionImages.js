/**
 * Утилита для загрузки картинок-подсказок к вопросам.
 * Использует Vite glob import для автоматической загрузки всех файлов из assets/images/.
 */
const imageModules = import.meta.glob("@/assets/images/*", {
    eager: true,
    import: "default",
})

// Создаём маппинг: имя файла → URL
const imageMap = {}
for (const path in imageModules) {
    const fileName = path.split("/").pop()
    imageMap[fileName] = imageModules[path]
}

/**
 * Получить URL картинки-подсказки по имени файла.
 * @param {string|undefined} imageName - имя файла (например, "airbnb.svg")
 * @returns {string|null} - URL картинки или null
 */
export function getQuestionImage(imageName) {
    if (!imageName) return null
    return imageMap[imageName] || null
}

/**
 * Получить список всех доступных картинок.
 * @returns {string[]} - массив имён файлов
 */
export function getAvailableImages() {
    return Object.keys(imageMap)
}
