import { defineConfig, devices } from "@playwright/test"

const silentSettings = JSON.stringify({
    soundEnabled: false,
    hostVoiceEnabled: false,
})

export default defineConfig({
    testDir: "./tests/e2e",
    globalSetup: "./tests/e2e/globalSetup.js",
    fullyParallel: true,
    forbidOnly: !!process.env.CI,
    retries: 2,
    workers: 5,
    reporter: [["list"], ["html", { open: "never" }]],
    use: {
        baseURL: "http://127.0.0.1:4173",
        trace: "retain-on-failure",
        screenshot: "only-on-failure",
        video: "retain-on-failure",
        storageState: {
            cookies: [],
            origins: [
                {
                    origin: "http://127.0.0.1:4173",
                    localStorage: [
                        {
                            name: "tvoya-igra-settings",
                            value: silentSettings,
                        },
                    ],
                },
            ],
        },
    },
    webServer: {
        command:
            "npm run build && npx vite preview --host 127.0.0.1 --port 4173",
        url: "http://127.0.0.1:4173",
        reuseExistingServer: !process.env.CI,
        timeout: 180000,
    },
    projects: [
        {
            name: "chromium",
            use: {
                ...devices["Desktop Chrome"],
                launchOptions: { args: ["--mute-audio"] },
            },
        },
    ],
})
