import "@testing-library/jest-dom/vitest"

// Сбрасывает localStorage и sessionStorage перед каждым тестом.
beforeEach(() => {
    localStorage.clear()
    sessionStorage.clear()
})
