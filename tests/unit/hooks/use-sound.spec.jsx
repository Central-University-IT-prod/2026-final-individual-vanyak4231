import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook } from '@testing-library/react';
import { useSound } from '@/hooks/useSound';
import { useSettings } from '@/context/SettingsContext';
import * as sounds from '@/utils/sounds';

vi.mock('@/context/SettingsContext', () => ({
    useSettings: vi.fn()
}));

vi.mock('@/utils/sounds', () => ({
    playBuzz: vi.fn(),
    playCorrect: vi.fn(),
    playWrong: vi.fn(),
    playClick: vi.fn(),
    playSpecial: vi.fn(),
    playRoundEnd: vi.fn()
}));

describe('useSound', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    // Проверяет что звуки не воспроизводятся если они отключены в настройках
    it('should not play sound if soundEnabled is false', () => {
        useSettings.mockReturnValue({ soundEnabled: false, soundVolume: 0.5 });
        const { result } = renderHook(() => useSound());

        result.current.buzz();
        expect(sounds.playBuzz).not.toHaveBeenCalled();
    });

    // Проверяет что звуки не воспроизводятся если громкость равна нулю
    it('should not play sound if soundVolume is 0', () => {
        useSettings.mockReturnValue({ soundEnabled: true, soundVolume: 0 });
        const { result } = renderHook(() => useSound());

        result.current.correct();
        expect(sounds.playCorrect).not.toHaveBeenCalled();
    });

    // Проверяет что звуки воспроизводятся с правильной громкостью
    it('should play sound with correct volume if enabled', () => {
        useSettings.mockReturnValue({ soundEnabled: true, soundVolume: 0.8 });
        const { result } = renderHook(() => useSound());

        result.current.wrong();
        expect(sounds.playWrong).toHaveBeenCalledWith(0.8);
    });

    // Проверяет что все методы звуков вызывают соответствующие функции
    it('should call correct sound functions for all methods', () => {
        useSettings.mockReturnValue({ soundEnabled: true, soundVolume: 1 });
        const { result } = renderHook(() => useSound());

        result.current.click();
        expect(sounds.playClick).toHaveBeenCalledWith(1);

        result.current.special();
        expect(sounds.playSpecial).toHaveBeenCalledWith(1);

        result.current.roundEnd();
        expect(sounds.playRoundEnd).toHaveBeenCalledWith(1);
    });

    // Проверяет что ошибки при воспроизведении звука перехватываются
    it('should catch errors when playing sound', () => {
        useSettings.mockReturnValue({ soundEnabled: true, soundVolume: 1 });
        sounds.playBuzz.mockImplementation(() => {
            throw new Error('Audio API error');
        });
        
        const { result } = renderHook(() => useSound());

        expect(() => result.current.buzz()).not.toThrow();
    });
});
