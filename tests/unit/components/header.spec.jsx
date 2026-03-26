import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import Header from '@/components/common/Header/Header';
import { useDevMode } from '@/context/DevModeContext';

vi.mock('react-i18next', () => ({
    useTranslation: () => ({
        t: (key) => key
    })
}));

vi.mock('@/context/DevModeContext', () => ({
    useDevMode: vi.fn()
}));

vi.mock('@/components/common/SettingsModal', () => ({
    default: ({ isOpen, onClose }) => isOpen ? <div data-testid="settings-modal"><button onClick={onClose}>Close</button></div> : null
}));

vi.mock('@/components/common/ShopModal', () => ({
    default: ({ isOpen, onClose }) => isOpen ? <div data-testid="shop-modal"><button onClick={onClose}>Close</button></div> : null
}));

const mockNavigate = vi.fn();
vi.mock('react-router-dom', async () => {
    const actual = await vi.importActual('react-router-dom');
    return {
        ...actual,
        useNavigate: () => mockNavigate,
        useLocation: () => ({ pathname: '/' })
    };
});

describe('Header', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        useDevMode.mockReturnValue({ devMode: false, toggleDevMode: vi.fn() });
    });

    // Проверяет рендер заголовка и логотипа
    it('should render logo and title', () => {
        render(
            <MemoryRouter>
                <Header />
            </MemoryRouter>
        );
        
        expect(screen.getByText('appTitle')).toBeInTheDocument();
        expect(screen.getByAltText('logoAlt')).toBeInTheDocument();
    });

    // Проверяет переключение dev-mode
    it('should toggle dev mode', () => {
        const toggleDevMode = vi.fn();
        useDevMode.mockReturnValue({ devMode: false, toggleDevMode });
        
        render(
            <MemoryRouter>
                <Header />
            </MemoryRouter>
        );
        
        const checkbox = screen.getByRole('checkbox');
        fireEvent.click(checkbox);
        
        expect(toggleDevMode).toHaveBeenCalled();
    });

    // Проверяет навигацию по кнопкам
    it('should navigate to different routes', () => {
        render(
            <MemoryRouter>
                <Header />
            </MemoryRouter>
        );
        
        fireEvent.click(screen.getByLabelText('profiles'));
        expect(mockNavigate).toHaveBeenCalledWith('/profiles', { replace: false });
        
        fireEvent.click(screen.getByLabelText('stats'));
        expect(mockNavigate).toHaveBeenCalledWith('/stats', { replace: false });
        
        fireEvent.click(screen.getByLabelText('editor'));
        expect(mockNavigate).toHaveBeenCalledWith('/editor', { replace: false });
    });

    // Проверяет открытие и закрытие модального окна настроек
    it('should open and close settings modal', () => {
        render(
            <MemoryRouter>
                <Header />
            </MemoryRouter>
        );
        
        expect(screen.queryByTestId('settings-modal')).not.toBeInTheDocument();
        
        fireEvent.click(screen.getByLabelText('settings'));
        expect(screen.getByTestId('settings-modal')).toBeInTheDocument();
        
        fireEvent.click(screen.getByText('Close'));
        expect(screen.queryByTestId('settings-modal')).not.toBeInTheDocument();
    });

    // Проверяет открытие и закрытие модального окна магазина
    it('should open and close shop modal', () => {
        render(
            <MemoryRouter>
                <Header />
            </MemoryRouter>
        );
        
        expect(screen.queryByTestId('shop-modal')).not.toBeInTheDocument();
        
        fireEvent.click(screen.getByLabelText('shop'));
        expect(screen.getByTestId('shop-modal')).toBeInTheDocument();
        
        fireEvent.click(screen.getByText('Close'));
        expect(screen.queryByTestId('shop-modal')).not.toBeInTheDocument();
    });
});
