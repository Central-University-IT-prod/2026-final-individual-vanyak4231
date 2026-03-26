# Описание тестов

Этот документ описывает покрытие тестами ключевых сценариев проекта и связывает фичи с конкретными spec-файлами.

## Запуск тестов

Полный прогон unit и e2e тестов:

```bash
npm run test
npm run test:unit
npm run test:e2e
```

- `npm run test` — запускает всё сразу (unit + e2e).
- `npm run test:unit` — запускает только unit-тесты Vitest.
- `npm run test:e2e` — запускает только e2e-тесты Playwright.

## Структура тестов

```text
tests/
├── e2e/
│   ├── core/
│   │   ├── setup-board.spec.js
│   │   ├── question-flow.spec.js
│   │   ├── special-types.spec.js
│   │   ├── rounds-devmode.spec.js
│   │   ├── final-round.spec.js
│   │   └── timers.spec.js
│   ├── extras/
│   │   ├── profiles-shop-stats.spec.js
│   │   ├── editor-import-export.spec.js
│   │   └── settings-language-onboarding.spec.js
│   ├── helpers/
│   │   └── gameHelpers.js
│   └── globalSetup.js
└── unit/
    ├── components/
    ├── constants/
    ├── context/
    ├── data/
    ├── hooks/
    └── utils/
```

## Основные фичи

- `tests/e2e/core/setup-board.spec.js` — подготовка игры, валидация имён, формирование табло 6x5, восстановление после `reload`.
- `tests/e2e/core/question-flow.spec.js` — базовый цикл вопроса, проверка правильного ответа, запрет повторного ответа в одном вопросе.
- `tests/e2e/core/special-types.spec.js` — сценарии «Кот в мешке» и «Аукцион».
- `tests/e2e/core/rounds-devmode.spec.js` — переходы между этапами, поведение dev-mode, подсветка специальных ячеек.
- `tests/e2e/core/final-round.spec.js` — финальный раунд, тайные ставки и пересчёт итогов.

## Экстрафичи

- `tests/e2e/extras/profiles-shop-stats.spec.js` — профили, магазин, начисление/трата монет, статистика.
- `tests/e2e/extras/editor-import-export.spec.js` — редактор, импорт/экспорт и валидация пользовательских вопросов.
- `tests/e2e/extras/settings-language-onboarding.spec.js` — онбординг, переключение темы и языка, сохранение настроек.

## Таймеры и сохранение состояния

- `tests/e2e/core/timers.spec.js` — таймер 30 секунд для обычных/спецвопросов и 60 секунд для финала.
- `tests/e2e/core/setup-board.spec.js` — восстановление состояния партии после перезагрузки страницы.
- `tests/unit/context/game-state-context.spec.jsx` — синхронизация игрового стейта и сохранение в `localStorage`.

## E2E (Playwright)

| Файл | Краткое описание |
| --- | --- |
| `tests/e2e/core/setup-board.spec.js` | Подготовка партии, валидация имён, базовая структура доски, восстановление состояния |
| `tests/e2e/core/question-flow.spec.js` | Переход в вопрос, ответы игроков, ограничения повторных ответов |
| `tests/e2e/core/special-types.spec.js` | Специальные экраны и правила спецвопросов |
| `tests/e2e/core/rounds-devmode.spec.js` | Переключение раундов и dev-режим |
| `tests/e2e/core/final-round.spec.js` | Ставки финала и финальный подсчёт |
| `tests/e2e/core/timers.spec.js` | Таймеры на 30/60 секунд по типам вопросов |
| `tests/e2e/extras/profiles-shop-stats.spec.js` | Сценарии профилей, магазина, статистики |
| `tests/e2e/extras/editor-import-export.spec.js` | Импорт/экспорт, проверки формата и ошибок данных |
| `tests/e2e/extras/settings-language-onboarding.spec.js` | Настройки интерфейса, язык, онбординг |

## Unit (Vitest)

### Контексты

- `tests/unit/context/game-state-context.spec.jsx` — состояние игры, переходы и сохранение в `localStorage`, связанные таймерные ветки.
- `tests/unit/context/profile-context.spec.jsx` — CRUD профилей, монеты, покупки, лимиты, синхронизация.
- `tests/unit/context/questions-context.spec.jsx` — валидация структуры вопросов, импорт/экспорт, управление пакетами.
- `tests/unit/context/stats-context.spec.jsx` — история игр, расчёт рекордов и статистики профиля.
- `tests/unit/context/settings-context.spec.jsx` — сохранение и применение настроек.
- `tests/unit/context/settings-load.spec.jsx` — загрузка и корректная инициализация настроек.
- `tests/unit/context/onboarding-context.spec.jsx` — состояние и шаги онбординга.
- `tests/unit/context/dev-mode-context.spec.jsx` — включение/отключение dev-mode.
- `tests/unit/context/host-context.spec.jsx` — поведение контекста ведущего в React-сценариях.
- `tests/unit/context/host-context.spec.js` — дополнительные unit-проверки логики ведущего.

### Компоненты

- `tests/unit/components/game-layout.spec.jsx` — поведение layout и вспомогательных переходов.
- `tests/unit/components/header.spec.jsx` — элементы шапки, навигация и действия пользователя.
- `tests/unit/components/host-sidebar.spec.jsx` — интерфейс и действия панели ведущего.
- `tests/unit/components/question-screen-timer.spec.jsx` — таймерные ветки вопросного экрана.
- `tests/unit/components/medal-icon.spec.jsx` — рендер иконок призовых мест.
- `tests/unit/components/game-credits.spec.jsx` — генерация и отображение финальных титров.

### Константы, данные, хуки, утилиты

- `tests/unit/constants/icons.spec.js` — целостность и доступность набора иконок.
- `tests/unit/constants/shop-items.spec.js` — описание ассортимента и правил магазина.
- `tests/unit/data/questions-module.spec.js` — загрузка и fallback-ветки модуля вопросов.
- `tests/unit/data/host-phrases.spec.js` — корректность данных фраз ведущего.
- `tests/unit/hooks/use-sound.spec.jsx` — воспроизведение звуков и зависимость от настроек.
- `tests/unit/hooks/use-speech-recognition.spec.jsx` — сценарии распознавания речи.
- `tests/unit/utils/compose-providers.spec.jsx` — порядок и композиция провайдеров.
- `tests/unit/utils/generate-credits.spec.js` — формирование титров.
- `tests/unit/utils/question-images.spec.js` — сопоставление вопросов и изображений.
- `tests/unit/utils/sounds.spec.js` — таблица и конфигурация звуковых ресурсов.
