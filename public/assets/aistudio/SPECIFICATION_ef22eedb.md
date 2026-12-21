# FloraCode 3.1 — Language & Engine Specification (`v1.2`)

**Project:** `Flora-Code-New`  
**Standard:** FloraCode 3.1 (Spec v1.2 — `READY FOR DEV`)  
**Domain:** Computational Linguistics / NLP-to-Floristry Engine  

---

## 1. Обзор и цели стандарта

**FloraCode 3.1** — формализованный лингво-ботанический язык и спецификация алгоритма перевода произвольного текста на естественном языке в реальную коммерческую цветочную композицию.

Система решает следующие инженерные и продуктовые задачи:
1. **Детерминированный перевод текста в ботанический состав** с учётом семантики, грамматического времени, эмоционального окраса и пунктуации.
2. **Отказоустойчивость (Zero-Failure Pipeline):** любое неизвестное слово, имя собственное, предлог или сленг гарантированно кодируется через резервные уровни (акрофонию и слоговую стенографию).
3. **Коммерческая и ботаническая валидность:** генерация точных техкарт на базе реального ассортимента цветочных магазинов с учётом сезонности, бюджета, палитры и культурных норм.
4. **Мультиязычная масштабируемость:** поддержка смешанных текстов (`RU`/`LAT`), диакритики и принципов синтаксической адаптации для аналитических, агглютинативных и иероглифических языков.

---

## 2. Архитектура NLP-конвейера (Pipeline)

### 2.1. Три лингвистических уровня языка
* **Уровень 3 — Семантический (Метафорический):** базовые концепты и смысловые фреймы (`Роза` = *Я/Глубокое чувство*, `Тюльпан` = *Намерение/Шаг*).
* **Уровень 2 — Стенографический (Слоговый):** служебные части речи, междометия, ритм; кодируется типом соцветия и объёмом бутонов на кустовой ветке.
* **Уровень 1 — Акрофонический (Буквенный):** имена собственные (`NER`), бренды, аббревиатуры и несловарные слова; кодируются по первой букве названия растения (`RU` + `LAT`).

### 2.2. Каскад обработки токена

```text
[Input Text]
     │
     ▼
1. Sentiment & Syntax Analyzer
   ├── Определение полярности (sentiment >= 0 -> Нечёт; sentiment < 0 -> Чёт)
   ├── Разбиение на предложения, клаузы и знаки пунктуации (Module 5)
   └── Определение грамматического времени (Tense -> Module 2B) и модальности (Tone -> Module 2A)
     │
     ▼
2. Token Router (для каждого слова)
   ├── [Is Punctuation?] ──────────► Module 5 (Foliage Punctuation)
   ├── [Is Proper Noun / NER?] ────► Module 3 (Acrophony RU/LAT + Brackets)
   ├── [Is Preposition/Particle?] ─► Module 4 (Syllabic Stenography)
   └── [Match in Semantic Core?]
          ├── YES ─────────────────► Module 1 (Semantic Core) + Seasonal/Budget Filter
          └── NO  ─────────────────► Fallback: Module 3 (Acrophony) или Module 4 (Syllabic)
     │
     ▼
3. Botanical Filter & Stem Balancer
   ├── Проверка валидности пары (Flower + Color + BudStage)
   └── Балансировка итогового числа стеблей (Odd/Even Rule)
     │
     ▼
4. Output Generators
   ├── Florist Tech Card (Состав, граммовка, инструкции)
   ├── AI Image Prompt (Студийная визуализация)
   └── QR Decoder Payload (Карточка-расшифровка для получателя)
```

---

## 3. Модели данных (TypeScript Interfaces)

