import { describe, it, expect, vi, beforeEach } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import GameCredits from '@/components/game/GameCredits/GameCredits'

vi.mock('react-i18next', () => ({
    useTranslation: () => ({ t: (k) => k }),
}))

vi.mock('@/context/SettingsContext', () => ({
    useSettings: () => ({ playerCardBgs: {} }),
}))

vi.mock('@/components/common/PlayerAvatar', () => ({
    default: ({ playerIdx }) => <div data-testid={`avatar-${playerIdx}`} />,
}))

vi.mock('@/utils/generateCredits', () => ({
    default: vi.fn(() => [
        {
            playerIdx: 0,
            name: 'Игрок 1',
            icon: 'emoji_events',
            title: 'Победитель',
            subtitle: 'Отличная игра',
            stat: '1000 очков',
        },
    ]),
}))

describe('GameCredits', () => {
    beforeEach(() => {
        vi.clearAllMocks()
        global.requestAnimationFrame = (cb) => cb()
    })

    // Проверяет базовый рендер титров и карточки игрока
    it('renders credits title and generated player card', () => {
        render(
            <GameCredits
                players={[{ name: 'Игрок 1', score: 1000 }]}
                scoreHistory={[]}
                onClose={() => {}}
            />,
        )

        expect(screen.getByText('creditsTitle')).toBeInTheDocument()
        expect(screen.getByText('creditsSubtitle')).toBeInTheDocument()
        expect(screen.getByText('Игрок 1')).toBeInTheDocument()
        expect(screen.getByText('Победитель')).toBeInTheDocument()
    })

    // Проверяет закрытие титров по клику на фон
    it('calls onClose when overlay is clicked', () => {
        const onClose = vi.fn()
        const { container } = render(
            <GameCredits players={[]} scoreHistory={[]} onClose={onClose} />,
        )

        const overlay = container.querySelector('.credits-overlay')
        fireEvent.click(overlay)
        expect(onClose).toHaveBeenCalledTimes(1)
    })

    // Проверяет закрытие титров по клавише Escape
    it('calls onClose on Escape keydown', () => {
        const onClose = vi.fn()
        render(<GameCredits players={[]} scoreHistory={[]} onClose={onClose} />)

        fireEvent.keyDown(window, { key: 'Escape' })
        expect(onClose).toHaveBeenCalledTimes(1)
    })

    // Проверяет что кнопка закрытия завершает показ титров
    it('calls onClose when close button is pressed', () => {
        const onClose = vi.fn()
        render(<GameCredits players={[]} scoreHistory={[]} onClose={onClose} />)

        fireEvent.click(screen.getByRole('button', { name: 'close' }))
        expect(onClose).toHaveBeenCalledTimes(1)
    })
})
