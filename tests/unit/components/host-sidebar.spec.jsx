import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import HostSidebar from '@/components/game/HostSidebar/HostSidebar'

vi.mock('react-i18next', () => ({
    useTranslation: () => ({
        t: (k) => k,
        i18n: { language: 'ru' },
    }),
}))

vi.mock('@/context/HostContext', () => ({
    useHost: vi.fn(),
}))

import { useHost } from '@/context/HostContext'

describe('HostSidebar', () => {
    beforeEach(() => {
        vi.clearAllMocks()
    })

    // Проверяет отображение пустого состояния чата ведущего
    it('shows empty state when no host messages', () => {
        useHost.mockReturnValue({ messages: [], isSpeaking: false })
        render(<HostSidebar />)
        expect(screen.getByText('host')).toBeInTheDocument()
        expect(screen.getByText('hostSilent')).toBeInTheDocument()
    })

    // Проверяет отображение индикатора речи ведущего
    it('shows speaking indicator when host is speaking', () => {
        useHost.mockReturnValue({ messages: [], isSpeaking: true })
        const { container } = render(<HostSidebar />)
        expect(container.querySelector('.host-sidebar__speaking')).toBeInTheDocument()
    })

    // Проверяет рендер списка сообщений ведущего
    it('renders host messages with text and time', () => {
        useHost.mockReturnValue({
            isSpeaking: false,
            messages: [
                { id: 1, text: 'Привет', timestamp: Date.UTC(2026, 0, 1, 12, 0, 0) },
                { id: 2, text: 'Следующий вопрос', timestamp: Date.UTC(2026, 0, 1, 12, 1, 0) },
            ],
        })

        render(<HostSidebar />)

        expect(screen.getByText('Привет')).toBeInTheDocument()
        expect(screen.getByText('Следующий вопрос')).toBeInTheDocument()
        expect(screen.queryByText('hostSilent')).not.toBeInTheDocument()
    })
})
