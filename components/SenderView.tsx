import React, { useMemo, useState } from 'react';
import { translateTextToBouquet } from '../services/geminiService';
import {
  Bouquet,
  MessageMode,
  AssemblyStyle,
  TranslationMode,
  Region,
  Language,
  ColorStrategy,
  Packaging,
  ConnotationMode,
  DefinitionStyle,
} from '../types';
import { Loader2, ArrowRight, ChevronDown, ChevronUp, AlertCircle } from 'lucide-react';

interface SenderViewProps {
  onBouquetCreated: (bouquet: Bouquet) => void;
  inputText: string;
  setInputText: (text: string) => void;
  lang: Language;
}

const QUANTITY_LEVELS = [
  { label: 'Лаконичный', range: '1–3', min: 1, value: 3 },
  { label: 'Лапидарный', range: '3–5', min: 3, value: 5 },
  { label: 'Вежливый', range: '5–7', min: 5, value: 7 },
  { label: 'Страстный', range: '7–15', min: 7, value: 15 },
  { label: 'Щедрый', range: '15–51', min: 15, value: 51 },
  { label: 'Пленяющий', range: '51–101', min: 51, value: 101 },
];

const MAX_BOUQUET_STEMS = QUANTITY_LEVELS[QUANTITY_LEVELS.length - 1].value;

interface TextMetrics {
  words: number;
  chars: number;
  letters: number;
  syllables: number;
}

function analyzeTextMetrics(text: string): TextMetrics {
  const trimmed = text.trim();
  const words = trimmed ? trimmed.split(/\s+/).length : 0;
  const chars = text.length;
  const letters = (text.match(/[\p{L}\p{N}]/gu) || []).length;
  const vowelGroups = (text.match(/[аеёиоуыэюяaeiouyà-öø-ÿ]+/gi) || []).length;
  const syllables = letters === 0 ? 0 : Math.max(words, vowelGroups);
  return { words, chars, letters, syllables };
}

function getStemsForMode(metrics: TextMetrics, mode: TranslationMode): number {
  if (metrics.letters === 0) return 0;
  switch (mode) {
    case TranslationMode.LETTERS:
      return metrics.letters;
    case TranslationMode.SYLLABLES:
      return Math.max(1, metrics.syllables);
    case TranslationMode.WORDS:
      return Math.max(1, metrics.words);
    case TranslationMode.METAPHORS:
    default:
      if (metrics.words <= 1) return 3;
      if (metrics.words <= 3) return 5;
      if (metrics.words <= 6) return 7;
      if (metrics.words <= 14) return 15;
      if (metrics.words <= 40) return 51;
      return 101;
  }
}

function getQuantityIdxForStems(stems: number): number {
  if (stems <= 0) return 2;
  const idx = QUANTITY_LEVELS.findIndex((lvl) => stems <= lvl.value);
  return idx === -1 ? QUANTITY_LEVELS.length - 1 : idx;
}

function getRecommendedModeForText(metrics: TextMetrics): TranslationMode {
  if (metrics.letters === 0) return TranslationMode.METAPHORS;
  if (metrics.words === 1 && metrics.letters <= 15) return TranslationMode.LETTERS;
  if (metrics.words <= 3 && metrics.syllables <= 15) return TranslationMode.SYLLABLES;
  if (metrics.words <= 7 && metrics.letters <= 51) return TranslationMode.WORDS;
  return TranslationMode.METAPHORS;
}

function getFittingModeForVolume(metrics: TextMetrics, maxStems: number): TranslationMode {
  if (metrics.letters === 0) return TranslationMode.METAPHORS;
  const order: TranslationMode[] = [
    TranslationMode.LETTERS,
    TranslationMode.SYLLABLES,
    TranslationMode.WORDS,
    TranslationMode.METAPHORS,
  ];
  for (const candidate of order) {
    if (getStemsForMode(metrics, candidate) <= maxStems) {
      return candidate;
    }
  }
  return TranslationMode.METAPHORS;
}

function pluralRu(n: number, one: string, few: string, many: string): string {
  const mod10 = n % 10;
  const mod100 = n % 100;
  if (mod10 === 1 && mod100 !== 11) return one;
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return few;
  return many;
}

