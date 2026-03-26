import { describe, it, expect, vi, beforeEach } from 'vitest';
import { getHostPhrase } from '@/data/hostPhrases';
import i18n from '@/i18n';

vi.mock('@/i18n', () => ({
    default: {
        t: vi.fn((key, params) => {
            if (key === 'hostGameStart0') return 'Welcome to the game!';
            if (key === 'hostCorrectAnswer1') return `Correct, ${params.name}!`;
            return key;
        })
    }
}));

describe('getHostPhrase', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        vi.spyOn(Math, 'random').mockReturnValue(0);
    });

    // Проверяет что функция возвращает пустую строку для неизвестного события
    it('should return empty string for unknown event', () => {
        const result = getHostPhrase('unknownEvent');
        expect(result).toBe('');
    });

    // Проверяет что функция возвращает фразу для известного события
    it('should return phrase for known event', () => {
        const result = getHostPhrase('gameStart');
        expect(result).toBe('Welcome to the game!');
        expect(i18n.t).toHaveBeenCalledWith('hostGameStart0', {});
    });

    // Проверяет что функция передает параметры для интерполяции
    it('should pass replacements to i18n', () => {
        vi.spyOn(Math, 'random').mockReturnValue(1 / 7); // index 1 for correctAnswer
        const result = getHostPhrase('correctAnswer', { name: 'Player 1' });
        expect(result).toBe('Correct, Player 1!');
        expect(i18n.t).toHaveBeenCalledWith('hostCorrectAnswer1', { name: 'Player 1' });
    });

    // Проверяет что функция возвращает пустую строку если перевод не найден
    it('should return empty string if translation is not found', () => {
        vi.spyOn(Math, 'random').mockReturnValue(0.99); // last index
        const result = getHostPhrase('gameStart');
        expect(result).toBe('');
    });
});
