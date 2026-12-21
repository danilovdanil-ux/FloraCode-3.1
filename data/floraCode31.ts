import rawDictionary from './floraCode31.json';

export type FCSeason = 'spring' | 'summer' | 'autumn' | 'winter';
export type FCPriceTier = 'budget' | 'standard' | 'premium';
export type FCColorModifier =
  | 'white'
  | 'red'
  | 'pink'
  | 'yellow'
  | 'orange'
  | 'blue'
  | 'purple'
  | 'burgundy_black'
  | 'green';

export type FCBudStage =
  | 'closed_bud'
  | 'half_open'
  | 'full_bloom'
  | 'berries_pods'
  | 'dried';

export type FCLinguisticRole =
  | 'subject'
  | 'predicate_vector'
  | 'object'
  | 'abstract_noun'
  | 'epithet'
  | 'adverb'
  | 'interjection'
  | 'background';

export type FCSpatialLayer = 'top_center' | 'mid_diagonal' | 'base_bottom' | 'filler';

export interface FCPlantEntry {
  id: string;
  name_ru: string;
  name_en: string;
  botanical_name: string;
  concepts_ru: string[];
  concepts_en: string[];
  linguistic_role: FCLinguisticRole;
  seasonality: FCSeason[];
  price_tier: FCPriceTier[];
  available_colors: FCColorModifier[];
  available_stages: FCBudStage[];
  stem_type: 'single' | 'spray' | 'foliage' | 'accessory';
  spatial_layer: FCSpatialLayer;
  fallback_ids: string[];
}

export interface FCColorMeta {
  linguistic_function: string;
  meaning_ru: string;
  meaning_en: string;
}

export interface FCBudStageMeta {
  tense: string;
  meaning_ru: string;
  meaning_en: string;
}

export interface FCAcrophonicEntry {
  primary: string;
  fallback: string[];
  note: string;
}

export interface FCSoftenedBudTier {
  syllable_range: number[];
  stem_count: number;
  target_open_buds: number[];
  instruction_ru: string;
  instruction_en: string;
}

export interface FCPunctuationEntry {
  element_id: string;
  alternative_id?: string;
  name_ru: string;
  name_en: string;
  instruction_ru: string;
  instruction_en: string;
}

export interface FloraCode31Dictionary {
  meta: {
    standard: string;
    version: string;
    default_market: string;
    supported_scripts: string[];
  };
  semantic_core: FCPlantEntry[];
  color_modifiers: Record<FCColorModifier, FCColorMeta>;
  bud_stages: Record<FCBudStage, FCBudStageMeta>;
  acrophonic_ru: Record<string, FCAcrophonicEntry>;
  acrophonic_lat: Record<string, FCAcrophonicEntry>;
  diacritics_rule: {
    accent_marker: string;
  };
  syllabic_rules: {
    phoneme_mapping: {
      vowel_isolated: string[];
      consonant_hard_voiced: string[];
      consonant_soft_voiceless: string[];
      syllable_hard: string;
      syllable_soft_melodic: string;
      syllable_hissing_muffled: string;
    };
    softened_bud_tiers: FCSoftenedBudTier[];
  };
  syntax_punctuation: Record<string, FCPunctuationEntry>;
}

export const FLORA_CODE_31 = rawDictionary as FloraCode31Dictionary;

export const FLORA_CODE_31_BY_ID: Record<string, FCPlantEntry> = Object.fromEntries(
  FLORA_CODE_31.semantic_core.map((p) => [p.id, p])
);

export const SEASON_LABELS: Record<FCSeason, string> = {
  spring: 'Весна',
  summer: 'Лето',
  autumn: 'Осень',
  winter: 'Зима',
};

export const PRICE_TIER_LABELS: Record<FCPriceTier, string> = {
  budget: 'Бюджет',
  standard: 'Стандарт',
  premium: 'Премиум',
};

export const ROLE_LABELS: Record<FCLinguisticRole, string> = {
  subject: 'Подлежащее',
  predicate_vector: 'Сказуемое / вектор',
  object: 'Дополнение',
  abstract_noun: 'Абстр. сущ.',
  epithet: 'Эпитет',
  adverb: 'Наречие',
  interjection: 'Междометие / акцент',
  background: 'Фон / база',
};

export const LAYER_LABELS: Record<FCSpatialLayer, string> = {
  top_center: 'Верх / центр',
  mid_diagonal: 'Средний ярус / диагональ',
  base_bottom: 'Нижний ярус / база',
  filler: 'Фон / дымка',
};