const CONNOTATION_OPTIONS: { id: ConnotationMode; label: string; desc: string }[] = [
  { id: ConnotationMode.CLASSICAL, label: 'Классическая', desc: 'Традиционная викторианская флориография' },
  { id: ConnotationMode.POETIC, label: 'Поэтическая', desc: 'Образные ассоциации и мягкая метафора' },
  { id: ConnotationMode.CULTURAL, label: 'Культурная', desc: 'Фольклор и символика выбранного региона' },
  { id: ConnotationMode.IRONIC, label: 'Ироничная', desc: 'Контраст, подтекст и тонкая двусмысленность' },
  { id: ConnotationMode.DIRECT, label: 'Прямая', desc: 'Однозначное прочтение без скрытых намёков' },
];

const DEFINITION_OPTIONS: { id: DefinitionStyle; label: string; desc: string }[] = [
  { id: DefinitionStyle.LITERARY, label: 'Художественные', desc: 'Живой редакторский слог' },
  { id: DefinitionStyle.BOTANICAL, label: 'Ботанические', desc: 'Латынь, происхождение, морфология' },
  { id: DefinitionStyle.PSYCHOLOGICAL, label: 'Психологические', desc: 'Намерения, границы и динамика чувств' },
  { id: DefinitionStyle.CONCISE, label: 'Лаконичные', desc: 'Одна точная лексическая фраза' },
];

const TRANSLATION_OPTIONS: { id: TranslationMode; label: string }[] = [
  { id: TranslationMode.METAPHORS, label: 'Метафоры (семантический)' },
  { id: TranslationMode.WORDS, label: 'По словам (логемы)' },
  { id: TranslationMode.SYLLABLES, label: 'Слоговый' },
  { id: TranslationMode.LETTERS, label: 'Буквенный шифр' },
];

const MODE_OPTIONS: { id: MessageMode; label: string }[] = [
  { id: MessageMode.REGULAR, label: 'Обычный' },
  { id: MessageMode.ROMANTIC, label: 'Романтический' },
  { id: MessageMode.FRIENDLY, label: 'Дружеский' },
  { id: MessageMode.FAMILY, label: 'Семейный' },
  { id: MessageMode.CORPORATE, label: 'Деловой' },
  { id: MessageMode.POISON, label: 'Острый / ядовитый' },
];

const ASSEMBLY_OPTIONS: { id: AssemblyStyle; label: string }[] = [
  { id: AssemblyStyle.CLASSIC_ROUND, label: 'Классический круг' },
  { id: AssemblyStyle.ASYMMETRIC, label: 'Асимметричный' },
  { id: AssemblyStyle.LINEAR, label: 'Линейный' },
  { id: AssemblyStyle.CASCADE, label: 'Каскадный' },
  { id: AssemblyStyle.FRAME, label: 'Каркасный' },
];

const COLOR_OPTIONS: { id: ColorStrategy; label: string }[] = [
  { id: ColorStrategy.ANALOGOUS, label: 'Аналогичный' },
  { id: ColorStrategy.CONTRAST, label: 'Контраст' },
  { id: ColorStrategy.MONOCHROME, label: 'Монохром' },
  { id: ColorStrategy.POLYCHROME, label: 'Полихром' },
];

const PACKAGING_OPTIONS: { id: Packaging; label: string }[] = [
  { id: Packaging.KRAFT, label: 'Крафт' },
  { id: Packaging.CANVAS, label: 'Холст' },
  { id: Packaging.HAT_BOX, label: 'Коробка' },
  { id: Packaging.BASKET, label: 'Корзина' },
  { id: Packaging.WOOD_BOX, label: 'Деревянный ящик' },
  { id: Packaging.FILM, label: 'Плёнка' },
];

const REGION_OPTIONS: { id: Region; label: string }[] = [
  { id: Region.RUSSIA, label: 'Россия' },
  { id: Region.FRANCE, label: 'Франция' },
  { id: Region.JAPAN, label: 'Япония' },
  { id: Region.NETHERLANDS, label: 'Нидерланды' },
  { id: Region.MEXICO, label: 'Мексика' },
  { id: Region.UAE, label: 'ОАЭ' },
  { id: Region.USA, label: 'США' },
];

