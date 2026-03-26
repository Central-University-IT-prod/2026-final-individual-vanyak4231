import { describe, it, expect } from 'vitest';
import { AVAILABLE_ICONS } from '@/constants/icons';

describe('icons', () => {
    // Проверяет что список иконок не пустой
    it('should export an array of available icons', () => {
        expect(Array.isArray(AVAILABLE_ICONS)).toBe(true);
        expect(AVAILABLE_ICONS.length).toBeGreaterThan(0);
    });

    // Проверяет что все иконки являются строками
    it('should contain only string values', () => {
        AVAILABLE_ICONS.forEach(icon => {
            expect(typeof icon).toBe('string');
        });
    });
});
