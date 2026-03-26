import { useState } from "react"
import { useNavigate, useLocation } from "react-router-dom"
import { useTranslation } from "react-i18next"
import { useDevMode } from "@/context/DevModeContext"
import SettingsModal from "@/components/common/SettingsModal"
import ShopModal from "@/components/common/ShopModal"
import logo from "@/assets/logo.svg"
import "./Header.css"

function Header() {
    const { devMode, toggleDevMode } = useDevMode()
    const { t } = useTranslation()
    const [settingsOpen, setSettingsOpen] = useState(false)
    const [shopOpen, setShopOpen] = useState(false)
    const navigate = useNavigate()
    const location = useLocation()

    // Вспомогательные маршруты - переключаем через replace, чтобы не копить историю
    const AUX_ROUTES = ["/profiles", "/stats", "/editor"]
    const isOnAux = AUX_ROUTES.includes(location.pathname)
    const navTo = (path) => navigate(path, { replace: isOnAux })

    return (
        <>
            <header className="app-header">
                <div className="app-header__logo" aria-hidden="true">
                    <img src={logo} alt={t("logoAlt")} />
                </div>
                <h1 className="app-header__title">{t("appTitle")}</h1>

                <div className="app-header__right">
                    <label className="dev-toggle">
                        <input
                            type="checkbox"
                            className="dev-toggle__input"
                            checked={devMode}
                            onChange={toggleDevMode}
                        />
                        <span className="dev-toggle__switch"></span>
                        <span className="dev-toggle__label">Dev-mode</span>
                    </label>

                    <button
                        type="button"
                        className="header-icon-btn"
                        onClick={() => navTo("/profiles")}
                        aria-label={t("profiles")}
                        title={t("profilesTitle")}
                    >
                        <span className="material-symbols-outlined">group</span>
                    </button>

                    <button
                        type="button"
                        className="header-icon-btn"
                        onClick={() => navTo("/stats")}
                        aria-label={t("stats")}
                        title={t("stats")}
                    >
                        <span className="material-symbols-outlined">
                            bar_chart
                        </span>
                    </button>

                    <button
                        type="button"
                        className="header-icon-btn"
                        onClick={() => navTo("/editor")}
                        aria-label={t("editor")}
                        title={t("editor")}
                    >
                        <span className="material-symbols-outlined">
                            edit_note
                        </span>
                    </button>

                    <div className="header-separator" />

                    <button
                        type="button"
                        className="header-icon-btn"
                        onClick={() => setShopOpen(true)}
                        aria-label={t("shop")}
                        title={t("shop")}
                    >
                        <span className="material-symbols-outlined">
                            storefront
                        </span>
                    </button>

                    <button
                        type="button"
                        className="settings-btn"
                        onClick={() => setSettingsOpen(true)}
                        aria-label={t("settings")}
                        title={t("settings")}
                        data-onboarding="settings-btn"
                    >
                        <span className="material-symbols-outlined">
                            settings
                        </span>
                    </button>
                </div>
            </header>

            <SettingsModal
                isOpen={settingsOpen}
                onClose={() => setSettingsOpen(false)}
            />
            <ShopModal isOpen={shopOpen} onClose={() => setShopOpen(false)} />
        </>
    )
}

export default Header