export const STEM_TYPE_LABELS: Record<FCPlantEntry['stem_type'], string> = {
  single: 'Одиночный',
  spray: 'Кустовой',
  foliage: 'Зелень',
  accessory: 'Аксессуар',
};

export const COLOR_MODIFIER_UI: Record<
  FCColorModifier,
  { label: string; fnLabel: string; hex: string; border?: boolean }
> = {
  white: {
    label: 'Белый',
    fnLabel: 'Нулевой артикль / Инфинитив',
    hex: '#FFFFFF',
    border: true,
  },
  red: {
    label: 'Красный',
    fnLabel: 'Интенсификатор / Императив',
    hex: '#8F2D2D',
  },
  pink: {
    label: 'Розовый',
    fnLabel: 'Диминутив (смягчение)',
    hex: '#C98996',
  },
  yellow: {
    label: 'Жёлтый',
    fnLabel: 'Экстраверсия / Вектор вовне',
    hex: '#C99E3D',
  },
  orange: {
    label: 'Оранжевый',
    fnLabel: 'Деепричастие активности',
    hex: '#C86D3B',
  },
  blue: {
    label: 'Синий / голубой',
    fnLabel: 'Стабилизатор',
    hex: '#2E4E7E',
  },
  purple: {
    label: 'Фиолетовый',
    fnLabel: 'Усложнитель',
    hex: '#5D4777',
  },
  burgundy_black: {
    label: 'Бордовый / чёрный',
    fnLabel: 'Суперлатив драмы',
    hex: '#2A161A',
  },
  green: {
    label: 'Зелёный (лепестки)',
    fnLabel: 'Инкубатор',
    hex: '#3E6250',
  },
};

export const BUD_STAGE_UI: Record<
  FCBudStage,
  { label: string; tenseLabel: string; execution: string }
> = {
  closed_bud: {
    label: 'Закрытый бутон',
    tenseLabel: 'Future · Будущее время',
    execution: 'Плотно закрытый бутон (тюльпан, шаровидный пион)',
  },
  half_open: {
    label: 'Полураскрытый бутон',
    tenseLabel: 'Present Continuous · Процесс',
    execution: 'Классический полураскрытый бокал',
  },
  full_bloom: {
    label: 'Полное раскрытие',
    tenseLabel: 'Present Perfect · Свершившийся факт',
    execution: 'Полное раскрытие или вывернутая роза (reflexed)',
  },
  berries_pods: {
    label: 'Плоды / ягоды / коробочки',
    tenseLabel: 'Past Resultative · Материализованный итог',
    execution: 'Гиперикум, шиповник, декоративная тыква, илекс, коробочки лотоса',
  },
  dried: {
    label: 'Сухоцвет',
    tenseLabel: 'Past Perfect / Eternal · Память и вечность',
    execution: 'Сухоцветы (статица, лимониум Каспия, нобилис)',
  },
};

export const PUNCTUATION_LABELS: Record<string, { symbol: string; title: string }> = {
  space: { symbol: '␣', title: 'Пробел (разделитель блоков)' },
  '.': { symbol: '.', title: 'Точка' },
  ',': { symbol: ',', title: 'Запятая' },
  '—': { symbol: '—', title: 'Тире' },
  '...': { symbol: '…', title: 'Многоточие' },
  '?': { symbol: '?', title: 'Вопросительный знак' },
  '!': { symbol: '!', title: 'Восклицательный знак' },
  quotes_brackets: { symbol: '«» / ()', title: 'Кавычки / скобки' },
  paragraph: { symbol: '¶', title: 'Абзац (смена темы)' },
};

export const MODULE_USED_LABELS: Record<string, string> = {
  semantic_core: 'Ядро (M1)',
  acrophonic_ru: 'Акроф. RU (M3)',
  acrophonic_lat: 'Акроф. LAT (M3)',
  syllabic: 'Слоги (M4)',
  syntax: 'Синтаксис (M5)',
};

export const COLLISION_RULES = [
  {
    title: 'Limonium Caspia vs Statice',
    description:
      'Лимониум Каспия (Limonium latifolium, ажурная дымка) используется только для ностальгии и заполнения фона. Статица (Limonium sinuatum, плотный сухоцвет) — только для вечности и неизменности.',
  },
  {
    title: 'Hypericum: смысл vs пунктуация',
    description:
      'Целая ветка гиперикума с плодами — семантический концепт «Итог / Результат» (стадия berries_pods). Одна одиночная ягода у края композиции или у дуги стилграсса — знак препинания (точка или основание вопросительного знака).',
  },
];

