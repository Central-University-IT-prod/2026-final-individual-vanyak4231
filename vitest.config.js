import { defineConfig } from "vitest/config"
import react from "@vitejs/plugin-react"
import path from "path"
import { fileURLToPath } from "url"

const __dirname = path.dirname(fileURLToPath(import.meta.url))

export default defineConfig({
    plugins: [react()],
    resolve: {
        alias: {
            "@": path.resolve(__dirname, "./src"),
        },
    },
    test: {
        retry: 2,
        environment: "jsdom",
        globals: true,
        setupFiles: ["./tests/setup/vitest.setup.js"],
        css: true,
        include: ["tests/unit/**/*.spec.{js,jsx,ts,tsx}"],
        exclude: ["tests/e2e/**"],
        coverage: {
            provider: "v8",
            reporter: ["text", "html"],
            reportsDirectory: "./coverage",
            include: [
                "src/context/**/*.{js,jsx,ts,tsx}",
                "src/hooks/**/*.{js,jsx,ts,tsx}",
                "src/utils/**/*.{js,jsx,ts,tsx}",
                "src/data/**/*.{js,jsx,ts,tsx}",
                "src/constants/**/*.{js,jsx,ts,tsx}",
            ],
            exclude: ["assets/**", "assets/images/**", "public/**"],
        },
    },
})
