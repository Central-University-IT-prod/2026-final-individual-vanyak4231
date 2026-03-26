import { useState, useMemo, useEffect } from "react"
import { useNavigate } from "react-router-dom"
import { useTranslation } from "react-i18next"
import { useStats } from "@/context/StatsContext"
import { useProfiles } from "@/context/ProfileContext"
import "./StatsPage.css"

/** Форматирование даты */
function formatDate(ts, lang) {
    const d = new Date(ts)
    const locale = lang === "en" ? "en-US" : "ru-RU"
    return d.toLocaleDateString(locale, {
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
    })
}

function StatsPage() {
    const navigate = useNavigate()
    const { history, getProfileStats, getRecords, clearHistory } = useStats()
    const { profiles } = useProfiles()
    const { t, i18n } = useTranslation()
    const [activeTab, setActiveTab] = useState("history")
    const [selectedProfileId, setSelectedProfileId] = useState(
        profiles[0]?.id || "",
    )
    const [showClearConfirm, setShowClearConfirm] = useState(false)

    const tabs = [
        { key: "history", label: t("historyTab"), icon: "history" },
        { key: "profiles", label: t("statsTab"), icon: "person" },
        { key: "records", label: t("recordsTab"), icon: "emoji_events" },
        { key: "charts", label: t("chartsTab"), icon: "bar_chart" },
    ]

    return (
        <section className="stats-page">
            <div className="stats-page__header">
                <button
                    type="button"
                    className="stats-page__back"
                    onClick={() =>
                        navigate(
                            sessionStorage.getItem(
                                "tvoya-igra-last-main-route",
                            ) || "/",
                        )
                    }
                    aria-label={t("back")}
                >
                    <span className="material-symbols-outlined">
                        arrow_back
                    </span>
                </button>
                <h1>{t("statsHeading")}</h1>
                {history.length > 0 && (
                    <div className="stats-page__clear">
                        {showClearConfirm ? (
                            <div className="stats-clear-confirm">
                                <span>{t("clearHistoryConfirm")}</span>
                                <button
                                    type="button"
                                    className="stats-clear-yes"
                                    onClick={() => {
                                        clearHistory()
                                        setShowClearConfirm(false)
                                    }}
                                >
                                    {t("yes")}
                                </button>
                                <button
                                    type="button"
                                    className="stats-clear-no"
                                    onClick={() => setShowClearConfirm(false)}
                                >
                                    {t("no")}
                                </button>
                            </div>
                        ) : (
                            <button
                                type="button"
                                className="stats-clear-btn"
                                onClick={() => setShowClearConfirm(true)}
                                title={t("clearHistory")}
                            >
                                <span className="material-symbols-outlined">
                                    delete_sweep
                                </span>
                            </button>
                        )}
                    </div>
                )}
            </div>

            {/* Табы */}
            <div className="stats-tabs">
                {tabs.map((tab) => (
                    <button
                        key={tab.key}
                        type="button"
                        className={`stats-tab${activeTab === tab.key ? " stats-tab--active" : ""}`}
                        onClick={() => setActiveTab(tab.key)}
                    >
                        <span className="material-symbols-outlined">
                            {tab.icon}
                        </span>
                        {tab.label}
                    </button>
                ))}
            </div>

            <div className="stats-content">
                {activeTab === "history" && (
                    <HistorySection history={history} lang={i18n.language} />
                )}
                {activeTab === "profiles" && (
                    <ProfilesStatsSection
                        profiles={profiles}
                        selectedProfileId={selectedProfileId}
                        onSelectProfile={setSelectedProfileId}
                        getProfileStats={getProfileStats}
                    />
                )}
                {activeTab === "records" && (
                    <RecordsSection
                        getRecords={getRecords}
                        history={history}
                        lang={i18n.language}
                    />
                )}
                {activeTab === "charts" && (
                    <ChartsSection
                        profiles={profiles}
                        history={history}
                        getProfileStats={getProfileStats}
                    />
                )}
            </div>
        </section>
    )
}