```typescript
export type Season = 'spring' | 'summer' | 'autumn' | 'winter';
export type PriceTier = 'budget' | 'standard' | 'premium';
export type ColorModifier =
  | 'white' | 'red' | 'pink' | 'yellow' | 'orange'
  | 'blue' | 'purple' | 'burgundy_black' | 'green';

export type BudStage =
  | 'closed_bud'    // Будущее время / Намерение
  | 'half_open'     // Настоящее длительное / Процесс
  | 'full_bloom'    // Настоящее совершенное / Факт (incl. reflexed)
  | 'berries_pods'  // Прошедшее результативное / Итог
  | 'dried';        // Прошедшее дальнее / Вечность, память

export type LinguisticRole =
  | 'subject' | 'predicate_vector' | 'object' | 'abstract_noun'
  | 'epithet' | 'adverb' | 'interjection' | 'background' | 'punctuation';

export interface FlowerEntity {
  id: string;
  name_ru: string;
  name_en: string;
  botanical_name: string;
  concepts: string[];
  linguistic_role: LinguisticRole;
  seasonality: Season[];
  price_tier: PriceTier;
  available_colors: ColorModifier[];
  available_stages: BudStage[];
  stem_type: 'single' | 'spray' | 'foliage' | 'accessory';
  spatial_layer: 'top_center' | 'mid_diagonal' | 'base_bottom' | 'filler';
  fallback_ids: string[];
}

export interface TranslationRequest {
  text: string;
  season: Season;
  budget: PriceTier;
  target_language?: 'ru' | 'en' | 'auto';
  visual_prompt_lang?: 'ru' | 'en';
}

export interface ParsedTokenOutput {
  raw_token: string;
  module_used: 'semantic_core' | 'acrophonic_ru' | 'acrophonic_lat' | 'syllabic' | 'syntax';
  flower_id: string;
  flower_name: string;
  color?: ColorModifier;
  bud_stage?: BudStage;
  stem_count: number;
  spatial_layer: string;
  florist_note: string;
  decoder_explanation: string;
}

export interface TranslationResponse {
  request_id: string;
  sentiment_polarity: 'positive_neutral' | 'negative_curse';
  target_parity: 'odd' | 'even';
  total_stems: number;
  tokens: ParsedTokenOutput[];
  tech_card: {
    items: Array<{
      flower_id: string;
      name: string;
      color: string;
      stage: string;
      count: number;
      instruction: string;
    }>;
    assembly_order: string[];
  };
  ai_image_prompt: string;
  qr_decoder_payload: {
    original_text: string;
    summary: string;
    token_breakdown: Array<{ token: string; element: string; meaning: string }>;
  };
}
```

---

## 4. Правила модулей и Алгоритмы

### 4.1. Модуль 1: Семантическое ядро (40 базовых позиций)

#### Всесезонный фундамент (`spring`, `summer`, `autumn`, `winter`)
| ID | Растение | Ботаническое имя | Концепты (Фреймы) | Роль / Ярус | Сегмент |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `rose_single` | Роза одноголовая | *Rosa* | Я, личность, глубокое чувство, любовь, сердце | `subject` / `top_center` | `standard`, `premium` |
| `rose_spray` | Роза кустовая | *Rosa* (spray) | Мы, радость, общение, симпатия | `object` / `base_bottom` | `standard` |
| `alstroemeria` | Альстромерия | *Alstroemeria* | Ты, связь, дружба, встреча, переплетение судеб | `object` / `base_bottom` | `budget`, `standard` |
| `eustoma` | Эустома (Лизиантус) | *Eustoma grandiflorum* | Искренность, уязвимость, открытость, нежность | `abstract_noun` / `top_center` | `standard` |
| `carnation` | Гвоздика (Диантус) | *Dianthus caryophyllus* | Стойкость, уважение, верность, память | `object` / `base_bottom` | `budget` |
| `gerbera_germini` | Гербера Гермини | *Gerbera* | Прямолинейность, оптимизм, ясность, факт | `subject` / `top_center` | `standard` |
| `chrysanthemum_santini` | Хризантема Сантини | *Chrysanthemum* | Повседневность, стабильность, быт | `background` / `base_bottom` | `budget` |
| `gypsophila` | Гипсофила | *Gypsophila* | Мечта, воздух, лёгкость, иллюзия, россыпь | `background` / `filler` | `budget` |
| `limonium_caspia` | Лимониум (Каспия) | *Limonium latifolium* | Ностальгия, заполнение пустоты, дымка | `adverb` / `filler` | `budget` |
| `statice` | Статица (Кермек) | *Limonium sinuatum* | Вечность, неизменность, застывшее время | `adverb` / `base_bottom` | `budget` |
| `hypericum_branch` | Гиперикум (ветка) | *Hypericum* | Итог, плоды труда, результат, решение | `object` / `base_bottom` | `standard` |
| `calla` | Калла | *Zantedeschia* | Строгость, элегантность; в тёмном — рок, фатум, ад | `subject` / `mid_diagonal` | `premium` |
| `astilbe` | Астильба | *Astilbe* | Трепет, тактильность, мурашки, волнение | `adverb` / `mid_diagonal` | `standard` |