export const SCALABILITY_RULES = [
  {
    family: 'Аналитические языки (EN, ZH)',
    rule: 'Строгое соблюдение пространственных ярусов SVO: Подлежащее (верх/центр) → Сказуемое (диагональ) → Дополнение (низ/база).',
  },
  {
    family: 'Иероглифические языки (ZH, JA)',
    rule: 'Центральный фокусный цветок кодирует радикал (смысловой ключ), а изогнутые линейные элементы (берграсс, стилграсс, аспидистра) повторяют черты фонетика.',
  },
  {
    family: 'Агглютинативные языки (TR, JA, KO)',
    rule: 'Мелкие соцветия-суффиксы (падеж, направление, время) крепятся тейпированием вдоль стебля базового цветка-корня на разной высоте.',
  },
];

export const NLP_CASCADE_STEPS = [
  {
    step: '01',
    title: 'Анализ тональности и синтаксиса',
    desc: 'Выделение предложений, знаков пунктуации и полярности (sentiment >= 0 → нечётное число стеблей; sentiment < 0 → чётное).',
  },
  {
    step: '02',
    title: 'Семантический поиск (Модуль 1)',
    desc: 'Сопоставление лексем с ядром из 40 растений, определение времени глагола (Модуль 2Б) и цветового модификатора (Модуль 2А).',
  },
  {
    step: '03',
    title: 'Сезонно-бюджетная подстановка',
    desc: 'Если базовый цветок недоступен в сезоне или ценовом сегменте, подставляется синоним из fallback_ids.',
  },
  {
    step: '04',
    title: 'Акрофония (Модуль 3 RU/LAT)',
    desc: 'Имена собственные (NER), бренды, топонимы и неизвестные слова переводятся по буквам в плотный кластер в «кавычках» из зелени.',
  },
  {
    step: '05',
    title: 'Слоговая стенография (Модуль 4)',
    desc: 'Предлоги, союзы, частицы и междометия кодируются по слогам с применением смягчённого правила бутонов.',
  },
];

export const PHONEME_RULES_DISPLAY = [
  {
    kind: 'Отдельные гласные',
    form: 'Округлая одиночная форма',
    plants: 'Гвоздика одноголовая, гербера Гермини, 1 цветок сантини',
  },
  {
    kind: 'Звонкие / твёрдые согласные',
    form: 'Жёсткая линейная вертикаль',
    plants: 'Гладиолус, дельфиниум, эрингиум',
  },
  {
    kind: 'Глухие / мягкие согласные',
    form: 'Пушистая вертикаль',
    plants: 'Маттиола, астильба, амарант',
  },
  {
    kind: 'Твёрдый слог',
    form: 'Кустовая ветка',
    plants: 'Хризантема Сантини (chrysanthemum_santini)',
  },
  {
    kind: 'Мягкий / певучий слог',
    form: 'Кустовая ветка',
    plants: 'Роза кустовая (rose_spray)',
  },
  {
    kind: 'Шипящий / глухой слог',
    form: 'Кустовая ветка',
    plants: 'Гвоздика кустовая (carnation_spray)',
  },
];

export interface FCExampleCase {
  id: string;
  title: string;
  subtitle: string;
  params: string;
  parity: 'odd' | 'even';
  totalElements: number;
  trace: Array<{ token: string; module: string; decision: string; logic: string }>;
  techCard: string[];
  assemblyNote: string;
  qrSummary: string[];
}

