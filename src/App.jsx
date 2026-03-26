import { BrowserRouter, Routes, Route } from "react-router-dom"
import {
    Header,
    GameLayout,
    GameSetup,
    GameBoard,
    RoundResults,
    IntermediateResults,
    FinalRound,
    Onboarding,
} from "@/components"
import { DevModeProvider } from "@/context/DevModeContext"
import { GameStateProvider } from "@/context/GameStateContext"
import { SettingsProvider } from "@/context/SettingsContext"
import { HostProvider } from "@/context/HostContext"
import { OnboardingProvider } from "@/context/OnboardingContext"
import { ProfileProvider } from "@/context/ProfileContext"
import { StatsProvider } from "@/context/StatsContext"
import { QuestionsProvider } from "@/context/QuestionsContext"
import { ComposeProviders } from "@/utils/composeProviders"
import ProfilesPage from "@/components/game/ProfilesPage"
import StatsPage from "@/components/game/StatsPage"
import EditorPage from "@/components/game/EditorPage"
import "@/App.css"

const providers = [
    SettingsProvider,
    DevModeProvider,
    GameStateProvider,
    HostProvider,
    OnboardingProvider,
    ProfileProvider,
    StatsProvider,
    QuestionsProvider,
    BrowserRouter,
]

function App() {
    return (
        <ComposeProviders providers={providers}>
            <Header />
            <main className="app">
                <GameLayout>
                    <Routes>
                        <Route path="/" element={<GameSetup />} />
                        <Route path="/game" element={<GameBoard />} />
                        <Route
                            path="/intermediate-results"
                            element={<IntermediateResults />}
                        />
                        <Route path="/final-round" element={<FinalRound />} />
                        <Route
                            path="/round-results"
                            element={<RoundResults />}
                        />
                        <Route path="/profiles" element={<ProfilesPage />} />
                        <Route path="/stats" element={<StatsPage />} />
                        <Route path="/editor" element={<EditorPage />} />
                    </Routes>
                </GameLayout>
            </main>
            <Onboarding />
        </ComposeProviders>
    )
}

export default App