> **Правило разрешения коллизий (Collision Rules):**
> 1. **Limonium vs Statice:** `limonium_caspia` (ажурная дымка) используется только для *ностальгии/фона*; `statice` (*Limonium sinuatum*, плотные сухие соцветия) — только для *вечности/неизменности*.
> 2. **Hypericum (Смысл vs Пунктуация):** целая ветка с плодами = семантический концепт *«Итог/Результат»*; 1 одиночная ягода у края композиции или у дуги стилграсса = знак препинания (`.` или точка у `?`).

#### Сезонные позиции
| Сезон | ID | Растение | Концепты (Фреймы) | Роль / Ярус | Сегмент |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `spring` | `tulip` | Тюльпан | Намерение, будущее, шаг вперёд, пробуждение | `predicate_vector` / `mid_diagonal` | `budget`, `standard` |
| `spring` | `ranunculus` | Ранункулюс | Очарование, внутренняя глубина | `epithet` / `top_center` | `premium` |
| `spring` | `anemone` | Анемона | Мимолётность, ветер, порыв | `adverb` / `mid_diagonal` | `standard` |
| `spring` | `freesia` | Фрезия | Доверие, чистые помыслы | `abstract_noun` / `base_bottom` | `standard` |
| `spring` | `iris` | Ирис | Мудрость, важное послание, весть | `object` / `mid_diagonal` | `budget`, `standard` |
| `spring` | `narcissus` | Нарцисс | Внимание к себе или детали, фокус | `interjection` / `top_center` | `budget` |
| `spring` | `hyacinth` | Гиацинт | Игривость, пробуждение памяти (триггер аромата) | `adverb` / `base_bottom` | `standard` |
| `spring` | `forsythia` | Форзиция | Предвестник, старт, первая новость | `predicate_vector` / `mid_diagonal` | `standard` |
| `spring` | `fritillaria` | Фритиллярия | Величие, скрытая тайна | `subject` / `top_center` | `premium` |
| `summer` | `peony` | Пион | Роскошь, всепоглощающее чувство, величие | `subject` / `top_center` | `premium` |
| `summer` | `hydrangea` | Гортензия | Благодарность, спасибо, полнота сердца, изобилие | `subject` / `top_center` | `premium` |
| `summer` | `delphinium` | Дельфиниум | Стремление ввысь, достижение, ожидание | `predicate_vector` / `mid_diagonal` | `premium` |
| `summer` | `chamomile` | Ромашка (Матрикария) | Простота, правда, естественность | `abstract_noun` / `base_bottom` | `budget` |
| `summer` | `eryngium` | Эрингиум (Чертополох) | Резкость, защита, границы, боль, мучения | `epithet` / `mid_diagonal` | `standard` |
| `summer` (+all) | `solidago` | Солидаго | Поддержка, успех, золотой фонд | `background` / `filler` | `budget` |
| `summer`, `autumn` | `dahlia` | Георгина | Достоинство, сложная натура | `subject` / `top_center` | `standard`, `premium` |
| `summer`, `autumn` | `celosia` | Целозия | Пламя, огонь, накал, горение | `predicate_vector` / `mid_diagonal` | `standard` |
| `autumn` | `sunflower` | Подсолнух | Тепло, солнце, центр притяжения, верность | `subject` / `top_center` | `standard` |
| `autumn` | `chrysanthemum_single` | Хризантема одноголовая | Долголетие, здоровье, зрелая мудрость | `subject` / `top_center` | `standard` |
| `autumn` | `gladiolus` | Гладиолус | Сила характера, преодоление, стрела, прорыв | `predicate_vector` / `mid_diagonal` | `standard` |
| `autumn` | `aster` | Астра | Терпение, сдержанная изысканность | `abstract_noun` / `base_bottom` | `budget` |
| `autumn` | `pumpkin_mini` | Декоративная тыква | Уют, достаток, урожай, материальный плод | `object` / `base_bottom` | `standard` |
| `winter` | `orchid` | Орхидея | Исключительность, редкость, совершенство | `epithet` / `top_center` | `premium` |
| `winter` | `hippeastrum` | Гиппеаструм | Гордость, громкое заявление | `interjection` / `top_center` | `premium` |
| `winter` | `ilex` | Илекс | Чудо, искра, праздник | `epithet` / `mid_diagonal` | `standard`, `premium` |
| `winter` | `nobilis` | Хвоя (Нобилис) | Дом, защита, неизменность, опора | `background` / `base_bottom` | `budget`, `standard` |
| `winter` | `nerine` | Нерине | Изящество в холоде, стойкость | `epithet` / `mid_diagonal` | `standard` |