export const FLORA_CODE_31_EXAMPLES: FCExampleCase[] = [
  {
    id: 'case-1',
    title: '«От тебя мурашки!»',
    subtitle: 'Тактильность, воздушность, позитив',
    params: 'season: summer · budget: standard · sentiment: positive',
    parity: 'odd',
    totalElements: 13,
    trace: [
      {
        token: 'От',
        module: 'syllabic',
        decision: 'rose_spray (pink)',
        logic: 'Предлог, 1 мягкий слог → 1 компактное ответвление кустовой розы',
      },
      {
        token: 'тебя',
        module: 'semantic_core',
        decision: 'alstroemeria (pink)',
        logic: 'Местоимение/связь в тёплом романтическом контексте',
      },
      {
        token: 'мурашки',
        module: 'semantic_core',
        decision: 'astilbe + gypsophila',
        logic: 'Идиома тактильной дрожи: щекочущая астильба + воздушное облако гипсофилы',
      },
      {
        token: '!',
        module: 'syntax',
        decision: 'aspidistra (вверх)',
        logic: 'Утверждение / эмоциональный подъём',
      },
    ],
    techCard: [
      'Роза кустовая розовая (тугие бутоны) — 1 компактное ответвление (ориентир: 1–2 бутона)',
      'Альстромерия розовая — 3 ветки (нижний ярус, база)',
      'Астильба розовая/белая — 5 веток (средний ярус, пушистая вертикаль)',
      'Гипсофила белая — 3 массивные ветки (воздушное облако вокруг)',
      'Лист Аспидистры — 1 шт. (тугая стрела остриём вверх сбоку)',
    ],
    assemblyNote:
      'Воздушный, раскидистый букет-«растрёпыш», который визуально дрожит и вибрирует от малейшего движения воздуха.',
    qrSummary: [
      'Нераскрытый бутон кустовой розы — связка «От» (мягкое начало чувства).',
      '3 розовые альстромерии — «тебя», символ нежной привязанности и связи.',
      '5 веток астильбы в облаке гипсофилы — «мурашки», лёгкий тактильный трепет.',
      'Стрела аспидистры вверх — искренний эмоциональный восклицательный знак.',
    ],
  },
  {
    id: 'case-2',
    title: '«Открыто сердце для стрелы»',
    subtitle: 'Поэтическая метафора, структурная икебана',
    params: 'season: autumn · budget: standard · sentiment: positive_neutral',
    parity: 'odd',
    totalElements: 9,
    trace: [
      {
        token: 'Открыто',
        module: 'semantic_core',
        decision: 'eustoma (white, full_bloom)',
        logic: 'Состояние искренности и полной уязвимости в настоящем времени',
      },
      {
        token: 'сердце',
        module: 'semantic_core',
        decision: 'rose_single (red, full_bloom)',
        logic: 'Ядро личности; лепестки аккуратно вывернуты вручную (reflexed)',
      },
      {
        token: 'для',
        module: 'syllabic',
        decision: 'chrysanthemum_santini (green)',
        logic: 'Предлог, 1 твёрдый слог → компактная веточка сантини',
      },
      {
        token: 'стрелы',
        module: 'semantic_core',
        decision: 'gladiolus (red)',
        logic: 'От лат. gladius (меч); жёсткий линейный вектор прорыва',
      },
      {
        token: '(баланс / .)',
        module: 'syntax',
        decision: 'salal',
        logic: 'Лист салала выравнивает сумму стеблей до нечётного числа 9',
      },
    ],
    techCard: [
      'Роза одноголовая красная Эквадор (Explorer / Freedom) — 1 шт. (центр; вывернутые лепестки reflexed)',
      'Эустома белая (полное раскрытие) — 5 веток (плотным кольцом вокруг розы)',
      'Хризантема Сантини (зелёная пуговка) — 1 компактная веточка (1–2 цветка)',
      'Гладиолус красный — 1 шт. (по резкой диагонали сквозь всю композицию)',
      'Лист Салала — 1 шт. (по внешнему краю, завершение композиции)',
    ],
    assemblyNote:
      'Драматичная структурная композиция в стиле современной икебаны — резкий контраст мягкой обнажённой сердцевины и жёсткой прямой линии.',
    qrSummary: [
      '5 раскрытых белых эустом — «Открыто», чистота и искренность намерений.',
      'Вывернутая красная роза в центре — «сердце», обнажённые глубокие чувства.',
      'Зелёная пуговка сантини — связка «для».',
      'Красный гладиолус по диагонали — «стрелы», смелый прорыв сквозь сомнения.',
      'Лист салала — завершение мысли и гармония нечётного числа.',
    ],
  },
  {
    id: 'case-3',
    title: '«Гори в аду! Вечных тебе мучений!»',
    subtitle: 'Стресс-тест негатива: чётное число стеблей, готика',
    params: 'season: autumn · budget: standard · sentiment: negative_curse',
    parity: 'even',
    totalElements: 18,
    trace: [
      {
        token: 'Гори',
        module: 'semantic_core',
        decision: 'celosia (red / orange)',
        logic: 'Глагол в повелительном наклонении + концепт огня',
      },
      {
        token: 'в аду',
        module: 'semantic_core',
        decision: 'calla (burgundy_black)',
        logic: 'Роковой негативный контекст → почти чёрные каллы, поникшие вниз',
      },
      {
        token: '!',
        module: 'syntax',
        decision: 'aspidistra (вниз)',
        logic: 'sentiment < 0 разворачивает остриё стрелы вниз',
      },
      {
        token: 'Вечных',
        module: 'semantic_core',
        decision: 'statice (purple, dried)',
        logic: 'Неизменное застывшее время → тёмный сухоцвет',
      },
      {
        token: 'тебе',
        module: 'semantic_core',
        decision: 'alstroemeria (burgundy_black)',
        logic: 'Глобальный негатив перекрашивает связь в тёмно-бордовый',
      },
      {
        token: 'мучений',
        module: 'semantic_core',
        decision: 'eryngium (blue)',
        logic: 'Колючий чертополох как метафора боли и острых границ',
      },
      {
        token: '!',
        module: 'syntax',
        decision: 'aspidistra (вниз)',
        logic: 'Второе восклицание усиливает вектор вниз',
      },
    ],
    techCard: [
      'Целозия метельчатая (огненно-красная/оранжевая) — 4 шт. (агрессивно вверх)',
      'Калла тёмно-бордовая (почти чёрная) — 4 шт. (по краям, головками вниз)',
      'Статица тёмно-синяя/фиолетовая (сухоцвет) — 3 ветки (жёсткая база)',
      'Альстромерия тёмно-бордовая — 2 ветки (в глубине базы)',
      'Эрингиум (чертополох) — 3 ветки (колючие шишки по всему объёму)',
      'Лист Аспидистры — 2 шт. (стрелами остриём вниз)',
    ],
    assemblyNote:
      'Без мягкой зелени. Тугая перевязка грубой джутовой верёвкой или чёрной матовой лентой. Колючий букет — «горящий» сверху и «мёртвый» снизу.',
    qrSummary: [
      '4 огненные целозии и 4 поникшие чёрные каллы — «Гори в аду».',
      'Тёмная сухая статица, бордовая альстромерия и эрингиум — «Вечных тебе мучений».',
      '2 стрелы аспидистры вниз и чётное число стеблей (18) — резкий разрыв и проклятие.',
    ],
  },
  {
    id: 'case-4',
    title: '«Буду нежно помнить тебя, Alex!»',
    subtitle: 'Зима, склейка времён, инъекция наречия и латиница',
    params: 'season: winter · budget: standard · sentiment: positive',
    parity: 'odd',
    totalElements: 15,
    trace: [
      {
        token: 'Буду + помнить',
        module: 'semantic_core',
        decision: 'carnation (closed_bud)',
        logic: 'Склейка аналитического будущего времени в 1 концепт со стадией closed_bud',
      },
      {
        token: 'нежно',
        module: 'semantic_core',
        decision: 'color: pink',
        logic: 'Поглощается как цветовой модификатор вместо создания лишнего цветка',
      },
      {
        token: 'тебя',
        module: 'semantic_core',
        decision: 'alstroemeria (pink)',
        logic: 'Объект связи, подстраивается в пастельно-розовую гамму',
      },
      {
        token: ',',
        module: 'syntax',
        decision: 'beargrass (1 петля)',
        logic: 'Изящная пауза-запятая перед обращением',
      },
      {
        token: 'Alex',
        module: 'acrophonic_lat',
        decision: 'Anemone + Lisianthus + Eustoma + Xerophyllum',
        logic: 'Имя на латинице (NER) → кластер A-L-E-X, обрамлён 2 листьями Хамедореи',
      },
      {
        token: '!',
        module: 'syntax',
        decision: 'aspidistra (вверх)',
        logic: 'Искреннее эмоциональное восклицание',
      },
      {
        token: '(баланс)',
        module: 'syntax',
        decision: 'salal (1 шт.)',
        logic: 'Сумма 14 (чёт) автоматически дополняется 1 листом салала → 15 (нечёт)',
      },
    ],
    techCard: [
      'Гвоздика розовая (тугие бутоны) — 3 шт. (средний ярус/центр)',
      'Альстромерия нежно-розовая — 3 ветки (нижний ярус, база)',
      'Берграсс (разделитель) — 1 травинка (плавная петля между базой и кластером)',
      'Кластер «Alex»: 1 белый Анемон + 1 Лизиантус + 1 Эустома + 1 узкая петля Берграсса (обрамить 2 листьями пальмы Хамедореи)',
      'Лист Аспидистры — 1 шт. (стрелой вверх)',
      'Лист Салала — 1 шт. (по краю, баланс нечётности)',
    ],
    assemblyNote:
      'Элегантный зимний букет в нежной розово-белой гамме с плотным акцентным кластером имени на переднем плане.',
    qrSummary: [
      '3 полузакрытые розовые гвоздики — «Буду нежно помнить» (верная память + будущее время).',
      '3 ветки розовой альстромерии — «тебя», искренняя связь.',
      'Петля берграсса — пауза-запятая перед обращением.',
      'Кластер в листьях пальмы — имя A-L-E-X по латинской акрофонии в зелёных «кавычках».',
      'Стрела аспидистры вверх и лист салала — завершение послания и нечётная гармония.',
    ],
  },
];