/* -------- История -------- */
function HistorySection({ history, lang }) {
    const { t } = useTranslation()
    if (history.length === 0) {
        return (
            <div className="stats-empty">
                <span className="material-symbols-outlined stats-empty__icon">
                    sports_esports
                </span>
                <p>{t("noGamesPlayed")}</p>
                <p className="stats-empty__hint">{t("playGameHint")}</p>
            </div>
        )
    }

    return (
        <div className="stats-history">
            {history.map((game) => (
                <div key={game.id} className="stats-game-card">
                    <div className="stats-game-card__header">
                        <span className="stats-game-card__date">
                            {formatDate(game.date, lang)}
                        </span>
                    </div>
                    <div className="stats-game-card__players">
                        {game.players
                            ?.sort((a, b) => a.place - b.place)
                            .map((p, i) => (
                                <div
                                    key={i}
                                    className={`stats-game-player${p.place === 1 ? " stats-game-player--winner" : ""}`}
                                >
                                    <span className="stats-game-player__place">
                                        {p.place === 1 ? (
                                            <span className="material-symbols-outlined">
                                                workspace_premium
                                            </span>
                                        ) : p.place === 2 ? (
                                            <span className="material-symbols-outlined">
                                                workspace_premium
                                            </span>
                                        ) : p.place === 3 ? (
                                            <span className="material-symbols-outlined">
                                                workspace_premium
                                            </span>
                                        ) : (
                                            `${p.place}.`
                                        )}
                                    </span>
                                    <span className="stats-game-player__name">
                                        {p.name}
                                    </span>
                                    <span className="stats-game-player__score">
                                        {p.score}
                                    </span>
                                    {p.coinsEarned > 0 && (
                                        <span className="stats-game-player__coins">
                                            +{p.coinsEarned}
                                            <span
                                                className="material-symbols-outlined"
                                                style={{
                                                    fontSize: 14,
                                                    color: "#f59e0b",
                                                }}
                                            >
                                                monetization_on
                                            </span>
                                        </span>
                                    )}
                                </div>
                            ))}
                    </div>
                </div>
            ))}
        </div>
    )
}

/* -------- Статистика профиля -------- */
function ProfilesStatsSection({
    profiles,
    selectedProfileId,
    onSelectProfile,
    getProfileStats,
}) {
    const { t } = useTranslation()
    const stats = useMemo(
        () => (selectedProfileId ? getProfileStats(selectedProfileId) : null),
        [selectedProfileId, getProfileStats],
    )

    if (profiles.length === 0) {
        return (
            <div className="stats-empty">
                <span className="material-symbols-outlined stats-empty__icon">
                    person_off
                </span>
                <p>{t("noProfilesStats")}</p>
                <p className="stats-empty__hint">
                    {t("createProfileStatsHint")}
                </p>
            </div>
        )
    }

    return (
        <div className="stats-profile-section">
            <select
                className="stats-profile-select"
                value={selectedProfileId}
                onChange={(e) => onSelectProfile(e.target.value)}
            >
                {profiles.map((p) => (
                    <option key={p.id} value={p.id}>
                        {p.name}
                    </option>
                ))}
            </select>

            {stats && (
                <div className="stats-grid">
                    <StatCard
                        icon="sports_esports"
                        label={t("totalGames")}
                        value={stats.totalGames}
                    />
                    <StatCard
                        icon="emoji_events"
                        label={t("wins")}
                        value={stats.wins}
                    />
                    <StatCard
                        icon="percent"
                        label={t("winRate")}
                        value={`${stats.winRate}%`}
                    />
                    <StatCard
                        icon="trending_up"
                        label={t("avgScore")}
                        value={stats.avgScore}
                    />
                    <StatCard
                        icon="military_tech"
                        label={t("maxScore")}
                        value={stats.maxScore}
                    />
                    <StatCard
                        icon="monetization_on"
                        label={t("totalCoins")}
                        value={stats.totalCoins}
                        color="#f59e0b"
                    />
                    <StatCard
                        icon="local_fire_department"
                        label={t("winStreak")}
                        value={stats.winStreak}
                    />
                    <StatCard
                        icon="bolt"
                        label={t("currentStreak")}
                        value={stats.currentStreak}
                    />
                </div>
            )}
        </div>
    )
}

function StatCard({ icon, label, value, color }) {
    return (
        <div className="stat-card">
            <span
                className="material-symbols-outlined stat-card__icon"
                style={color ? { color } : undefined}
            >
                {icon}
            </span>
            <span className="stat-card__value">{value}</span>
            <span className="stat-card__label">{label}</span>
        </div>
    )
}

/* -------- Рекорды -------- */
function RecordsSection({ getRecords, history, lang }) {
    const { t } = useTranslation()
    const records = useMemo(() => getRecords(), [getRecords])

    if (!records || history.length === 0) {
        return (
            <div className="stats-empty">
                <span className="material-symbols-outlined stats-empty__icon">
                    emoji_events
                </span>
                <p>{t("noRecords")}</p>
                <p className="stats-empty__hint">{t("playOneGame")}</p>
            </div>
        )
    }

    return (
        <div className="stats-records">
            <RecordCard
                icon="military_tech"
                title={t("maxScoreRecord")}
                value={records.highestScore.value}
                player={records.highestScore.player}
                date={records.highestScore.date}
                lang={lang}
            />
            <RecordCard
                icon="monetization_on"
                title={t("mostCoinsRecord")}
                value={records.mostCoins.value}
                player={records.mostCoins.player}
                date={records.mostCoins.date}
                color="#f59e0b"
                lang={lang}
            />
        </div>
    )
}

function RecordCard({ icon, title, value, player, date, color, lang }) {
    return (
        <div className="record-card">
            <div className="record-card__header">
                <span
                    className="material-symbols-outlined record-card__icon"
                    style={color ? { color } : undefined}
                >
                    {icon}
                </span>
                <span className="record-card__title">{title}</span>
            </div>
            <div className="record-card__value">{value}</div>
            <div className="record-card__meta">
                {player && (
                    <span className="record-card__player">{player}</span>
                )}
                {date > 0 && (
                    <span className="record-card__date">
                        {formatDate(date, lang)}
                    </span>
                )}
            </div>
        </div>
    )
}

