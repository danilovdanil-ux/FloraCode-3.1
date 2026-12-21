# FloraCode — Цифровой переводчик языка цветов (Floriography OS 2.1)

> Документация проекта и готовый мастер-промпт для воспроизведения или развития приложения.

---

## 1. Мастер-промпт для создания проекта с нуля

Скопируйте блок ниже целиком, если хотите воссоздать проект или передать его другому AI-инструменту / разработчику:

```text
Создай полнофункциональное веб-приложение (React + TypeScript + Vite + Tailwind CSS + Express backend в server.ts) под названием «FloraCode — Floriography OS 2.1»: цифровой переводчик текстовых посланий на язык цветов с интерфейсом в формате мобильного приложения (max-width 430px по центру на десктопе, тёмный изумрудно-чёрный фон #0f1a14 с тонким зерном и рамкой смартфона).

### Визуальный стиль и палитра
- Типографика: Playfair Display (заголовки, курсивные акценты, бренд «FloraCode») + Inter (интерфейс, подписи, микро-лейблы).
- Цвета:
  - flora-dark: #1a2e22
  - flora-green: #2d4a3e
  - flora-light: #f4f7f5
  - flora-accent: #d4a373
  - flora-red: #9b2226
  - flora-yellow: #e9c46a
- Карточки с крупным скруглением (rounded-[2rem] / rounded-[2.5rem]), стеклянные панели (backdrop-blur), мягкие тени, сплэш-экран при загрузке.
- Анимации: плавное появление страниц (slideUp / fade-in).
- Языки интерфейса (7): RU, EN, FR, ES, DE, JP, AR. Сохранять выбранный режим и язык в localStorage.

### Роли и экраны (AppMode)
1. ENTRY (Экран входа):
   - Переключатель языка (RU/EN/FR/ES/DE/JP/AR) сверху.
   - Логотип FloraCode / Floriography OS 2.1.
   - Две роли: «Создать послание» (SENDER) и «Вход для флориста» (FLORIST_SETUP -> ввод текущего ассортимента склада -> FLORIST).

2. SENDER (Режим написания послания):
   - Поле ввода послания с живым счётчиком символов, счётчиком слов и кнопкой «Очистить».
   - Ползунок объёма букета (6 уровней): Лаконичный (1–3), Лапидарный (3–5), Вежливый (5–7), Страстный (7–15), Щедрый (15–51), Пленяющий (51–101).
   - Выпадающие списки параметров:
     - Стиль перевода (LETTERS — буквенный, SYLLABLES — слоговый, WORDS — по словам, METAPHORS — смысловой).
     - Тон сообщения (REGULAR, FRIENDLY, FAMILY, ROMANTIC, POISON, CORPORATE).
   - Раскрываемый блок расширенных настроек:
     - Форма сборки (CLASSIC_ROUND, ASYMMETRIC, LINEAR, CASCADE, FRAME).
     - Колорит (ANALOGOUS, CONTRAST, MONOCHROME, POLYCHROME).
     - Упаковка (KRAFT, CANVAS, HAT_BOX, BASKET, FILM, WOOD_BOX).
     - Регион (RUSSIA, NETHERLANDS, JAPAN, FRANCE, MEXICO, UAE, USA и др.).
     - Язык описания букета.
   - Кнопка генерации отправляет POST /api/translate, после чего переводит на экран FLORIST с созданным букетом.

3. FLORIST (Панель сборки заказа):
   - Заголовок заказа (#последние 4 цифры id), кнопка параметров полной перегенерации.
   - Блок «Склад магазина» с полем ввода остатков и кнопкой «Адаптировать под наличие» (POST /api/adapt-inventory).
   - Действия: смягчение смысла букета (POST /api/soften), откат к исходному варианту, просмотр превью/натюрморта, генерация QR-кода (react-qr-code) и имитация оформления/оплаты.
   - Список карточек цветов (FlowerCard):
     - Цветной круг с количеством стеблей и иконкой фазы бутона (CLOSED — закрытый/будущее, HALF — полураскрытый/настоящее, FULL — раскрытый/прошлое, DRIED — сухоцвет/финал).
     - Название цветка, необязательная буква-шифр [L], грамматическая роль (Topic, Negation, Action, Question, Hyperbole, Finality), значение.
     - Редактирование: «Заменить вид» (модалка с 3 альтернативами через POST /api/substitutes) и «Сменить цвет» (палитра FloraCode из 7 семантических оттенков).

4. RECEIVER (Сканер / экран получателя):
   - Показывает зашифрованное послание, карточку визуализации (BouquetVisualizer) и «Анатомию смысла» — разбор каждого цветка, кнопку «Поделиться» и кнопку ответа.

5. DICTIONARY (Устав / технический стандарт FloraCode 2.1):
   - 5 вкладок:
     - Фонетика (согласные -> форма цветка, гласные -> тип стебля).
     - Смыслы (цветовые корни + словарь логем).
     - Время (фазы бутона).
     - Логика (операторы [И], [НО], [НЕ], лица Я / ТЫ).
     - Регистр (RAW, CASUAL, HIGH).

### Визуализатор букета (BouquetVisualizer)
- Две вкладки: «Студийное фото» и «Гербарий / Паспорт».
- Вкладка «Гербарий / Паспорт»: элегантная ботаническая карточка с номером образца, регионом, списком цветов с цветовыми индикаторами и количеством, стилем сборки, колоритом и упаковкой.
- Вкладка «Студийное фото»:
  - 3 пресета натюрморта: «Голландский натюрморт» (dutch_still_life), «Светлая студия» (bright_studio), «Тёплый натюрморт» (moody_vintage).
  - Кнопки генерации, пересъёмки, полноэкранного просмотра и скачивания PNG.
  - Модальное окно «Показать промпт фотосъемки»: показывает скомпилированный промпт для выбранного пресета (с учётом состава, зелени, упаковки и сборки), позволяет переключать стили и копировать текст в буфер обмена (лимит 1000 символов).
  - При отсутствии ключа или нехватке кредитов выводит понятное уведомление и кнопку «Открыть готовый промпт».

### Серверная часть (server.ts — Express + Vite middleware)
- Все API-ключи хранятся строго на сервере (process.env / .env, без хардкода и без полей ввода ключей в UI).
- Порт 3000, хост 0.0.0.0. В dev-режиме подключает Vite middleware (hmr: false), в prod раздаёт dist/.
- Маршруты API:
  - GET /api/health — статус сервера, наличие ключей и активные модели.
  - POST /api/translate — семантическая генерация JSON-букета через Gemini Interactions API (модель gemini-helium, резерв gemini-3.5-flash-lite, store: false, строгая JSON-схема, thinking_level: "low", таймаут 30s).
  - POST /api/adapt-inventory — адаптация букета под ассортимент склада.
  - POST /api/soften — смягчение резких/конфликтных значений цветов с сохранением смысла.
  - POST /api/substitutes — подбор 3 локальных замен со схожей флориографией.
  - POST /api/generate-image — генерация студийного фото 1024x1024 через Recraft AI (POST https://external.api.recraft.ai/v1/images/generations, model: recraftv3, style: realistic_image, substyles: studio_portrait / natural_light / evening_light, response_format: b64_json, обрезка промпта до 1000 символов, таймаут 45s). Чёткая обработка ошибок авторизации (401/403) и нехватки кредитов (400 not_enough_credits / 402 / 429).

### PWA и стабильность
- manifest.json и sw.js с исключением /api/, non-GET, cross-origin и служебных путей Vite (/@vite, /@react-refresh, /node_modules/).
- В vite.config.ts: hmr: false, без проброса API-ключей в define.
- Сборка: npm run build (vite build + esbuild server.ts -> dist/server.cjs), старт: node dist/server.cjs.
```

