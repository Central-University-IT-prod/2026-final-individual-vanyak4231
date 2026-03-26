/**
 * Выводит сообщение до запуска webServer, чтобы было видно, что e2e запустились.
 * Сервер (build + preview) может подниматься 20–60 с.
 */
export default async function globalSetup() {
    console.log(
        "\n[E2E] Запуск тестов. Ожидание сборки и сервера (до ~1 мин)...\n",
    )
}