/* -------- Графики -------- */
function ChartsSection({ profiles, history, getProfileStats }) {
    const { t } = useTranslation()
    const [chartReady, setChartReady] = useState(false)

    // Данные побед по профилям (hooks всегда вызываются до любого return)
    const winData = useMemo(() => {
        return profiles
            .map((p) => {
                const stats = getProfileStats(p.id)
                return {
                    name: p.name,
                    wins: stats.wins,
                    games: stats.totalGames,
                    avgScore: stats.avgScore,
                    winRate: stats.winRate,
                    maxScore: stats.maxScore,
                }
            })
            .filter((d) => d.games > 0)
    }, [profiles, getProfileStats])

    // После монтирования включаем анимацию (width transition)
    useEffect(() => {
        const id = requestAnimationFrame(() => setChartReady(true))
        return () => {
            cancelAnimationFrame(id)
            setChartReady(false)
        }
    }, [])

    if (history.length === 0) {
        return (
            <div className="stats-empty">
                <span className="material-symbols-outlined stats-empty__icon">
                    bar_chart
                </span>
                <p>{t("noChartData")}</p>
                <p className="stats-empty__hint">{t("playMultipleGames")}</p>
            </div>
        )
    }

    const maxWins = Math.max(...winData.map((d) => d.wins), 1)
    const maxAvg = Math.max(...winData.map((d) => Math.abs(d.avgScore)), 100)
    const maxMax = Math.max(...winData.map((d) => d.maxScore), 100)

    return (
        <div className="stats-charts">
            {/* График побед - барчарт */}
            <div className="chart-section">
                <h3 className="chart-title">
                    <span className="material-symbols-outlined">
                        emoji_events
                    </span>
                    {t("winsByProfile")}
                </h3>
                {winData.length > 0 ? (
                    <div className="bar-chart">
                        {winData.map((d, i) => (
                            <div key={d.name} className="bar-chart__row">
                                <span className="bar-chart__label">
                                    {d.name}
                                </span>
                                <div className="bar-chart__track">
                                    <div
                                        className="bar-chart__fill"
                                        style={{
                                            width: chartReady
                                                ? `${(d.wins / maxWins) * 100}%`
                                                : "0%",
                                            background: `var(--player-${i % 4}-base)`,
                                            transitionDelay: `${i * 0.1}s`,
                                        }}
                                    />
                                </div>
                                <span className="bar-chart__value">
                                    {d.wins}
                                </span>
                            </div>
                        ))}
                    </div>
                ) : (
                    <p className="chart-nodata">{t("noData")}</p>
                )}
            </div>

            {/* Средний счёт - горизонтальный барчарт */}
            <div className="chart-section">
                <h3 className="chart-title">
                    <span className="material-symbols-outlined">
                        trending_up
                    </span>
                    {t("avgScoreChart")}
                </h3>
                {winData.length > 0 ? (
                    <div className="bar-chart">
                        {winData.map((d, i) => (
                            <div key={d.name} className="bar-chart__row">
                                <span className="bar-chart__label">
                                    {d.name}
                                </span>
                                <div className="bar-chart__track">
                                    <div
                                        className="bar-chart__fill"
                                        style={{
                                            width: chartReady
                                                ? `${(Math.max(0, d.avgScore) / maxAvg) * 100}%`
                                                : "0%",
                                            background: `var(--player-${i % 4}-base)`,
                                            transitionDelay: `${i * 0.1}s`,
                                        }}
                                    />
                                </div>
                                <span className="bar-chart__value">
                                    {d.avgScore}
                                </span>
                            </div>
                        ))}
                    </div>
                ) : (
                    <p className="chart-nodata">{t("noData")}</p>
                )}
            </div>

            {/* Максимальный счёт - барчарт */}
            <div className="chart-section">
                <h3 className="chart-title">
                    <span className="material-symbols-outlined">
                        military_tech
                    </span>
                    {t("maxScoreChart")}
                </h3>
                {winData.length > 0 ? (
                    <div className="bar-chart">
                        {winData.map((d, i) => (
                            <div key={d.name} className="bar-chart__row">
                                <span className="bar-chart__label">
                                    {d.name}
                                </span>
                                <div className="bar-chart__track">
                                    <div
                                        className="bar-chart__fill"
                                        style={{
                                            width: chartReady
                                                ? `${(d.maxScore / maxMax) * 100}%`
                                                : "0%",
                                            background: `var(--player-${i % 4}-base)`,
                                            transitionDelay: `${i * 0.1}s`,
                                        }}
                                    />
                                </div>
                                <span className="bar-chart__value">
                                    {d.maxScore}
                                </span>
                            </div>
                        ))}
                    </div>
                ) : (
                    <p className="chart-nodata">{t("noData")}</p>
                )}
            </div>
        </div>
    )
}

export default StatsPage