---

## 2. Текущая архитектура проекта

```text
/
├── App.tsx                       # Корневой компонент, навигация, локализация UI, localStorage
├── index.tsx                     # Точка входа React
├── index.html                    # Splash-экран, Tailwind CDN, шрифты, PWA-регистрация
├── types.ts                      # Enums и интерфейсы (Bouquet, BouquetComponent, AppMode и др.)
├── server.ts                     # Express-сервер, Gemini Helium API + Recraft AI API + Vite SSR/SPA
├── vite.config.ts                # Конфигурация Vite (hmr: false, без утечки ключей)
├── sw.js                         # Service Worker (v2, не перехватывает /api/ и Vite dev)
├── manifest.json                 # PWA-манифест
├── metadata.json                 # Метаданные приложения
├── .env.example                  # Шаблон переменных окружения (без секретов)
├── services/
│   └── geminiService.ts          # Клиентские вызовы к /api/* с обработкой сетевых ошибок
└── components/
    ├── EntryView.tsx             # Выбор роли и языка (7 языков)
    ├── SenderView.tsx            # Форма послания, счётчик символов/слов, настройки букета
    ├── FloristInventorySetup.tsx # Первичный ввод остатков склада флориста
    ├── FloristView.tsx           # Панель сборки заказа, склад, QR, превью, редактирование
    ├── FlowerCard.tsx            # Карточка цветка с заменой вида и сменой цвета
    ├── ReceiverView.tsx          # Экран получателя с анатомией смысла
    ├── BouquetVisualizer.tsx     # Студийное фото, гербарий/паспорт, модалка промпта
    └── DictionaryView.tsx        # Справочник-устав FloraCode 2.1
```

