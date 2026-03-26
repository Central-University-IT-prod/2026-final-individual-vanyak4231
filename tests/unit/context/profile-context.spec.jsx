import { useEffect } from "react"
import { act, render, waitFor } from "@testing-library/react"
import { beforeEach, describe, expect, it, vi } from "vitest"
import {
    MAX_PROFILES,
    ProfileProvider,
    useProfiles,
} from "@/context/ProfileContext"

// Передает api контекста профилей наружу.
function ProfileProbe({ onReady }) {
    const api = useProfiles()
    useEffect(() => {
        onReady(api)
    }, [api, onReady])
    return null
}

// Рендерит контекст профилей и возвращает доступ к api.
function renderProfiles() {
    let api
    render(
        <ProfileProvider>
            <ProfileProbe
                onReady={(value) => {
                    api = value
                }}
            />
        </ProfileProvider>,
    )
    return { getApi: () => api }
}

// Очищает хранилище перед каждым тестом.
beforeEach(() => {
    localStorage.clear()
    vi.restoreAllMocks()
})

describe("ProfileContext", () => {
    // Проверяет ошибку использования хука вне провайдера.
    it("бросает ошибку вне ProfileProvider", () => {
        const renderOutside = () => {
            function Probe() {
                useProfiles()
                return null
            }
            render(<Probe />)
        }
        expect(renderOutside).toThrow("useProfiles must be used within ProfileProvider")
    })

    // Проверяет создание профиля и поиск по имени без учета регистра.
    it("creates profile and finds it by case insensitive name", async () => {
        const { getApi } = renderProfiles()
        await waitFor(() => expect(getApi()).toBeDefined())

        let created
        await act(async () => {
            created = getApi().createProfile({ name: "Игрок Один", icon: "face" })
        })
        await waitFor(() => {
            expect(getApi().profiles.length).toBe(1)
        })
        const found = getApi().findProfileByName("игрок один")
        expect(
            created.id,
            "Созданный профиль должен содержать идентификатор",
        ).toBeTruthy()
        expect(
            found?.id,
            "Поиск по имени должен находить профиль независимо от регистра",
        ).toBe(created.id)
    })

    // Проверяет обновление и удаление профиля.
    it("обновляет и удаляет профиль", async () => {
        const { getApi } = renderProfiles()
        await waitFor(() => expect(getApi()).toBeDefined())

        let created
        await act(async () => {
            created = getApi().createProfile({ name: "Тест" })
        })

        await act(async () => {
            getApi().updateProfile(created.id, { name: "Тест 2", cardBg: "dots" })
        })

        expect(getApi().getProfile(created.id)?.name).toBe("Тест 2")
        expect(getApi().getProfile(created.id)?.cardBg).toBe("dots")

        await act(async () => {
            getApi().deleteProfile(created.id)
        })

        expect(getApi().getProfile(created.id)).toBeNull()
    })

    // Проверяет ограничения покупки в магазине и снятие монет.
    it("allows purchase only with enough coins and only once", async () => {
        const { getApi } = renderProfiles()
        await waitFor(() => expect(getApi()).toBeDefined())

        let created
        await act(async () => {
            created = getApi().createProfile({ name: "Покупатель", coins: 0 })
        })
        await waitFor(() => {
            expect(getApi().getProfile(created.id)).toBeTruthy()
        })
        const firstTry = getApi().purchaseItem(created.id, "item-1", 100)
        expect(firstTry, "Покупка без монет должна быть запрещена").toBe(false)

        await act(async () => {
            getApi().addCoins(created.id, 200)
        })
        await waitFor(() => {
            expect(getApi().getProfile(created.id)?.coins).toBe(200)
        })
        let secondTry
        await act(async () => {
            secondTry = getApi().purchaseItem(created.id, "item-1", 100)
        })
        let thirdTry
        await act(async () => {
            thirdTry = getApi().purchaseItem(created.id, "item-1", 100)
        })
        const updated = getApi().getProfile(created.id)

        expect(
            secondTry,
            "Покупка с достаточным балансом должна проходить",
        ).toBe(true)
        expect(
            thirdTry,
            "Повторная покупка одного и того же предмета должна блокироваться",
        ).toBe(false)
        expect(
            updated.coins,
            "После покупки монеты должны уменьшаться на цену предмета",
        ).toBe(100)
    })

    // Проверяет дополнительные ветки покупки и hasItem.
    it("обрабатывает покупку несуществующего профиля и hasItem", async () => {
        const { getApi } = renderProfiles()
        await waitFor(() => expect(getApi()).toBeDefined())

        expect(getApi().purchaseItem("no-id", "item", 10)).toBe(false)

        let created
        await act(async () => {
            created = getApi().createProfile({ name: "Коллекционер", coins: 100 })
        })

        expect(getApi().hasItem(created.id, "item-1")).toBe(false)
        await act(async () => {
            getApi().purchaseItem(created.id, "item-1", 30)
        })
        expect(getApi().hasItem(created.id, "item-1")).toBe(true)
    })

    // Проверяет ограничение на максимальное количество профилей.
    it("enforces maximum number of profiles", async () => {
        const { getApi } = renderProfiles()
        await waitFor(() => expect(getApi()).toBeDefined())

        await act(async () => {
            for (let i = 0; i < MAX_PROFILES; i++) {
                getApi().createProfile({ name: `Игрок ${i}` })
            }
        })
        await waitFor(() => {
            expect(getApi().profiles.length).toBe(MAX_PROFILES)
        })
        expect(
            getApi().canCreateProfiles(1),
            "После достижения лимита создание нового профиля должно быть запрещено",
        ).toBe(false)
    })

    // Проверяет поиск по имени с лишними пробелами.
    it("находит профиль по имени после trim", async () => {
        const { getApi } = renderProfiles()
        await waitFor(() => expect(getApi()).toBeDefined())

        let created
        await act(async () => {
            created = getApi().createProfile({ name: "  Игрок Trim  " })
        })

        const found = getApi().findProfileByName("игрок trim")
        expect(found?.id).toBe(created.id)
    })

    // Проверяет безопасную загрузку при ошибке чтения localStorage.
    it("использует пустой список при ошибке localStorage", async () => {
        vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
            throw new Error("storage read error")
        })
        const { getApi } = renderProfiles()
        await waitFor(() => expect(getApi()).toBeDefined())
        expect(getApi().profiles).toEqual([])
    })

    // Проверяет ветку синхронизации через обработчик storage.
    it("обновляет профили через обработчик storage", async () => {
        let storageHandler
        const addSpy = vi
            .spyOn(window, "addEventListener")
            .mockImplementation((type, handler) => {
                if (type === "storage") {
                    storageHandler = handler
                }
            })

        const removeSpy = vi
            .spyOn(window, "removeEventListener")
            .mockImplementation(() => {})

        const { getApi } = renderProfiles()
        await waitFor(() => expect(getApi()).toBeDefined())

        localStorage.setItem(
            "tvoya-igra-profiles",
            JSON.stringify([
                {
                    id: "p-sync",
                    name: "Синхрон",
                    icon: "face",
                    frame: "none",
                    accessory: "none",
                    cardBg: "",
                    coins: 0,
                    purchasedItems: [],
                    createdAt: 1,
                },
            ]),
        )

        act(() => {
            storageHandler({ key: "tvoya-igra-profiles" })
        })

        await waitFor(() => expect(getApi().profiles.length).toBe(1))
        expect(getApi().profiles[0].id).toBe("p-sync")

        addSpy.mockRestore()
        removeSpy.mockRestore()
    })

    // Проверяет дефолтные значения при создании и fallback по отсутствующим веткам.
    it("проставляет дефолты и обрабатывает fallback-ветки", async () => {
        const { getApi } = renderProfiles()
        await waitFor(() => expect(getApi()).toBeDefined())

        let first
        let second
        await act(async () => {
            first = getApi().createProfile({})
            second = getApi().createProfile({ name: "Второй" })
        })

        const created = getApi().getProfile(first.id)
        expect(created.name).toBe("Игрок")
        expect(created.icon).toBe("face")

        await act(async () => {
            getApi().updateProfile(first.id, { cardBg: "waves" })
        })
        expect(getApi().getProfile(first.id)?.cardBg).toBe("waves")
        expect(getApi().getProfile(second.id)?.cardBg).toBe("")

        await act(async () => {
            getApi().addCoins(first.id, 50)
        })
        expect(getApi().getProfile(first.id)?.coins).toBe(50)
        expect(getApi().getProfile(second.id)?.coins).toBe(0)

        await act(async () => {
            getApi().updateProfile(first.id, { purchasedItems: undefined, coins: 60 })
        })

        let purchaseResult
        await act(async () => {
            purchaseResult = getApi().purchaseItem(first.id, "item-fallback", 10)
        })

        expect(purchaseResult).toBe(true)
        expect(getApi().hasItem(first.id, "item-fallback")).toBe(true)
        expect(getApi().hasItem("missing-profile", "x")).toBe(false)
        expect(getApi().findProfileByName("несуществующий")).toBeNull()
    })

})
