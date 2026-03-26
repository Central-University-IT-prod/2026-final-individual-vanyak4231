# Архитектура приложения

## Введение

Приложение реализовано как SPA на React. Состояние хранится в React-контекстах и синхронизируется с `localStorage`. Бэкенд в проекте отсутствует: все игровые данные, настройки и пользовательские наборы вопросов обрабатываются на клиенте.

## Структура каталогов и назначение файлов

```text
src/
├── main.jsx                     # Инициализация React и монтирование App
├── App.jsx                      # Состав провайдеров, Header, GameLayout, Routes
├── App.css                      # Стили оболочки приложения
├── index.css                    # Глобальные стили и CSS-переменные
├── components/
│   ├── common/
│   │   ├── Header/
│   │   ├── GameLayout/
│   │   ├── SettingsModal/
│   │   ├── ShopModal/
│   │   ├── PlayerAvatar/
│   │   ├── Onboarding/
│   │   ├── VoiceMicButton/
│   │   └── MedalIcon/
│   └── game/
│       ├── GameSetup/
│       ├── GameBoard/
│       ├── QuestionScreen/
│       ├── CatInBagScreen/
│       ├── AuctionScreen/
│       ├── BalancingScreen/
│       ├── IntermediateResults/
│       ├── FinalRound/
│       ├── RoundResults/
│       ├── ProfilesPage/
│       ├── StatsPage/
│       ├── EditorPage/
│       ├── GameCredits/
│       ├── Sidebar/
│       └── HostSidebar/
├── context/
│   ├── SettingsContext.jsx
│   ├── DevModeContext.jsx
│   ├── GameStateContext.jsx
│   ├── HostContext.jsx
│   ├── OnboardingContext.jsx
│   ├── ProfileContext.jsx
│   ├── StatsContext.jsx
│   └── QuestionsContext.jsx
├── constants/
│   ├── game.js
│   ├── shopItems.js
│   ├── icons.js
│   └── customization.js
├── data/
│   ├── questions.json
│   ├── questions.js
│   └── hostPhrases.js
├── hooks/
│   ├── useSound.js
│   └── useSpeechRecognition.js
├── i18n/
│   ├── index.js
│   ├── ru.js
│   └── en.js
└── utils/
    ├── composeProviders.jsx
    ├── generateCredits.js
    ├── questionImages.js
    └── sounds.js
```

## App и порядок провайдеров

`src/App.jsx` — точка входа UI: подключает `Header`, `GameLayout`, маршруты (`Routes`) и оборачивает дерево в провайдеры через `ComposeProviders`.

Порядок провайдеров из `src/App.jsx`:

1. `SettingsProvider`
2. `DevModeProvider`
3. `GameStateProvider`
4. `HostProvider`
5. `OnboardingProvider`
6. `ProfileProvider`
7. `StatsProvider`
8. `QuestionsProvider`
9. `BrowserRouter`

Файл `src/utils/composeProviders.jsx` применяет `reduceRight`, поэтому провайдеры выше становятся внешними обёртками в указанном порядке.

## Компонентные модули

### common/

- `Header` — верхняя панель навигации и быстрых действий.
- `GameLayout` — обёртка игровых экранов и восстановление последнего основного маршрута.
- `SettingsModal` — настройки темы, звука, языка и параметров UI.
- `ShopModal` — покупка предметов за монеты профиля.
- `PlayerAvatar` — визуализация аватара с кастомизацией.
- `Onboarding` — шаги первого запуска и подсказки.
- `VoiceMicButton` — кнопка микрофона для голосовых сценариев.
- `MedalIcon` — отображение медалей/мест.

### game/

- `GameSetup` — подготовка партии: имена, профили, старт.
- `GameBoard` — табло раунда, выбор вопроса, переходы по сценарию.
- `QuestionScreen` — показ вопроса, таймер, проверка ответа.
- `CatInBagScreen` / `AuctionScreen` / `BalancingScreen` — спецрежимы вопросов.
- `IntermediateResults` — промежуточные итоги между этапами.
- `FinalRound` — финальная тема, ставки, ответы.
- `RoundResults` — итог партии, начисление монет, фиксация статистики.
- `ProfilesPage` — управление профилями игроков.
- `StatsPage` — история игр, рекорды, графики.
- `EditorPage` — редактор и импорт/экспорт пакетов вопросов.
- `GameCredits` — финальные титры.
- `Sidebar` / `HostSidebar` — игровые боковые панели и режим ведущего.