---

### 4.2. Модуль 2: Морфологические модификаторы

#### Модуль 2А: Цвет (Эмоциональная модальность)
| Код цвета | Лингвистическая функция | Семантический сдвиг |
| :--- | :--- | :--- |
| `white` | Нулевой артикль / Инфинитив | Истина, чистота, отсутствие скрытых мотивов |
| `red` | Интенсификатор | Страсть, сила, императив, настойчивость |
| `pink` | Диминутив (уменьш.-ласк.) | Нежность, трепет, симпатия, смягчение |
| `yellow` | Экстраверсия | Энергия, свет, радость, коммуникация |
| `orange` | Деепричастие действия | Динамика, энтузиазм, успех |
| `blue` | Стабилизатор | Спокойствие, доверие, верность, бесконечность |
| `purple` | Усложнитель | Глубина, тайна, уважение, дистанция |
| `burgundy_black` | Суперлатив драмы | Фатум, роковая глубина, агрессия, скорбь |
| `green` | Инкубатор | Рост, обновление, надежда, потенциал |

#### Модуль 2Б: Стадия бутона (Время и вид)
| Код стадии | Грамматическое время | Значение | Флористическое исполнение |
| :--- | :--- | :--- | :--- |
| `closed_bud` | Future | Намерение, ожидание, потенциал | Плотно закрытый бутон (тюльпан, шаровидный пион) |
| `half_open` | Present Continuous | Развитие процесса в настоящем | Классический полураскрытый бокал |
| `full_bloom` | Present Perfect | Свершившийся факт, открытость, пик | Полное раскрытие или вывернутая роза (`reflexed`) |
| `berries_pods` | Past Resultative | Материализованный итог | Гиперикум, шиповник, коробочки лотоса/мака |
| `dried` | Past Perfect / Eternal | Память, ностальгия, неизменность | Сухоцветы (`statice`, `limonium_caspia`) |

> **Ботанический фильтр (`Botanical Filter`):**
> При выборе комбинации `(flower_id, color, bud_stage)` движок обязан проверить `color in flower.available_colors` и `bud_stage in flower.available_stages`. Если комбинация невозможна в природе (например, синий подсолнух или сухоцвет из тюльпана), алгоритм применяет ближайший допустимый цвет/стадию из `fallback` или переключается на цветок-синоним, поддерживающий данный модификатор.

---

### 4.3. Модуль 3: Акрофония (Буквенный перевод)

Слова, попавшие в `acrophonic_ru` или `acrophonic_lat`, собираются плотным кластером внутри композиции и оборачиваются «кавычками» из зелени (листья монстеры или пальмы).

