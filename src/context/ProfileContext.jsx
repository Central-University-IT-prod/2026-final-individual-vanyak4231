import {
    createContext,
    useContext,
    useState,
    useEffect,
    useCallback,
} from "react"

const STORAGE_KEY = "tvoya-igra-profiles"
export const MAX_PROFILES = 10

const ProfileContext = createContext()

function generateId() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 7)
}

function loadProfiles() {
    try {
        const raw = localStorage.getItem(STORAGE_KEY)
        return raw ? JSON.parse(raw) : []
    } catch {
        return []
    }
}

function saveProfiles(profiles) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(profiles))
}

export function ProfileProvider({ children }) {
    const [profiles, setProfiles] = useState(loadProfiles)

    useEffect(() => {
        const handleStorage = (e) => {
            if (e.key === STORAGE_KEY) {
                setProfiles(loadProfiles())
            }
        }
        window.addEventListener("storage", handleStorage)
        return () => window.removeEventListener("storage", handleStorage)
    }, [])

    const updateProfiles = useCallback((updater) => {
        setProfiles((prev) => {
            const next = typeof updater === "function" ? updater(prev) : updater
            saveProfiles(next)
            return next
        })
    }, [])

    const createProfile = useCallback(
        (data) => {
            const profile = {
                id: generateId(),
                name: data.name || "Игрок",
                icon: data.icon || "face",
                frame: "none",
                accessory: "none",
                cardBg: "",
                coins: 0,
                purchasedItems: [],
                createdAt: Date.now(),
                ...data,
            }
            updateProfiles((prev) => [...prev, profile])
            return profile
        },
        [updateProfiles],
    )

    const updateProfile = useCallback(
        (id, patch) => {
            updateProfiles((prev) =>
                prev.map((p) => (p.id === id ? { ...p, ...patch } : p)),
            )
        },
        [updateProfiles],
    )

    const deleteProfile = useCallback(
        (id) => {
            updateProfiles((prev) => prev.filter((p) => p.id !== id))
        },
        [updateProfiles],
    )

    const addCoins = useCallback(
        (id, amount) => {
            updateProfiles((prev) =>
                prev.map((p) =>
                    p.id === id ? { ...p, coins: (p.coins || 0) + amount } : p,
                ),
            )
        },
        [updateProfiles],
    )

    const purchaseItem = useCallback(
        (id, itemId, price) => {
            const profile = profiles.find((p) => p.id === id)
            if (!profile) return false
            if ((profile.coins || 0) < price) return false
            if (profile.purchasedItems?.includes(itemId)) return false

            updateProfiles((prev) =>
                prev.map((p) => {
                    if (p.id !== id) return p
                    return {
                        ...p,
                        coins: p.coins - price,
                        purchasedItems: [...(p.purchasedItems || []), itemId],
                    }
                }),
            )
            return true
        },
        [profiles, updateProfiles],
    )

    const hasItem = useCallback(
        (id, itemId) => {
            const profile = profiles.find((p) => p.id === id)
            return profile?.purchasedItems?.includes(itemId) ?? false
        },
        [profiles],
    )

    const getProfile = useCallback(
        (id) => {
            return profiles.find((p) => p.id === id) ?? null
        },
        [profiles],
    )

    const canCreateProfiles = useCallback(
        (count = 1) => {
            return profiles.length + count <= MAX_PROFILES
        },
        [profiles],
    )

    const findProfileByName = useCallback(
        (name) => {
            const trimmed = name.trim().toLowerCase()
            return (
                profiles.find((p) => p.name.trim().toLowerCase() === trimmed) ??
                null
            )
        },
        [profiles],
    )

    const value = {
        profiles,
        createProfile,
        updateProfile,
        deleteProfile,
        addCoins,
        purchaseItem,
        hasItem,
        getProfile,
        canCreateProfiles,
        findProfileByName,
    }

    return (
        <ProfileContext.Provider value={value}>
            {children}
        </ProfileContext.Provider>
    )
}

export function useProfiles() {
    const context = useContext(ProfileContext)
    if (!context) {
        throw new Error("useProfiles must be used within ProfileProvider")
    }
    return context
}

