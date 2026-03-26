import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import GameLayout from '@/components/common/GameLayout/GameLayout'

vi.mock('@/context/GameStateContext', () => ({
    useGameState: vi.fn(),
}))

vi.mock('@/context/SettingsContext', () => ({
    useSettings: vi.fn(),
}))

vi.mock('@/components/game/Sidebar', () => ({
    default: ({ players }) => <div data-testid="sidebar">players:{players.length}</div>,
}))

vi.mock('@/components/game/HostSidebar', () => ({
    default: () => <div data-testid="host-sidebar">host</div>,
}))

import { useGameState } from '@/context/GameStateContext'
import { useSettings } from '@/context/SettingsContext'

describe('GameLayout', () => {
    beforeEach(() => {
        vi.clearAllMocks()
        sessionStorage.clear()
        localStorage.clear()
    })

    // Проверяет рендер контента без сайдбара когда игры нет
    it('renders children without sidebar when game is not active', () => {
        useGameState.mockReturnValue({ state: null, hasGame: false })
        useSettings.mockReturnValue({ hostTextEnabled: true })

        render(
            <MemoryRouter initialEntries={['/']}>
                <GameLayout>
                    <div>content</div>
                </GameLayout>
            </MemoryRouter>,
        )

        expect(screen.getByText('content')).toBeInTheDocument()
        expect(screen.queryByTestId('sidebar')).not.toBeInTheDocument()
    })

    // Проверяет рендер сайдбаров на игровом экране при активной игре
    it('renders sidebar and host sidebar on game screen', () => {
        useGameState.mockReturnValue({
            hasGame: true,
            state: {
                players: [{ name: 'A', score: 0 }, { name: 'B', score: 0 }],
                currentPlayerIndex: 0,
                scoreHistory: [],
            },
        })
        useSettings.mockReturnValue({ hostTextEnabled: true })

        render(
            <MemoryRouter initialEntries={['/game']}>
                <GameLayout>
                    <div>content</div>
                </GameLayout>
            </MemoryRouter>,
        )

        expect(screen.getByTestId('sidebar')).toBeInTheDocument()
        expect(screen.getByTestId('host-sidebar')).toBeInTheDocument()
    })

    // Проверяет скрытие HostSidebar при отключенном текстовом ведущем
    it('hides host sidebar when host text is disabled', () => {
        useGameState.mockReturnValue({
            hasGame: true,
            state: { players: [], currentPlayerIndex: 0, scoreHistory: [] },
        })
        useSettings.mockReturnValue({ hostTextEnabled: false })

        render(
            <MemoryRouter initialEntries={['/final-round']}>
                <GameLayout>
                    <div>content</div>
                </GameLayout>
            </MemoryRouter>,
        )

        expect(screen.getByTestId('sidebar')).toBeInTheDocument()
        expect(screen.queryByTestId('host-sidebar')).not.toBeInTheDocument()
    })

    // Проверяет сохранение последнего основного маршрута в sessionStorage
    it('stores last main route in sessionStorage', () => {
        useGameState.mockReturnValue({ state: null, hasGame: false })
        useSettings.mockReturnValue({ hostTextEnabled: true })

        render(
            <MemoryRouter initialEntries={['/round-results']}>
                <GameLayout>
                    <div>content</div>
                </GameLayout>
            </MemoryRouter>,
        )

        expect(sessionStorage.getItem('tvoya-igra-last-main-route')).toBe('/round-results')
    })
})