const LANG_OPTIONS: { id: Language; label: string }[] = [
  { id: Language.RUSSIAN, label: 'Русский' },
  { id: Language.ENGLISH, label: 'English' },
  { id: Language.FRENCH, label: 'Français' },
  { id: Language.SPANISH, label: 'Español' },
  { id: Language.GERMAN, label: 'Deutsch' },
];

export const SenderView: React.FC<SenderViewProps> = ({
  onBouquetCreated,
  inputText,
  setInputText,
  lang,
}) => {
  const isRu = lang === Language.RUSSIAN;
  const [mode, setMode] = useState<MessageMode>(MessageMode.ROMANTIC);
  const [assembly, setAssembly] = useState<AssemblyStyle>(AssemblyStyle.CLASSIC_ROUND);
  const [colorStrategy, setColorStrategy] = useState<ColorStrategy>(ColorStrategy.ANALOGOUS);
  const [packaging, setPackaging] = useState<Packaging>(Packaging.KRAFT);
  const [transMode, setTransMode] = useState<TranslationMode>(() =>
    getRecommendedModeForText(analyzeTextMetrics(inputText))
  );
  const [connotationMode, setConnotationMode] = useState<ConnotationMode>(ConnotationMode.CLASSICAL);
  const [definitionStyle, setDefinitionStyle] = useState<DefinitionStyle>(DefinitionStyle.LITERARY);
  const [customConnotations, setCustomConnotations] = useState('');
  const [region, setRegion] = useState<Region>(Region.RUSSIA);
  const [bouquetLang, setBouquetLang] = useState<Language>(lang);
  const [quantityIdx, setQuantityIdx] = useState<number>(() => {
    const initialMetrics = analyzeTextMetrics(inputText);
    if (initialMetrics.letters === 0) return 2;
    const initialMode = getRecommendedModeForText(initialMetrics);
    return getQuantityIdxForStems(getStemsForMode(initialMetrics, initialMode));
  });
  const [autoMode, setAutoMode] = useState<boolean>(true);
  const [autoVolume, setAutoVolume] = useState<boolean>(true);
  const [targetParity, setTargetParity] = useState<'odd' | 'even'>('odd');
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const metrics = useMemo(() => analyzeTextMetrics(inputText), [inputText]);
  const wordCount = metrics.words;

  const requiredStemsByMode = useMemo(
    () => ({
      [TranslationMode.LETTERS]: getStemsForMode(metrics, TranslationMode.LETTERS),
      [TranslationMode.SYLLABLES]: getStemsForMode(metrics, TranslationMode.SYLLABLES),
      [TranslationMode.WORDS]: getStemsForMode(metrics, TranslationMode.WORDS),
      [TranslationMode.METAPHORS]: getStemsForMode(metrics, TranslationMode.METAPHORS),
    }),
    [metrics]
  );

  const activeRequiredStems = requiredStemsByMode[transMode];
  const currentMaxStems = QUANTITY_LEVELS[quantityIdx].value;
  const recommendedMode = useMemo(() => getRecommendedModeForText(metrics), [metrics]);
  const overflowsCurrentVolume = metrics.letters > 0 && activeRequiredStems > currentMaxStems;
  const overflowsMaxVolume =
    metrics.letters > 0 &&
    transMode !== TranslationMode.METAPHORS &&
    activeRequiredStems > MAX_BOUQUET_STEMS;

  // Base stem count from text/mode, then +1 flower if needed to match chosen parity
  const baseStemCount = useMemo(() => {
    if (metrics.letters === 0) return currentMaxStems;
    if (transMode === TranslationMode.METAPHORS) {
      return currentMaxStems;
    }
    return Math.min(MAX_BOUQUET_STEMS, Math.max(1, activeRequiredStems));
  }, [metrics.letters, transMode, activeRequiredStems, currentMaxStems]);

  const parityMismatch =
    targetParity === 'odd' ? baseStemCount % 2 === 0 : baseStemCount % 2 !== 0;

  const effectiveStemCount = useMemo(() => {
    if (!parityMismatch) return baseStemCount;
    return baseStemCount < MAX_BOUQUET_STEMS ? baseStemCount + 1 : baseStemCount - 1;
  }, [baseStemCount, parityMismatch]);

  const handleTextChange = (nextText: string) => {
    setInputText(nextText);
    const nextMetrics = analyzeTextMetrics(nextText);
    const nextMode = autoMode ? getRecommendedModeForText(nextMetrics) : transMode;

    if (autoMode) {
      setTransMode(nextMode);
    }

    if (nextMetrics.letters === 0) {
      if (autoVolume) setQuantityIdx(2);
      return;
    }

    const neededStems = getStemsForMode(nextMetrics, nextMode);
    if (autoVolume || nextMode !== TranslationMode.METAPHORS) {
      setQuantityIdx(getQuantityIdxForStems(neededStems));
    }
  };

  const handleTransModeChange = (nextMode: TranslationMode) => {
    setTransMode(nextMode);
    setAutoMode(false);
    if (metrics.letters > 0) {
      const neededStems = getStemsForMode(metrics, nextMode);
      setQuantityIdx(getQuantityIdxForStems(neededStems));
      setAutoVolume(true);
    }
  };

  const handleQuantityChange = (nextIdx: number) => {
    setQuantityIdx(nextIdx);
    setAutoVolume(false);
    if (metrics.letters === 0) return;

    const maxStems = QUANTITY_LEVELS[nextIdx].value;
    const neededCurrent = getStemsForMode(metrics, transMode);
    if (neededCurrent > maxStems) {
      const fittingMode = getFittingModeForVolume(metrics, maxStems);
      setTransMode(fittingMode);
      setAutoMode(fittingMode === getRecommendedModeForText(metrics));
    }
  };

  const handleEnableAutoSync = () => {
    setAutoMode(true);
    setAutoVolume(true);
    const nextMode = getRecommendedModeForText(metrics);
    setTransMode(nextMode);
    setQuantityIdx(metrics.letters > 0 ? getQuantityIdxForStems(getStemsForMode(metrics, nextMode)) : 2);
  };

  const handleTranslate = async () => {
    if (!inputText.trim()) return;
    setIsLoading(true);
    setError(null);
    try {
      const bouquet = await translateTextToBouquet(
        inputText,
        mode,
        assembly,
        transMode,
        region,
        bouquetLang,
        effectiveStemCount,
        colorStrategy,
        packaging,
        connotationMode,
        definitionStyle,
        customConnotations,
        targetParity
      );
      onBouquetCreated(bouquet);
    } catch (e: any) {
      console.error('Generation error:', e);
      setError(e?.message || 'Не удалось выполнить семантический разбор и собрать букет.');
    } finally {
      setIsLoading(false);
    }
  };

  const selectClass =
    'w-full bg-white border border-black/15 px-3.5 py-2.5 text-sm text-black focus:outline-none focus:border-black transition-colors min-h-[44px]';

  return (
    <div className="max-w-5xl mx-auto">
      <header className="pb-8 border-b border-black/10 mb-12">
        <p className="font-accent text-lg italic text-black/50 mb-2">
          {isRu ? '( Композитор посланий )' : '( Message composer )'}
        </p>
        <h2
          className="font-display text-4xl lg:text-5xl font-light uppercase tracking-[-0.02em] text-black"
          style={{ textWrap: 'balance' }}
        >
          {isRu ? 'Создать метафорический букет' : 'Compose a metaphorical bouquet'}
        </h2>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
        {/* Main Column */}
        <div className="lg:col-span-7 space-y-12">
          {/* 01. Message */}
          <section>
            <div className="flex items-baseline justify-between mb-3">
              <label
                htmlFor="message-input"
                className="font-display text-2xl font-light uppercase tracking-wide text-black"
              >
                {isRu ? '01. Текст послания' : '01. Message'}
              </label>
              <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-black/45 tabular-nums">
                {isRu ? 'основа разбора' : 'source text'}
              </span>
            </div>

            <div className="bg-white border border-black/15 p-5 focus-within:border-black transition-colors">
              <textarea
                id="message-input"
                className="w-full bg-transparent border-none focus:ring-0 outline-none resize-none h-36 text-2xl font-display font-light text-black placeholder:text-black/25 leading-snug"
                placeholder={
                  isRu
                    ? 'Напишите мысль, чувство или фразу, которую нужно зашифровать...'
                    : 'Enter the message, feeling, or phrase to encode...'
                }
                value={inputText}
                onChange={(e) => handleTextChange(e.target.value)}
                onKeyDown={(e) => {
                  if ((e.metaKey || e.ctrlKey) && e.key === 'Enter' && inputText.trim() && !isLoading) {
                    e.preventDefault();
                    handleTranslate();
                  }
                }}
              />
              <div className="pt-3 border-t border-black/10 flex items-center justify-between gap-3 font-mono text-[11px] tabular-nums text-black/45">
                <span className={wordCount > 0 ? 'text-black/70' : 'text-black/45'}>
                  {wordCount > 0
                    ? `${wordCount} ${isRu ? pluralRu(wordCount, 'слово', 'слова', 'слов') : wordCount === 1 ? 'word' : 'words'}${metrics.syllables > 0 ? ` · ${metrics.syllables} ${isRu ? pluralRu(metrics.syllables, 'слог', 'слога', 'слогов') : metrics.syllables === 1 ? 'syl.' : 'syl.'}` : ''}`
                    : isRu
                    ? 'Нет текста'
                    : 'Empty'}
                </span>
                <div className="flex items-center gap-4">
                  {inputText.length > 0 && (
                    <button
                      type="button"
                      onClick={() => handleTextChange('')}
                      className="font-mono text-[10px] uppercase tracking-[0.1em] text-black/45 hover:text-black transition-colors underline underline-offset-2"
                    >
                      {isRu ? 'Очистить' : 'Clear'}
                    </button>
                  )}
                  <span className={inputText.length > 0 ? 'text-black' : 'text-black/35'}>
                    {metrics.chars} {isRu ? 'симв.' : 'chars'}
                    {metrics.letters !== metrics.chars && metrics.letters > 0
                      ? ` · ${metrics.letters} ${isRu ? pluralRu(metrics.letters, 'буква', 'буквы', 'букв') : 'let.'}`
                      : ''}
                  </span>
                </div>
              </div>
            </div>
          </section>

          {/* 02. Connotations & Definitions */}
          <section className="space-y-7">
            <h3 className="font-display text-2xl font-light uppercase tracking-wide text-black">
              {isRu ? '02. Коннотации и дефиниции' : '02. Connotations & definitions'}
            </h3>

            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-black/45 mb-3">
                {isRu ? 'Оптика коннотаций' : 'Connotation lens'}
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {CONNOTATION_OPTIONS.map((opt) => {
                  const active = connotationMode === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setConnotationMode(opt.id)}
                      className={`p-4 text-left border transition-colors min-h-[54px] ${
                        active
                          ? 'bg-black text-white border-black'
                          : 'bg-[#f1f1f1] text-black border-black/[0.08] hover:border-black/40 hover:bg-white'
                      }`}
                    >
                      <span className="block font-display text-lg font-light uppercase leading-tight">
                        {opt.label}
                      </span>
                      <span className={`block text-xs mt-1 leading-snug ${active ? 'text-white/70' : 'text-black/55'}`}>
                        {opt.desc}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-black/45 mb-3">
                {isRu ? 'Стиль дефиниций цветов' : 'Definition style'}
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {DEFINITION_OPTIONS.map((opt) => {
                  const active = definitionStyle === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setDefinitionStyle(opt.id)}
                      className={`p-4 text-left border transition-colors min-h-[54px] ${
                        active
                          ? 'bg-[#1b1b1b] text-white border-[#1b1b1b]'
                          : 'bg-[#f1f1f1] text-black border-black/[0.08] hover:border-black/40 hover:bg-white'
                      }`}
                    >
                      <span className="block font-display text-lg font-light uppercase leading-tight">
                        {opt.label}
                      </span>
                      <span className={`block text-xs mt-1 leading-snug ${active ? 'text-white/70' : 'text-black/55'}`}>
                        {opt.desc}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label
                htmlFor="custom-connotations"
                className="block font-mono text-[10px] uppercase tracking-[0.14em] text-black/45 mb-2"
              >
                {isRu ? 'Уточнения по оттенкам смысла (необязательно)' : 'Custom nuance notes (optional)'}
              </label>
              <input
                id="custom-connotations"
                type="text"
                value={customConnotations}
                onChange={(e) => setCustomConnotations(e.target.value)}
                placeholder={
                  isRu
                    ? 'Например: без мрачных ассоциаций, акцент на спокойной надежде'
                    : 'E.g. avoid somber symbols, emphasize quiet hope'
                }
                className="w-full bg-white border border-black/15 px-3.5 py-3 text-sm text-black placeholder:text-black/30 focus:outline-none focus:border-black transition-colors min-h-[44px]"
              />
            </div>
          </section>
        </div>

        {/* Right Column */}
        <aside className="lg:col-span-5 lg:border-l lg:border-black/10 lg:pl-10 space-y-6">
          <h3 className="font-display text-2xl font-light uppercase tracking-wide text-black">
            {isRu ? '03. Параметры букета' : '03. Composition'}
          </h3>

          <div className="pb-5 border-b border-black/10 space-y-3">
            <div className="flex items-baseline justify-between gap-2">
              <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-black/45">
                {isRu ? 'Объём композиции' : 'Stem count'}
              </span>
              <span className="font-mono text-xs tabular-nums text-black text-right">
                {QUANTITY_LEVELS[quantityIdx].label} ·{' '}
                {metrics.letters > 0 && transMode !== TranslationMode.METAPHORS
                  ? `${effectiveStemCount} шт.`
                  : parityMismatch
                  ? `${effectiveStemCount} шт.`
                  : `${QUANTITY_LEVELS[quantityIdx].range} шт.`}
              </span>
            </div>
            <input
              type="range"
              min="0"
              max={QUANTITY_LEVELS.length - 1}
              step="1"
              value={quantityIdx}
              onChange={(e) => handleQuantityChange(parseInt(e.target.value, 10))}
              className="w-full archive-range"
              aria-label="Количество стеблей"
            />
            <div className="flex items-center justify-between gap-3 pt-1">
              <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-black/45">
                {isRu ? 'Счёт бутонов' : 'Bloom parity'}
              </span>
              <div
                className="inline-flex border border-black/15"
                role="group"
                aria-label={isRu ? 'Чётность количества цветов' : 'Flower count parity'}
              >
                <button
                  type="button"
                  onClick={() => setTargetParity('odd')}
                  aria-pressed={targetParity === 'odd'}
                  className={`px-3.5 py-1.5 font-mono text-[10px] uppercase tracking-[0.12em] transition-colors min-h-[34px] ${
                    targetParity === 'odd'
                      ? 'bg-black text-white'
                      : 'bg-white text-black/60 hover:text-black'
                  }`}
                >
                  {isRu ? 'Нечёт' : 'Odd'}
                </button>
                <button
                  type="button"
                  onClick={() => setTargetParity('even')}
                  aria-pressed={targetParity === 'even'}
                  className={`px-3.5 py-1.5 font-mono text-[10px] uppercase tracking-[0.12em] border-l border-black/15 transition-colors min-h-[34px] ${
                    targetParity === 'even'
                      ? 'bg-black text-white'
                      : 'bg-white text-black/60 hover:text-black'
                  }`}
                >
                  {isRu ? 'Чёт' : 'Even'}
                </button>
              </div>
            </div>
            <div className="flex items-start justify-between gap-3">
              <p className="font-mono text-[10px] tracking-[0.04em] text-black/45 leading-relaxed">
                {metrics.letters === 0
                  ? isRu
                    ? 'Счёт по крупным бутонам (без учёта зелени).'
                    : 'Counted by main blooms (excluding foliage).'
                  : overflowsMaxVolume
                  ? isRu
                    ? `Нужно ${activeRequiredStems} стебл. — лимит ${MAX_BOUQUET_STEMS}. Переключитесь на «Метафоры».`
                    : `Needs ${activeRequiredStems} stems (limit ${MAX_BOUQUET_STEMS}). Switch to Metaphors.`
                  : transMode === TranslationMode.LETTERS
                  ? isRu
                    ? `1 цветок на символ: ${metrics.letters} ${pluralRu(metrics.letters, 'буква', 'буквы', 'букв')}${parityMismatch ? ` (+1 цветок → ${effectiveStemCount})` : ` → ${effectiveStemCount}`}.`
                    : `1 bloom per letter: ${metrics.letters} letters${parityMismatch ? ` (+1 bloom → ${effectiveStemCount})` : ` → ${effectiveStemCount}`}.`
                  : transMode === TranslationMode.SYLLABLES
                  ? isRu
                    ? `По слогам: ${metrics.syllables} ${pluralRu(metrics.syllables, 'слог', 'слога', 'слогов')}${parityMismatch ? ` (+1 цветок → ${effectiveStemCount})` : ` → ${effectiveStemCount}`}.`
                    : `By syllables: ${metrics.syllables}${parityMismatch ? ` (+1 bloom → ${effectiveStemCount})` : ` → ${effectiveStemCount}`}.`
                  : transMode === TranslationMode.WORDS
                  ? isRu
                    ? `По словам: ${metrics.words} ${pluralRu(metrics.words, 'слово', 'слова', 'слов')}${parityMismatch ? ` (+1 цветок → ${effectiveStemCount})` : ` → ${effectiveStemCount}`}.`
                    : `By words: ${metrics.words}${parityMismatch ? ` (+1 bloom → ${effectiveStemCount})` : ` → ${effectiveStemCount}`}.`
                  : isRu
                  ? `Смысловое сжатие для ${metrics.words} ${pluralRu(metrics.words, 'слова', 'слов', 'слов')}${parityMismatch ? ` (+1 цветок → ${effectiveStemCount})` : ''}.`
                  : `Semantic compression for ${metrics.words} words${parityMismatch ? ` (+1 bloom → ${effectiveStemCount})` : ''}.`}
              </p>
              {(!autoMode || !autoVolume) && (
                <button
                  type="button"
                  onClick={handleEnableAutoSync}
                  className="shrink-0 font-mono text-[10px] uppercase tracking-[0.1em] text-black/55 hover:text-black underline underline-offset-2"
                >
                  {isRu ? 'Авто' : 'Auto'}
                </button>
              )}
            </div>
            {overflowsCurrentVolume && !overflowsMaxVolume && (
              <p className="font-mono text-[10px] tracking-[0.04em] text-[#8F2D2D]">
                {isRu
                  ? `Для этого режима нужно минимум ${activeRequiredStems} шт.`
                  : `This mode needs at least ${activeRequiredStems} stems.`}
              </p>
            )}
          </div>

          <div className="space-y-4">
            <div>
              <div className="flex items-baseline justify-between gap-2 mb-1.5">
                <label className="block font-mono text-[10px] uppercase tracking-[0.14em] text-black/45">
                  {isRu ? 'Принцип кодирования' : 'Encoding mode'}
                </label>
                {metrics.letters > 0 && (
                  <span className="font-mono text-[9px] uppercase tracking-[0.1em] text-black/40">
                    {autoMode ? (isRu ? 'автоподбор' : 'auto') : isRu ? 'вручную' : 'manual'}
                  </span>
                )}
              </div>
              <select
                value={transMode}
                onChange={(e) => handleTransModeChange(e.target.value as TranslationMode)}
                className={selectClass}
              >
                {TRANSLATION_OPTIONS.map((o) => {
                  const needed = requiredStemsByMode[o.id];
                  const overMax =
                    metrics.letters > 0 &&
                    o.id !== TranslationMode.METAPHORS &&
                    needed > MAX_BOUQUET_STEMS;
                  const suffix =
                    metrics.letters > 0
                      ? o.id === TranslationMode.METAPHORS
                        ? o.id === recommendedMode
                          ? isRu
                            ? ' · рек.'
                            : ' · rec.'
                          : ''
                        : overMax
                        ? isRu
                          ? ` (${needed} шт. — превышен лимит)`
                          : ` (${needed} stems — over limit)`
                        : ` (${needed} шт.${o.id === recommendedMode ? (isRu ? ', рек.' : ', rec.') : ''})`
                      : '';
                  return (
                    <option key={o.id} value={o.id}>
                      {o.label}
                      {suffix}
                    </option>
                  );
                })}
              </select>
            </div>

            <div>
              <label className="block font-mono text-[10px] uppercase tracking-[0.14em] text-black/45 mb-1.5">
                {isRu ? 'Тон обращения' : 'Message tone'}
              </label>
              <select
                value={mode}
                onChange={(e) => setMode(e.target.value as MessageMode)}
                className={selectClass}
              >
                {MODE_OPTIONS.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.label}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={() => setShowAdvanced(!showAdvanced)}
              className="w-full py-3 flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.12em] text-black/55 hover:text-black border-b border-black/10 transition-colors"
            >
              <span>{isRu ? 'Форма, палитра, упаковка и регион' : 'Form, palette, packaging & region'}</span>
              {showAdvanced ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
            </button>

            {showAdvanced && (
              <div className="space-y-4 pt-1 page-enter">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-mono text-[10px] uppercase tracking-[0.12em] text-black/45 mb-1.5">
                      {isRu ? 'Форма' : 'Form'}
                    </label>
                    <select
                      value={assembly}
                      onChange={(e) => setAssembly(e.target.value as AssemblyStyle)}
                      className={selectClass}
                    >
                      {ASSEMBLY_OPTIONS.map((o) => (
                        <option key={o.id} value={o.id}>
                          {o.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block font-mono text-[10px] uppercase tracking-[0.12em] text-black/45 mb-1.5">
                      {isRu ? 'Колорит' : 'Palette'}
                    </label>
                    <select
                      value={colorStrategy}
                      onChange={(e) => setColorStrategy(e.target.value as ColorStrategy)}
                      className={selectClass}
                    >
                      {COLOR_OPTIONS.map((o) => (
                        <option key={o.id} value={o.id}>
                          {o.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-mono text-[10px] uppercase tracking-[0.12em] text-black/45 mb-1.5">
                      {isRu ? 'Упаковка' : 'Wrap'}
                    </label>
                    <select
                      value={packaging}
                      onChange={(e) => setPackaging(e.target.value as Packaging)}
                      className={selectClass}
                    >
                      {PACKAGING_OPTIONS.map((o) => (
                        <option key={o.id} value={o.id}>
                          {o.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block font-mono text-[10px] uppercase tracking-[0.12em] text-black/45 mb-1.5">
                      {isRu ? 'Регион' : 'Region'}
                    </label>
                    <select
                      value={region}
                      onChange={(e) => setRegion(e.target.value as Region)}
                      className={selectClass}
                    >
                      {REGION_OPTIONS.map((o) => (
                        <option key={o.id} value={o.id}>
                          {o.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block font-mono text-[10px] uppercase tracking-[0.12em] text-black/45 mb-1.5">
                    {isRu ? 'Язык описания' : 'Output language'}
                  </label>
                  <select
                    value={bouquetLang}
                    onChange={(e) => setBouquetLang(e.target.value as Language)}
                    className={selectClass}
                  >
                    {LANG_OPTIONS.map((o) => (
                      <option key={o.id} value={o.id}>
                        {o.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            )}
          </div>

          <div className="pt-4">
            <button
              type="button"
              onClick={handleTranslate}
              disabled={isLoading || !inputText.trim()}
              className="group w-full bg-black hover:bg-[#1b1b1b] text-white py-4 px-6 font-mono text-[11px] uppercase tracking-[0.14em] transition-colors disabled:opacity-30 flex items-center justify-center gap-3 min-h-[54px]"
            >
              {isLoading ? (
                <>
                  <Loader2 className="animate-spin" size={16} />
                  <span>{isRu ? 'Разбор смыслов...' : 'Analyzing...'}</span>
                </>
              ) : (
                <>
                  <span>{isRu ? 'Собрать букет по смыслу' : 'Compose bouquet'}</span>
                  <ArrowRight size={16} strokeWidth={1.5} className="transition-transform group-hover:translate-x-1" />
                </>
              )}
            </button>
          </div>

          {error && (
            <div className="p-4 border border-black/30 bg-[#f1f1f1] flex items-start gap-2.5 text-sm text-black">
              <AlertCircle size={16} className="shrink-0 mt-0.5 text-[#8F2D2D]" />
              <p className="leading-snug">{error}</p>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
};
