import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { HostProvider, useHost, findBestRussianVoice, findBestEnglishVoice, loadHostMessages } from '@/context/HostContext';
import { useSettings } from '@/context/SettingsContext';
import * as hostPhrases from '@/data/hostPhrases';

vi.mock('@/context/SettingsContext', () => ({
    useSettings: vi.fn()
}));

vi.mock('@/data/hostPhrases', () => ({
    getHostPhrase: vi.fn()
}));

vi.mock('@/i18n', () => ({
    default: { language: 'ru', t: (key) => key }
}));

describe('HostContext', () => {
    beforeEach(() => {
        localStorage.clear();
        vi.clearAllMocks();
        vi.useFakeTimers();
        
        // Mock window.speechSynthesis
        global.window.speechSynthesis = {
            getVoices: vi.fn().mockReturnValue([]),
            speak: vi.fn(),
            cancel: vi.fn(),
            addEventListener: vi.fn(),
            removeEventListener: vi.fn()
        };
        
        global.SpeechSynthesisUtterance = class {
            constructor(text) {
                this.text = text;
                this.lang = '';
                this.rate = 1;
                this.pitch = 1;
                this.volume = 1;
                this.onend = null;
                this.onerror = null;
            }
        };
    });

    afterEach(() => {
        vi.useRealTimers();
        delete global.window.speechSynthesis;
        delete global.SpeechSynthesisUtterance;
    });

    describe('findBestRussianVoice', () => {
        it('should return null if no russian voices', () => {
            const voices = [{ lang: 'en-US', name: 'English' }];
            expect(findBestRussianVoice(voices)).toBeNull();
        });

        it('should prioritize Google female russian voice', () => {
            const voices = [
                { lang: 'ru-RU', name: 'Microsoft Pavel' },
                { lang: 'ru-RU', name: 'Google female ru' },
                { lang: 'ru-RU', name: 'Yandex Alice' }
            ];
            expect(findBestRussianVoice(voices).name).toBe('Google female ru');
        });

        // Проверяет приоритет Google male голоса.
        it('приоритизирует Google male голос', () => {
            const voices = [
                { lang: 'ru-RU', name: 'Irina' },
                { lang: 'ru-RU', name: 'Google male ru' }
            ];
            expect(findBestRussianVoice(voices).name).toBe('Google male ru');
        });

        // Проверяет приоритет общего Google голоса на русском языке.
        it('приоритизирует Google голос на русском без пола', () => {
            const voices = [
                { lang: 'ru-RU', name: 'Irina' },
                { lang: 'ru-RU', name: 'Google Cloud RU Voice' }
            ];
            expect(findBestRussianVoice(voices).name).toBe('Google Cloud RU Voice');
        });

        it('should fallback to first russian voice if no priorities match', () => {
            const voices = [
                { lang: 'ru-RU', name: 'Irina ru-ru' }
            ];
            expect(findBestRussianVoice(voices).name).toBe('Irina ru-ru');
        });

        // Проверяет возврат первого голоса если предикаты не нашли совпадение.
        it('возвращает первый русский голос как fallback', () => {
            const voices = [
                { lang: 'ru-RU', name: 'ru-ru default' },
                { lang: 'ru-RU', name: 'ru-ru second' }
            ];
            expect(findBestRussianVoice(voices).name).toBe('ru-ru default');
        });

        // Проверяет последнюю строку fallback при принудительном отсутствии match.
        it('доходит до последнего fallback return', () => {
            const findSpy = vi
                .spyOn(Array.prototype, 'find')
                .mockReturnValue(undefined);

            const voices = [
                { lang: 'ru-RU', name: 'Голос 1' },
                { lang: 'ru-RU', name: 'Голос 2' }
            ];

            const result = findBestRussianVoice(voices);
            expect(result.name).toBe('Голос 1');

            findSpy.mockRestore();
        });
    });

    describe('findBestEnglishVoice', () => {
        it('should return null if no english voices', () => {
            const voices = [{ lang: 'ru-RU', name: 'Russian Voice' }];
            expect(findBestEnglishVoice(voices)).toBeNull();
        });

        it('should prioritize Google en-US voice', () => {
            const voices = [
                { lang: 'en-GB', name: 'Microsoft David', localService: true },
                { lang: 'en-US', name: 'Google US English', localService: false },
                { lang: 'en-US', name: 'Alex', localService: true }
            ];
            expect(findBestEnglishVoice(voices).name).toBe('Google US English');
        });

        it('should fallback to any english voice', () => {
            const voices = [
                { lang: 'en-GB', name: 'Daniel', localService: true }
            ];
            expect(findBestEnglishVoice(voices).name).toBe('Daniel');
        });
    });

    describe('loadHostMessages', () => {
        it('should return empty array if localStorage is empty', () => {
            expect(loadHostMessages()).toEqual([]);
        });

        it('should load messages from localStorage and ensure ids', () => {
            const messages = [{ text: 'Hello' }, { id: 5, text: 'World' }];
            localStorage.setItem('tvoya-igra-host-messages', JSON.stringify(messages));
            
            const loaded = loadHostMessages();
            expect(loaded.length).toBe(2);
            expect(loaded[0].id).toBe(-1);
            expect(loaded[1].id).toBe(5);
        });

        it('should return empty array on parse error', () => {
            localStorage.setItem('tvoya-igra-host-messages', 'invalid json');
            expect(loadHostMessages()).toEqual([]);
        });
    });

    describe('HostProvider', () => {
        it('should provide default values', () => {
            useSettings.mockReturnValue({ hostVoiceEnabled: true, hostTextEnabled: true });
            const { result } = renderHook(() => useHost(), { wrapper: HostProvider });
            
            expect(result.current.messages).toEqual([]);
            expect(result.current.isSpeaking).toBe(false);
            expect(typeof result.current.addMessage).toBe('function');
            expect(typeof result.current.react).toBe('function');
            expect(typeof result.current.readQuestion).toBe('function');
            expect(typeof result.current.clearMessages).toBe('function');
        });

        it('should add message and speak if enabled', () => {
            useSettings.mockReturnValue({ hostVoiceEnabled: true, hostTextEnabled: true });
            const { result } = renderHook(() => useHost(), { wrapper: HostProvider });
            
            act(() => {
                result.current.addMessage('Test message');
            });
            
            expect(result.current.messages.length).toBe(1);
            expect(result.current.messages[0].text).toBe('Test message');
            expect(global.window.speechSynthesis.speak).toHaveBeenCalled();
        });

        it('should not add message if text is empty', () => {
            useSettings.mockReturnValue({ hostVoiceEnabled: true, hostTextEnabled: true });
            const { result } = renderHook(() => useHost(), { wrapper: HostProvider });
            
            act(() => {
                result.current.addMessage('');
            });
            
            expect(result.current.messages.length).toBe(0);
            expect(global.window.speechSynthesis.speak).not.toHaveBeenCalled();
        });

        it('should not add text message if hostTextEnabled is false', () => {
            useSettings.mockReturnValue({ hostVoiceEnabled: true, hostTextEnabled: false });
            const { result } = renderHook(() => useHost(), { wrapper: HostProvider });
            
            act(() => {
                result.current.addMessage('Test message');
            });
            
            expect(result.current.messages.length).toBe(0);
            expect(global.window.speechSynthesis.speak).toHaveBeenCalled();
        });

        it('should not speak if hostVoiceEnabled is false', () => {
            useSettings.mockReturnValue({ hostVoiceEnabled: false, hostTextEnabled: true });
            const { result } = renderHook(() => useHost(), { wrapper: HostProvider });
            
            act(() => {
                result.current.addMessage('Test message');
            });
            
            expect(result.current.messages.length).toBe(1);
            expect(global.window.speechSynthesis.speak).not.toHaveBeenCalled();
        });

        it('should react to events', () => {
            useSettings.mockReturnValue({ hostVoiceEnabled: true, hostTextEnabled: true });
            hostPhrases.getHostPhrase.mockReturnValue('Reaction phrase');
            
            const { result } = renderHook(() => useHost(), { wrapper: HostProvider });
            
            act(() => {
                result.current.react('gameStart');
            });
            
            expect(hostPhrases.getHostPhrase).toHaveBeenCalledWith('gameStart', {});
            expect(result.current.messages[0].text).toBe('Reaction phrase');
        });

        it('should read question', () => {
            useSettings.mockReturnValue({ hostVoiceEnabled: true, hostTextEnabled: true });
            const { result } = renderHook(() => useHost(), { wrapper: HostProvider });
            
            act(() => {
                result.current.readQuestion('What is 2+2?');
            });
            
            expect(global.window.speechSynthesis.speak).toHaveBeenCalled();
            // Should not add to messages
            expect(result.current.messages.length).toBe(0);
        });

        // Проверяет что readQuestion завершает работу без озвучки при отключенном голосе.
        it('не озвучивает вопрос если голос отключен', () => {
            useSettings.mockReturnValue({ hostVoiceEnabled: false, hostTextEnabled: true });
            const { result } = renderHook(() => useHost(), { wrapper: HostProvider });

            act(() => {
                result.current.readQuestion('Тестовый вопрос');
            });

            expect(global.window.speechSynthesis.speak).not.toHaveBeenCalled();
        });

        // Проверяет что provider работает без speechSynthesis в window.
        it('корректно работает если speechSynthesis недоступен', () => {
            const original = global.window.speechSynthesis;
            delete global.window.speechSynthesis;

            useSettings.mockReturnValue({ hostVoiceEnabled: true, hostTextEnabled: true });
            const { result } = renderHook(() => useHost(), { wrapper: HostProvider });

            act(() => {
                result.current.addMessage('Текст для очереди');
                result.current.readQuestion('Вопрос');
            });

            expect(result.current.messages.length).toBe(1);

            global.window.speechSynthesis = original;
        });

        it('should clear messages', () => {
            useSettings.mockReturnValue({ hostVoiceEnabled: true, hostTextEnabled: true });
            const { result } = renderHook(() => useHost(), { wrapper: HostProvider });
            
            act(() => {
                result.current.addMessage('Test message');
            });
            
            expect(result.current.messages.length).toBe(1);
            
            act(() => {
                result.current.clearMessages();
            });
            
            expect(result.current.messages.length).toBe(0);
        });

        // Проверяет инициализацию счетчика id из сохраненных сообщений.
        it('инициализирует счетчик id из localStorage', () => {
            localStorage.setItem('tvoya-igra-host-messages', JSON.stringify([
                { id: 10, text: 'Старое сообщение', timestamp: 1 }
            ]));

            useSettings.mockReturnValue({ hostVoiceEnabled: false, hostTextEnabled: true });
            const { result } = renderHook(() => useHost(), { wrapper: HostProvider });

            act(() => {
                result.current.addMessage('Новое сообщение', false);
            });

            expect(result.current.messages[result.current.messages.length - 1].id).toBe(11);
        });

        // Проверяет установку выбранного голоса в utterance.
        it('назначает voice в utterance если голос найден', () => {
            const bestVoice = { lang: 'ru-RU', name: 'Google female ru' };
            global.window.speechSynthesis.getVoices.mockReturnValue([bestVoice]);

            useSettings.mockReturnValue({ hostVoiceEnabled: true, hostTextEnabled: false });
            const { result } = renderHook(() => useHost(), { wrapper: HostProvider });

            let utterance;
            global.window.speechSynthesis.speak.mockImplementation((u) => {
                utterance = u;
            });

            act(() => {
                result.current.addMessage('Проверка голоса');
            });

            expect(utterance.voice).toEqual(bestVoice);
        });

        // Проверяет ветку stopSpeaking.
        it('останавливает озвучку через stopSpeaking', () => {
            useSettings.mockReturnValue({ hostVoiceEnabled: true, hostTextEnabled: true });
            const { result } = renderHook(() => useHost(), { wrapper: HostProvider });

            act(() => {
                result.current.addMessage('Тест');
            });
            expect(result.current.isSpeaking).toBe(true);

            act(() => {
                result.current.stopSpeaking();
            });

            expect(global.window.speechSynthesis.cancel).toHaveBeenCalled();
            expect(result.current.isSpeaking).toBe(false);
        });

        // Проверяет безопасную очистку при ошибке removeItem.
        it('очищает сообщения даже если localStorage.removeItem бросает ошибку', () => {
            vi.spyOn(Storage.prototype, 'removeItem').mockImplementation(() => {
                throw new Error('remove failed');
            });

            useSettings.mockReturnValue({ hostVoiceEnabled: false, hostTextEnabled: true });
            const { result } = renderHook(() => useHost(), { wrapper: HostProvider });

            act(() => {
                result.current.addMessage('Текст', false);
            });
            expect(result.current.messages.length).toBe(1);

            act(() => {
                result.current.clearMessages();
            });

            expect(result.current.messages.length).toBe(0);
        });
        
        it('should handle speech synthesis onend', () => {
            useSettings.mockReturnValue({ hostVoiceEnabled: true, hostTextEnabled: true });
            const { result } = renderHook(() => useHost(), { wrapper: HostProvider });
            
            let utterance;
            global.window.speechSynthesis.speak.mockImplementation((u) => {
                utterance = u;
            });
            
            act(() => {
                result.current.addMessage('Test message');
            });
            
            expect(result.current.isSpeaking).toBe(true);
            
            act(() => {
                utterance.onend();
                vi.advanceTimersByTime(150);
            });
            
            expect(result.current.isSpeaking).toBe(false);
        });
        
        it('should handle speech synthesis onerror', () => {
            useSettings.mockReturnValue({ hostVoiceEnabled: true, hostTextEnabled: true });
            const { result } = renderHook(() => useHost(), { wrapper: HostProvider });
            
            let utterance;
            global.window.speechSynthesis.speak.mockImplementation((u) => {
                utterance = u;
            });
            
            act(() => {
                result.current.addMessage('Test message');
            });
            
            expect(result.current.isSpeaking).toBe(true);
            
            act(() => {
                utterance.onerror();
                vi.advanceTimersByTime(150);
            });
            
            expect(result.current.isSpeaking).toBe(false);
        });
    });
});