---

## 3. Используемые технологии и модели

| Слой | Технология |
|---|---|
| Frontend | React 19, TypeScript, Vite 6, Tailwind CSS, lucide-react, react-qr-code |
| Backend | Express 5, TypeScript (`tsx` в dev, `esbuild` в prod) |
| Семантика букета | `@google/genai` (Interactions API) — `gemini-helium` (резерв: `gemini-3.5-flash-lite`) |
| Студийное фото | Recraft AI REST API — `recraftv3`, стиль `realistic_image` (`1024x1024`, `b64_json`) |
| PWA | `manifest.json` + `sw.js` |

---

## 4. Переменные окружения (`.env.example`)

Создайте файл `.env` (или задайте переменные в **Settings > Secrets**):

```env
# Gemini API Key (семантический разбор букета, замены, адаптация под склад)
GEMINI_API_KEY=

# Recraft AI API Key (генерация студийных натюрмортов букета)
RECRAFT_API_KEY=
```

---

## 5. API-маршруты сервера

| Метод и путь | Назначение |
|---|---|
| `GET /api/health` | Состояние сервера, наличие ключей (`freeApiAvailable`, `recraftConfigured`) и активные модели |
| `POST /api/translate` | Кодирование текстового послания в JSON-структуру букета |
| `POST /api/adapt-inventory` | Адаптация состава букета под фактический ассортимент магазина |
| `POST /api/soften` | Смягчение конфликтных значений цветов с сохранением сути сообщения |
| `POST /api/substitutes` | Подбор 3 локальных замен для выбранного цветка |
| `POST /api/generate-image` | Генерация студийного натюрморта в Recraft AI (3 пресета, обрезка промпта до 1000 символов) |

---

## 6. Промпты для студийной фотосъёмки (Recraft AI)

Переменные подставляются автоматически из текущего букета:
- `${componentsDesc}` — количество стеблей, цвет, вид цветка, стадия раскрытия бутона.
- `${greeneryDesc}` — зелень.
- `${packagingDesc}` — упаковка.
- `${assemblyDesc}` — стиль сборки.

### Голландский натюрморт (`dutch_still_life` / `substyle: studio_portrait`)
```text
Masterpiece fine-art still life photograph of a floral bouquet. Dutch Golden Age still life oil painting aesthetic captured with photorealistic medium format digital camera. The floral arrangement features ${componentsDesc}, accented with ${greeneryDesc}, styled in ${packagingDesc}. Dramatic chiaroscuro studio lighting with dark textured canvas backdrop, a single soft directional beam highlighting translucent petal edges, delicate natural dewdrops, and rich colors. Museum gallery quality, Hasselblad 100MP clarity. Absolutely no text, no words, no watermark.
```

### Светлая студия (`bright_studio` / `substyle: natural_light`)
```text
High-end commercial floral studio still life photograph. Ultra-clean contemporary Scandinavian studio setting with soft diffused natural morning light streaming from a large north-facing window. Composition: a bespoke floral bouquet featuring ${componentsDesc}, artfully styled with ${greeneryDesc}, presented in ${packagingDesc} with ${assemblyDesc} assembly. Natural delicate directional shadows, tactile organic textures on petals and leaves, fine dew droplets. Shot on Hasselblad H6D-100c medium format camera with 85mm f/1.4 lens. Shallow depth of field, Kinfolk / Architectural Digest editorial aesthetic. Absolutely no text, no watermark, no human hands.
```

### Тёплый натюрморт (`moody_vintage` / `substyle: evening_light`)
```text
Atmospheric museum fine-art floral still life photography. Warm candlelight and subtle rim lighting grazing the edges of ${componentsDesc} nestled with ${greeneryDesc} in ${packagingDesc}. Rich rustic dark wooden surface, draped textured linen cloth, deep velvety chiaroscuro shadows, painterly warmth. Cinematic depth of field, exquisite petal venation and botanical realism. Shot on 90mm macro lens. Absolutely no text, no logos.
```

---

## 7. Команды запуска и сборки

```bash
# Установка зависимостей
npm install

# Проверка типов
npm run lint

# Продакшн-сборка (клиент + сервер dist/server.cjs)
npm run build

# Запуск собранного приложения
npm start
```