## Контексты состояния

| Контекст | Что хранит/предоставляет | Основные потребители |
| --- | --- | --- |
| `SettingsContext` | Тема, звук, визуальные настройки, языковые параметры | `SettingsModal`, `GameSetup`, `useSound` |
| `DevModeContext` | Флаг dev-mode и переключение | `Header`, `Sidebar`, `GameBoard` |
| `GameStateContext` | Игровой стейт партии, прогресс раундов, очки, таймерные данные | `GameLayout`, `GameBoard`, `QuestionScreen`, `RoundResults`, `FinalRound` |
| `HostContext` | Фразы и очередь сообщений ведущего, голосовые сценарии | `HostSidebar`, `QuestionScreen`, `GameBoard` |
| `OnboardingContext` | Шаги онбординга, флаг прохождения, сброс | `Onboarding`, `SettingsModal` |
| `ProfileContext` | CRUD профилей, монеты, покупки, предметы | `ProfilesPage`, `ShopModal`, `RoundResults` |
| `StatsContext` | История игр, агрегированная статистика и рекорды | `StatsPage`, `RoundResults`, `ProfilesPage` |
| `QuestionsContext` | Кастомные вопросы, пакеты, активный пакет, импорт/экспорт/валидация | `EditorPage`, `GameBoard` |

## Роутинг

Маршруты объявлены в `src/App.jsx`:

| Путь | Компонент | Назначение |
| --- | --- | --- |
| `/` | `GameSetup` | Подготовка игры |
| `/game` | `GameBoard` | Игровое табло |
| `/intermediate-results` | `IntermediateResults` | Промежуточные итоги |
| `/final-round` | `FinalRound` | Финальный раунд |
| `/round-results` | `RoundResults` | Итоги партии |
| `/profiles` | `ProfilesPage` | Управление профилями |
| `/stats` | `StatsPage` | Статистика |
| `/editor` | `EditorPage` | Редактор вопросов |

Логика переходов: подготовка (`/`) → табло (`/game`) → вопросы и раунды (включая спецэкраны) → финал (`/final-round`) → итоги (`/round-results`). Экран промежуточных результатов используется между этапами через `/intermediate-results`.

## Поток данных

1. На экране подготовки игроки вводят имена, выбирают профили и запускают партию.
2. Основной игровой стейт формируется и обновляется в `GameStateContext`.
3. Экран табло и экраны вопросов читают и обновляют стейт через API контекста.
4. Профили, настройки, статистика, онбординг и пакеты вопросов управляются через отдельные контексты.
5. `ComposeProviders` фиксирует единый порядок оборачивания и доступность контекстов для всех маршрутов.

## Хранение данных (localStorage)

| Ключ | Контекст/модуль | Что хранится |
| --- | --- | --- |
| `tvoya-igra` | `GameStateContext` | Полное состояние текущей партии |
| `tvoya-igra-settings` | `SettingsContext` | UI-настройки, звук, тема, связанные параметры |
| `tvoya-igra-dev-mode` | `DevModeContext` | Флаг режима разработки |
| `tvoya-igra-onboarding` | `OnboardingContext` | Статус прохождения онбординга |
| `tvoya-igra-profiles` | `ProfileContext` | Список профилей, монеты, покупки |
| `tvoya-igra-stats` | `StatsContext` | История завершённых игр и метрики |
| `tvoya-igra-custom-questions` | `QuestionsContext` | Текущий кастомный набор вопросов |
| `tvoya-igra-question-packs` | `QuestionsContext` | Сохранённые пакеты вопросов |
| `tvoya-igra-active-pack` | `QuestionsContext` | Идентификатор активного пакета |
| `tvoya-igra-host-messages` | `HostContext` | История сообщений/фраз ведущего |
| `tvoya-igra-language` | `i18n` | Выбранный язык интерфейса |
| `tvoya-igra-last-main-route` | `GameLayout`/страницы разделов | Последний основной маршрут при возврате в игру |
