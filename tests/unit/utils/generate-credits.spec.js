import { describe, it, expect, vi, beforeEach } from 'vitest';
import generateCredits from '@/utils/generateCredits';
import i18n from '@/i18n';

vi.mock('@/i18n', () => ({
    default: {
        t: vi.fn((key, params) => {
            if (params) {
                return `${key} ${JSON.stringify(params)}`;
            }
            return key;
        })
    }
}));

describe('generateCredits', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    // Проверяет что функция возвращает пустой массив если нет игроков
    it('should return empty array if no players provided', () => {
        const result = generateCredits([], []);
        expect(result).toEqual([]);
    });

    // Проверяет генерацию карточки победителя
    it('should generate winner card based on score', () => {
        const players = [
            { name: 'Player 1', score: 100 },
            { name: 'Player 2', score: 500 },
            { name: 'Player 3', score: 300 }
        ];
        const history = [
            { playerIdx: 1, delta: 500, reason: 'correct' }
        ];

        const result = generateCredits(players, history);
        
        const winnerCard = result.find(c => c.title === 'creditWinner');
        expect(winnerCard).toBeDefined();
        expect(winnerCard.name).toBe('Player 2');
        expect(winnerCard.playerIdx).toBe(1);
    });

    // Проверяет генерацию карточки проигравшего
    it('should generate loser card for player with lowest score', () => {
        const players = [
            { name: 'Player 1', score: 100 },
            { name: 'Player 2', score: 500 },
            { name: 'Player 3', score: -100 }
        ];
        const history = [];

        const result = generateCredits(players, history);
        
        const loserCard = result.find(c => c.title === 'creditLoser');
        expect(loserCard).toBeDefined();
        expect(loserCard.name).toBe('Player 3');
        expect(loserCard.playerIdx).toBe(2);
    });

    // Проверяет генерацию карточки за наибольшее количество ошибок
    it('should generate most mistakes card', () => {
        const players = [
            { name: 'Player 1', score: 100 },
            { name: 'Player 2', score: 500 }
        ];
        const history = [
            { playerIdx: 0, delta: -100, reason: 'wrong' },
            { playerIdx: 0, delta: -200, reason: 'wrong' },
            { playerIdx: 1, delta: -100, reason: 'wrong' }
        ];

        const result = generateCredits(players, history);
        
        const mistakesCard = result.find(c => c.title === 'creditMistakes');
        expect(mistakesCard).toBeDefined();
        expect(mistakesCard.name).toBe('Player 1');
    });

    // Проверяет генерацию карточки за рискованные ставки
    it('should generate risky bets card for auction or cat in bag', () => {
        const players = [
            { name: 'Player 1', score: 100 },
            { name: 'Player 2', score: 500 }
        ];
        const history = [
            { playerIdx: 0, delta: 1000, reason: 'аукцион' },
            { playerIdx: 1, delta: 500, reason: 'обычный' }
        ];

        const result = generateCredits(players, history);
        
        const riskyCard = result.find(c => c.title === 'creditRisky');
        expect(riskyCard).toBeDefined();
        expect(riskyCard.name).toBe('Player 1');
    });

    // Проверяет генерацию карточки за лучшую серию ответов
    it('should generate best streak card', () => {
        const players = [
            { name: 'Player 1', score: 100 },
            { name: 'Player 2', score: 500 }
        ];
        const history = [
            { playerIdx: 1, delta: 100, reason: 'correct' },
            { playerIdx: 1, delta: 200, reason: 'correct' },
            { playerIdx: 1, delta: 300, reason: 'correct' }
        ];

        const result = generateCredits(players, history);
        
        const streakCard = result.find(c => c.title === 'creditStreak');
        expect(streakCard).toBeDefined();
        expect(streakCard.name).toBe('Player 2');
    });

    // Проверяет генерацию карточки за камбэк
    it('should generate comeback card if player was in negative and finished positive', () => {
        const players = [
            { name: 'Player 1', score: 100 }
        ];
        const history = [
            { playerIdx: 0, delta: -200, reason: 'wrong' },
            { playerIdx: 0, delta: 300, reason: 'correct' }
        ];

        const result = generateCredits(players, history);
        
        const comebackCard = result.find(c => c.title === 'creditComeback');
        expect(comebackCard).toBeDefined();
        expect(comebackCard.name).toBe('Player 1');
    });

    // Проверяет генерацию карточки за мирную игру
    it('should generate peaceful card for player with least answers', () => {
        const players = [
            { name: 'Player 1', score: 1000 },
            { name: 'Player 2', score: 100 }
        ];
        const history = [
            { playerIdx: 0, delta: 100, reason: 'correct' },
            { playerIdx: 0, delta: 100, reason: 'correct' },
            { playerIdx: 1, delta: 100, reason: 'correct' }
        ];

        const result = generateCredits(players, history);
        
        const peacefulCard = result.find(c => c.title === 'creditPeaceful');
        expect(peacefulCard).toBeDefined();
        expect(peacefulCard.name).toBe('Player 2');
    });
});
