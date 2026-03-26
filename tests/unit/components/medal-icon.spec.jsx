import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import MedalIcon from '@/components/common/MedalIcon/MedalIcon';

describe('MedalIcon', () => {
    // Проверяет рендер иконки медали с дефолтным местом
    it('should render medal icon with default place 1', () => {
        render(<MedalIcon />);
        
        const icon = screen.getByText('workspace_premium');
        expect(icon).toBeInTheDocument();
        expect(icon).toHaveClass('material-symbols-outlined');
        expect(icon).toHaveClass('medal-icon');
        expect(icon).toHaveClass('sidebar-medal');
        expect(icon).toHaveClass('medal-icon--1');
        expect(icon).toHaveClass('sidebar-medal--1');
    });

    // Проверяет рендер иконки медали с указанным местом
    it('should render medal icon with specific place', () => {
        render(<MedalIcon place={2} />);
        
        const icon = screen.getByText('workspace_premium');
        expect(icon).toHaveClass('medal-icon--2');
        expect(icon).toHaveClass('sidebar-medal--2');
    });

    // Проверяет добавление кастомного класса
    it('should append custom className', () => {
        render(<MedalIcon className="custom-class" />);
        
        const icon = screen.getByText('workspace_premium');
        expect(icon).toHaveClass('custom-class');
    });
});