#### Модуль 3-RU: Кириллица (33 буквы)
| Буква | Primary | Fallback | Правило для парсера |
| :--- | :--- | :--- | :--- |
| **А** | Анемон | Альстромерия / Астра | |
| **Б** | Бувардия | Брассика / Берграсс | |
| **В** | Вероника | Вакциниум | |
| **Г** | Гвоздика | Гербера / Гипсофила | |
| **Д** | Дельфиниум | Диантус | |
| **Е** | Ежевика (Рубус) | Ель (Нобилис) | |
| **Ё** | Ель (Нобилис) | Рубус + 2 мелкие ягоды | Визуальное отличие от `Е` |
| **Ж** | Жениста | Жёлтая роза (по цвету) | |
| **З** | Зантедеския (Калла) | Золотарник (Солидаго) | |
| **И** | Ирис | Илекс | |
| **Й** | Илекс (короткая ветка) | Короткий срез Ириса | Краткость звука |
| **К** | Калла | Кампанула / Краспедия | |
| **Л** | Лизиантус | Лилия / Лимониум | |
| **М** | Маттиола | Матрикария | |
| **Н** | Нарцисс | Нерине | |
| **О** | Орхидея | Озотамнус | |
| **П** | Пион | Протея / Подсолнух | |
| **Р** | Роза | Ранункулюс / Рускус | |
| **С** | Статица | Солидаго / Сантини | |
| **Т** | Тюльпан | Трахелиум | |
| **У** | Укроп декоративный (Амми) | — | Стандартная оптовая позиция |
| **Ф** | Фрезия | Форзиция / Фисташка | |
| **Х** | Хризантема | Хамелациум | |
| **Ц** | Целозия | Цинерария | |
| **Ч** | Чертополох (Эрингиум) | Тёмная калла | |
| **Ш** | Шиповник (ветка/плоды) | — | |
| **Щ** | Щирица (Амарант) | — | |
| **Ъ** | Эквисетум (короткий фрагмент) | Жёсткий шип | Разделитель-усилитель внутри кластера |
| **Ы** | Симфорикарпос (Снежноягодник) | Матовый тёмный Ирис | Глухой матовый акцент |
| **Ь** | Аспарагус Плюмозус (малое перо) | Полураскрытие пред. цветка | Вплетается вплотную к предыдущей букве |
| **Э** | Эустома | Эвкалипт / Эрингиум | |
| **Ю** | Юнона (луковичный ирис) | Лист Юкки | |
| **Я** | Ягоды Гиперикума (ветка) | Ятрышник (Орхидея) | |

#### Модуль 3-LAT: Латиница (26 букв A–Z)
* **A**: `Anemone` *(Alstroemeria / Aster)*
* **B**: `Bouvardia` *(Brassica / Beargrass)*
* **C**: `Chrysanthemum` *(Carnation / Celosia / Calla)*
* **D**: `Delphinium` *(Dianthus / Dahlia)*
* **E**: `Eustoma` *(Eryngium / Eucalyptus)*
* **F**: `Freesia` *(Forsythia / Fritillaria)*
* **G**: `Gypsophila` *(Gerbera / Gladiolus / Genista)*
* **H**: `Hydrangea` *(Hypericum / Hyacinthus / Hippeastrum)*
* **I**: `Iris` *(Ilex)*
* **J**: `Juncus` *(Juniperus / Jasminum)*
* **K**: `Kangaroo Paw (Anigozanthos)` *(Kniphofia / Kentia)*
* **L**: `Lisianthus` *(Lilium / Limonium)*
* **M**: `Matthiola` *(Matricaria / Monstera)*
* **N**: `Narcissus` *(Nerine / Nobilis)*
* **O**: `Orchid` *(Ornithogalum / Ozothamnus)*
* **P**: `Paeonia` *(Protea / Pistacia / Pittosporum)*
* **Q**: `Queen Anne's Lace (Ammi majus)` *(Quercus)*
* **R**: `Rosa` *(Ranunculus / Ruscus / Rubus)*
* **S**: `Statice` *(Solidago / Salal / Santini)*
* **T**: `Tulipa` *(Trachelium / Thistle)*
* **U**: `Uniola (Chasmanthium)` *(Umbrella Sedge / Cyperus)*
* **V**: `Veronica` *(Viburnum)*
* **W**: `Waxflower (Chamelaucium)` *(Willow / Salix)*
* **X**: `Xerophyllum (Beargrass)` *(Xeranthemum)* — в кластере сворачивается в узкую петлю
* **Y**: `Yarrow (Achillea)` *(Yucca)*
* **Z**: `Zantedeschia` *(Zinnia)*

> **Правило смешения и диакритики:**
> * **Code-switching:** Алфавит определяется пословно. Русские и латинские слова в одной фразе бесшовно вызывают соответствующие таблицы `3-RU` и `3-LAT`.
> * **Диакритика (`é, ü, ñ, ç, ơ`):** Выбирается базовая буква `A–Z`, а вплотную к ней ставится микро-модификатор (1 мелкий цветок ваксфлауэра или гипсофилы).

