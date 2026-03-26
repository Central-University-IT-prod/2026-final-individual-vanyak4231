import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { DevModeProvider, useDevMode } from '@/context/DevModeContext';

describe('DevModeContext', () => {
    beforeEach(() => {
        localStorage.clear();
        vi.clearAllMocks();
    });

    // Проверяет что devMode по умолчанию false
    it('should initialize devMode to false by default', () => {
        const { result } = renderHook(() => useDevMode(), { wrapper: DevModeProvider });
        expect(result.current.devMode).toBe(false);
    });

    // Проверяет что devMode инициализируется из localStorage
    it('should initialize devMode from localStorage', () => {
        localStorage.setItem('tvoya-igra-dev-mode', 'true');
        const { result } = renderHook(() => useDevMode(), { wrapper: DevModeProvider });
        expect(result.current.devMode).toBe(true);
    });

    // Проверяет что toggleDevMode переключает значение devMode
    it('should toggle devMode when toggleDevMode is called', () => {
        const { result } = renderHook(() => useDevMode(), { wrapper: DevModeProvider });
        
        act(() => {
            result.current.toggleDevMode();
        });
        
        expect(result.current.devMode).toBe(true);
        expect(localStorage.getItem('tvoya-igra-dev-mode')).toBe('true');
        
        act(() => {
            result.current.toggleDevMode();
        });
        
        expect(result.current.devMode).toBe(false);
        expect(localStorage.getItem('tvoya-igra-dev-mode')).toBe('false');
    });

    // Проверяет что ошибки localStorage перехватываются при инициализации
    it('should handle localStorage errors during initialization', () => {
        vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
            throw new Error('localStorage error');
        });
        
        const { result } = renderHook(() => useDevMode(), { wrapper: DevModeProvider });
        expect(result.current.devMode).toBe(false);
    });

    // Проверяет что ошибки localStorage перехватываются при сохранении
    it('should handle localStorage errors during save', () => {
        vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
            throw new Error('localStorage error');
        });
        
        const { result } = renderHook(() => useDevMode(), { wrapper: DevModeProvider });
        
        act(() => {
            result.current.toggleDevMode();
        });
        
        expect(result.current.devMode).toBe(true);
    });
});