---

### 4.4. Модуль 4: Слоговая стенография (Смягчённое правило бутонов)

1. **Маппинг типа звуков:**
   * Отдельные гласные: округлая форма (1 гвоздика, 1 гербера, 1 цветок сантини).
   * Звонкие/твёрдые согласные: жёсткая линейная вертикаль (`gladiolus`, `delphinium`, `eryngium`).
   * Глухие/мягкие согласные: пушистая вертикаль (`matthiola`, `astilbe`, `amaranthus`).
   * Твёрдый слог $\rightarrow$ `chrysanthemum_santini` (кустовая ветка).
   * Мягкий/певучий слог $\rightarrow$ `rose_spray` (кустовая ветка).
   * Шипящий/глухой слог $\rightarrow$ кустовая гвоздика (`carnation_spray`).

2. **Смягчённое правило подсчёта (защита от порчи габитуса ветки):**
   * **1–2 слога:** 1 одиночный цветок ИЛИ 1 компактное ответвление кустового цветка (`1–2 раскрытых бутона`).
   * **3–5 слогов:** 1 полноценная кустовая ветка (`ориентир: 3–5 раскрытых бутонов`; мелкие зелёные нераскрытые бутоны оставляются на ветке для объёма и жизни цветка).
   * **6+ слогов:** 2 кустовые ветки, соединённые у основания общей перевязкой или петлёй берграсса как знаком переноса (`суммарно от 6 раскрытых бутонов`).

---

### 4.5. Модуль 5: Синтаксис, Пространственная архитектура и Пунктуация

#### Пунктуация из зелени
| Символ | Элемент (ID) | Инструкция сборки |
| :--- | :--- | :--- |
| `Пробел` | `pistacia` (Фисташка) | Воздушное разделение смысловых блоков |
| `.` | `salal` (Лист Салала) *или* `1 ягода гиперикума` | Завершение фразы по краю композиции |
| `,` | `beargrass` (Берграсс) | 1 изящная петля между элементами |
| `—` | `equisetum` (Эквисетум) *или* `ruscus_italian` | Прямая графичная линия |
| `...` | `eucalyptus_parvifolia` *или* `ruscus_israeli` | Ниспадающая ветвь, выходящая за контур букета |
| `?` | `steelgrass` + `1 пуговка сантини / ягода` | Изогнутая дуга с точкой у основания (или росток папоротника) |
| `!` | `aspidistra` (свёрнутый в стрелу) | Остриём **вверх** (`sentiment >= 0`), остриём **вниз** (`sentiment < 0`) |
| `« »` / `( )` | `monstera` / `chamaedorea` / `asparagus_plumosus` | Обрамление кластера имен или вставных конструкций с двух сторон |
| `Абзац` | Смена сорта `Eucalyptus` | Например, переход от круглого *Популуса* к вытянутой *Цинерии* |

#### Пространственная иерархия и глобальная адаптация
* **Базовый синтаксис (SVO / Икебана):** Подлежащее $\rightarrow$ `top_center`; Сказуемое $\rightarrow$ `mid_diagonal` (задаёт вектор); Дополнение $\rightarrow$ `base_bottom`.
* **Иероглифические языки (`ZH`, `JA`):** Фокусный цветок = **радикал** (смысловой ключ); изогнутый берграсс/стилграсс вокруг него = **черты** фонетика.
* **Агглютинативные языки (`TR`, `JA`, `KO`):** Мелкие соцветия-суффиксы тейпируются вдоль стебля базового цветка-корня на разной высоте.

---

## 5. Стандарты выходных данных (Примеры)

### 5.1. Логика балансировки стеблей
```python
def balance_stems(items: list, sentiment: float) -> list:
    total = sum(item.count for item in items if item.counts_toward_parity)
    target_is_even = sentiment < 0  # Чётное только для негатива/проклятий/траура
    if (total % 2 == 0) != target_is_even:
        items.append(neutral_foliage_spacer(id="salal", count=1))
    return items
```

### 5.2. Шаблон генератора AI-промптов
Промпт формируется динамически из списка итоговых элементов техкарты по следующей маске:
> `Professional studio photography of a [mood_adjectives] floral arrangement. Recipe: [exact_stem_counts_and_flower_descriptions], [foliage_punctuation_instructions]. Soft romantic studio lighting, infinite neutral [tone_background] background, macro details, hyperrealistic, 8k, depth of field. --ar 4:5`

### 5.3. Пример полного JSON-ответа API (`POST /api/v1/translate`)

Запрос: `{"text": "Для Alex. Открыто сердце!", "season": "summer", "budget": "standard"}`

```json
{
  "request_id": "fc-31-9042",
  "sentiment_polarity": "positive_neutral",
  "target_parity": "odd",
  "total_stems": 13,
  "tokens": [
    {
      "raw_token": "Для",
      "module_used": "syllabic",
      "flower_id": "rose_spray",
      "flower_name": "Роза кустовая (розовая)",
      "stem_count": 1,
      "spatial_layer": "base_bottom",
      "florist_note": "1 компактное ответвление кустовой розы (1–2 раскрытых бутона).",
      "decoder_explanation": "Предлог «Для» (1 мягкий слог) передан нежным бутоном кустовой розы."
    },
    {
      "raw_token": "Alex",
      "module_used": "acrophonic_lat",
      "flower_id": "cluster_alex",
      "flower_name": "Кластер: Anemone + Lisianthus + Eustoma + Xerophyllum",
      "stem_count": 4,
      "spatial_layer": "base_bottom",
      "florist_note": "Собрать 1 Анемон, 1 Лизиантус, 1 Эустому и 1 петлю Берграсса в плотный кластер; обрамить листьями пальмы Хамедореи.",
      "decoder_explanation": "Имя «Alex» закодировано по международной латинской акрофонии (A-L-E-X)."
    },
    {
      "raw_token": ".",
      "module_used": "syntax",
      "flower_id": "salal",
      "flower_name": "Лист Салала",
      "stem_count": 1,
      "spatial_layer": "filler",
      "florist_note": "Установить 1 лист салала как разделитель предложений.",
      "decoder_explanation": "Лист салала завершает первую смысловую фразу (точка)."
    },
    {
      "raw_token": "Открыто",
      "module_used": "semantic_core",
      "flower_id": "eustoma",
      "flower_name": "Эустома (белая, полное раскрытие)",
      "color": "white",
      "bud_stage": "full_bloom",
      "stem_count": 5,
      "spatial_layer": "top_center",
      "florist_note": "5 веток полностью раскрытой белой эустомы кольцом вокруг центра.",
      "decoder_explanation": "Полностью раскрытая белая эустома — чистая искренность и открытость в настоящем времени."
    },
    {
      "raw_token": "сердце",
      "module_used": "semantic_core",
      "flower_id": "rose_single",
      "flower_name": "Роза одноголовая (красная, вывернутая)",
      "color": "red",
      "bud_stage": "full_bloom",
      "stem_count": 1,
      "spatial_layer": "top_center",
      "florist_note": "1 крупная красная роза в самом центре, лепестки вывернуты (reflexed).",
      "decoder_explanation": "Вывернутая красная роза — обнажённое сердце и абсолютная глубина чувства."
    },
    {
      "raw_token": "!",
      "module_used": "syntax",
      "flower_id": "aspidistra",
      "flower_name": "Лист Аспидистры",
      "stem_count": 1,
      "spatial_layer": "mid_diagonal",
      "florist_note": "1 лист аспидистры свернуть тугой стрелой, направить строго вверх.",
      "decoder_explanation": "Стрела аспидистры вверх обозначает восклицательный знак и силу утверждения."
    }
  ],
  "ai_image_prompt": "Professional studio photography of a romantic structural bouquet. Center: 1 massive reflexed red rose surrounded by 5 stems of blooming white eustoma. Base: 1 small pink spray rose, a tight cluster of 1 anemone, 1 eustoma, and 1 looped beargrass blade framed by palm leaves, plus 1 salal leaf. On the side, 1 green aspidistra leaf rolled into a sharp arrow pointing up. Soft romantic studio lighting, infinite neutral light grey background, 8k, photorealistic. --ar 4:5"
}
```