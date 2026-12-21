import React, { useState, useEffect } from 'react';
import {
  Bouquet,
  AssemblyStyle,
  ColorStrategy,
  Packaging,
  Language,
  Region,
} from '../types';
import {
  generateReadyBouquets,
  ShowcasePurpose,
  ShowcaseMood,
  ShowcaseColorStrategy,
  ShowcaseAssembly,
} from '../services/geminiService';
import {
  getTBankConfig,
  initTBankPayment,
  checkTBankPaymentStatus,
  TBankConfig,
} from '../services/paymentService';
import {
  X,
  Loader2,
  AlertCircle,
  Copy,
  Check,
  ArrowRight,
  ExternalLink,
  CreditCard,
  Layers,
  Minus,
  Plus,
  Trash2,
} from 'lucide-react';

interface ReadyBouquetsPanelProps {
  inventory: string;
  onInventoryChange?: (next: string) => void;
  onOpenBouquet: (bouquet: Bouquet) => void;
  onClose?: () => void;
  lang?: Language;
  region?: Region;
}

const STORAGE_KEY = 'floracode_ready_bouquets_v1';
const DEFAULT_UNIT_PRICE_RUB = 100;
const DEFAULT_FREE_LIMIT = 5;
const MIN_COUNT = 1;
const MAX_COUNT = 10;

const SAMPLE_INVENTORY =
  'Белая роза 9 шт, ярко-розовая кустовая роза 6 веток, жёлтый или оранжевый тюльпан 7 шт, альстромерия коралловая 5 шт, эустома кремовая 5 шт, хризантема сантини зелёная 3 ветки, эвкалипт цинерея, фисташка';

const PURPOSE_OPTIONS: { id: ShowcasePurpose; label: string; hint: string }[] = [
  { id: 'showcase', label: 'Витрина', hint: 'Яркие, заметные с первого взгляда' },
  { id: 'morning', label: 'На утро', hint: 'Свежие, живые к открытию салона' },
  { id: 'express', label: 'Экспресс', hint: 'Компактные букеты «забери сейчас»' },
];

const MOOD_OPTIONS: { id: ShowcaseMood; label: string }[] = [
  { id: 'ANY', label: 'Любое' },
  { id: 'ROMANTIC', label: 'Нежное / романтика' },
  { id: 'FRIENDLY', label: 'Дружеское / яркое' },
  { id: 'FAMILY', label: 'Тёплое семейное' },
  { id: 'CORPORATE', label: 'Деловое' },
];

const COLOR_OPTIONS: { id: ShowcaseColorStrategy; label: string }[] = [
  { id: 'POLYCHROME', label: 'Яркий (полихром)' },
  { id: 'CONTRAST', label: 'Контрастный' },
  { id: 'ANALOGOUS', label: 'Мягкий (аналогичный)' },
  { id: 'MONOCHROME', label: 'Монохром' },
  { id: 'ANY', label: 'По остаткам' },
];

const ASSEMBLY_OPTIONS: { id: ShowcaseAssembly; label: string }[] = [
  { id: 'ANY', label: 'Любая форма' },
  { id: 'CLASSIC_ROUND', label: 'Классический круг' },
  { id: 'ASYMMETRIC', label: 'Асимметричный' },
  { id: 'LINEAR', label: 'Линейный' },
  { id: 'CASCADE', label: 'Каскадный' },
  { id: 'FRAME', label: 'Каркасный' },
];

const ASSEMBLY_LABELS: Record<AssemblyStyle, string> = {
  [AssemblyStyle.CLASSIC_ROUND]: 'Классический круг',
  [AssemblyStyle.ASYMMETRIC]: 'Асимметричный',
  [AssemblyStyle.LINEAR]: 'Линейный',
  [AssemblyStyle.CASCADE]: 'Каскадный',
  [AssemblyStyle.FRAME]: 'Каркасный',
};

const COLOR_LABELS: Record<ColorStrategy, string> = {
  [ColorStrategy.ANALOGOUS]: 'Аналогичная',
  [ColorStrategy.CONTRAST]: 'Контрастная',
  [ColorStrategy.MONOCHROME]: 'Монохромная',
  [ColorStrategy.POLYCHROME]: 'Полихромная',
};

const PACKAGING_LABELS: Record<Packaging, string> = {
  [Packaging.FILM]: 'Плёнка',
  [Packaging.KRAFT]: 'Крафт-бумага',
  [Packaging.CANVAS]: 'Холст / лён',
  [Packaging.HAT_BOX]: 'Шляпная коробка',
  [Packaging.BASKET]: 'Корзина',
  [Packaging.WOOD_BOX]: 'Деревянный ящик',
};

function readSavedBatch(): { bouquets: Bouquet[]; leftoverSummary: string } {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { bouquets: [], leftoverSummary: '' };
    const parsed = JSON.parse(raw);
    return {
      bouquets: Array.isArray(parsed?.bouquets) ? parsed.bouquets : [],
      leftoverSummary: typeof parsed?.leftoverSummary === 'string' ? parsed.leftoverSummary : '',
    };
  } catch {
    return { bouquets: [], leftoverSummary: '' };
  }
}

function formatTechCardText(b: Bouquet, index: number): string {
  const title = b.showcaseTitle || `Букет №${index + 1}`;
  const stems = b.components.reduce((sum, c) => sum + (Number(c.quantity) || 0), 0);
  const lines = [
    `${index + 1}. ${title} (${stems} цв., без эскиза)`,
    `Карточка: «${b.originalMessage}»`,
    ...(b.showcasePitch ? [`Подача: ${b.showcasePitch}`] : []),
    '',
    'Состав:',
    ...b.components.map((c) => `- ${c.flowerType} (${c.color}) — ${c.quantity} шт. · ${c.meaning}`),
  ];
  if (b.greenery?.length) lines.push(`Зелень: ${b.greenery.join(', ')}`);
  if (b.punctuation?.length) lines.push(`Акценты: ${b.punctuation.join(', ')}`);
  lines.push(
    `Сборка: ${ASSEMBLY_LABELS[b.assemblyStyle] || b.assemblyStyle} · ${PACKAGING_LABELS[b.packaging] || b.packaging}`
  );
  if (b.totalPriceEstimate > 0) {
    lines.push(`Ориентир цены на витрине: ~${b.totalPriceEstimate} ₽`);
  }
  return lines.join('\n');
}

export const ReadyBouquetsPanel: React.FC<ReadyBouquetsPanelProps> = ({
  inventory,
  onInventoryChange,
  onOpenBouquet,
  onClose,
  lang = Language.RUSSIAN,
  region = Region.RUSSIA,
}) => {
  const [localInventory, setLocalInventory] = useState(inventory);
  const [count, setCount] = useState(3);
  const [purpose, setPurpose] = useState<ShowcasePurpose>('morning');
  const [mood, setMood] = useState<ShowcaseMood>('ANY');
  const [colorStrategy, setColorStrategy] = useState<ShowcaseColorStrategy>('POLYCHROME');
  const [assemblyStyle, setAssemblyStyle] = useState<ShowcaseAssembly>('ANY');
  const [targetParity, setTargetParity] = useState<'odd' | 'even'>('odd');
  const [payerEmail, setPayerEmail] = useState('');

  const [tbankConfig, setTbankConfig] = useState<TBankConfig | null>(null);
  const [freeLimit, setFreeLimit] = useState(DEFAULT_FREE_LIMIT);
  const [freeRemaining, setFreeRemaining] = useState(DEFAULT_FREE_LIMIT);
  const [phase, setPhase] = useState<'idle' | 'paying' | 'awaiting' | 'generating'>('idle');
  const [paymentId, setPaymentId] = useState<string | null>(null);
  const [paymentUrl, setPaymentUrl] = useState<string | null>(null);
  const [bankStateLabel, setBankStateLabel] = useState('');
  const [error, setError] = useState<string | null>(null);

  const [results, setResults] = useState<Bouquet[]>(() => readSavedBatch().bouquets);
  const [leftoverSummary, setLeftoverSummary] = useState<string>(() => readSavedBatch().leftoverSummary);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    setLocalInventory(inventory);
  }, [inventory]);

  useEffect(() => {
    let active = true;
    getTBankConfig()
      .then((cfg) => {
        if (!active) return;
        setTbankConfig(cfg);
        if (typeof cfg.freeReadyLimit === 'number') setFreeLimit(cfg.freeReadyLimit);
        if (typeof cfg.freeReadyRemaining === 'number') setFreeRemaining(cfg.freeReadyRemaining);
      })
      .catch(() => {
        if (active) {
          setTbankConfig({
            configured: false,
            isTestMode: false,
            amountRub: 100,
            readyBouquetAmountRub: DEFAULT_UNIT_PRICE_RUB,
            freeReadyLimit: DEFAULT_FREE_LIMIT,
            freeReadyRemaining: DEFAULT_FREE_LIMIT,
          });
        }
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ bouquets: results, leftoverSummary })
      );
    } catch {
      // ignore storage errors
    }
  }, [results, leftoverSummary]);

  const unitPriceRub = tbankConfig?.readyBouquetAmountRub ?? DEFAULT_UNIT_PRICE_RUB;
  const freeApplied = Math.min(count, freeRemaining);
  const paidCount = Math.max(0, count - freeApplied);
  const totalPriceRub = unitPriceRub * paidCount;

  const runGeneration = async (paidPaymentId?: string) => {
    setPhase('generating');
    setError(null);
    try {
      const data = await generateReadyBouquets({
        inventory: localInventory.trim(),
        count,
        purpose,
        mood,
        colorStrategy,
        assemblyStyle,
        targetParity,
        language: lang,
        region,
        paymentId: paidPaymentId,
      });
      setResults(data.bouquets || []);
      setLeftoverSummary(data.leftoverSummary || '');
      if (typeof data.freeReadyLimit === 'number') setFreeLimit(data.freeReadyLimit);
      if (typeof data.freeReadyRemaining === 'number') setFreeRemaining(data.freeReadyRemaining);
      setPaymentId(null);
      setPaymentUrl(null);
      setBankStateLabel('');
      onInventoryChange?.(localInventory);
    } catch (e: any) {
      setError(e?.message || 'Не удалось собрать готовые букеты.');
    } finally {
      setPhase('idle');
    }
  };

  useEffect(() => {
    if (phase !== 'awaiting' || !paymentId) return;
    const timer = setInterval(async () => {
      try {
        const res = await checkTBankPaymentStatus(paymentId);
        if (res.success && res.status) {
          setBankStateLabel(res.status);
          if (res.paid) {
            clearInterval(timer);
            await runGeneration(paymentId);
          } else if (
            res.status === 'REJECTED' ||
            res.status === 'CANCELED' ||
            res.status === 'DEADLINE_EXPIRED'
          ) {
            setError('Платёж отклонён или отменён. Попробуйте создать новую ссылку.');
            setPaymentId(null);
            setPaymentUrl(null);
            setPhase('idle');
          }
        }
      } catch {
        // retry on next interval
      }
    }, 4000);
    return () => clearInterval(timer);
  }, [phase, paymentId]);

  const handleInventoryEdit = (val: string) => {
    setLocalInventory(val);
    onInventoryChange?.(val);
  };

  const handlePayAndGenerate = async () => {
    setError(null);
    if (!localInventory.trim()) {
      setError('Сначала укажите остатки цветов и зелени.');
      return;
    }
    const trimmedEmail = payerEmail.trim();
    if (trimmedEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError('Проверьте адрес электронной почты для чека.');
      return;
    }

    setPhase('paying');
    try {
      const res = await initTBankPayment({
        bouquetId: `batch-${Date.now().toString().slice(-6)}`,
        product: 'ready_bouquet',
        quantity: count,
        email: trimmedEmail || undefined,
      });
      if (res.success && res.paymentId && res.paymentUrl) {
        setPaymentId(res.paymentId);
        setPaymentUrl(res.paymentUrl);
        setBankStateLabel(res.status || 'NEW');
        setPhase('awaiting');
      } else if (res.freeCovered) {
        await runGeneration();
      } else {
        setError(res.error || 'Не удалось создать платёж в Т-Банке.');
        setPhase('idle');
      }
    } catch (e: any) {
      setError(e?.message || 'Ошибка соединения с сервером оплаты.');
      setPhase('idle');
    }
  };

  const handleManualStatusCheck = async () => {
    if (!paymentId) return;
    setError(null);
    try {
      const res = await checkTBankPaymentStatus(paymentId);
      if (res.success && res.status) {
        setBankStateLabel(res.status);
        if (res.paid) {
          await runGeneration(paymentId);
        } else {
          setError(`Ожидаем подтверждение оплаты (статус: ${res.status}).`);
        }
      } else {
        setError(res.error || 'Не удалось проверить статус платежа.');
      }
    } catch (e: any) {
      setError(e?.message || 'Ошибка при проверке статуса.');
    }
  };

  const handleCopyCard = async (b: Bouquet, idx: number) => {
    try {
      await navigator.clipboard.writeText(formatTechCardText(b, idx));
      setCopiedId(b.id);
      setTimeout(() => setCopiedId((prev) => (prev === b.id ? null : prev)), 2000);
    } catch {
      setError('Не удалось скопировать техкарту.');
    }
  };

  const itemsCount = localInventory.trim()
    ? localInventory.trim().split(/[\n,]+/).filter(Boolean).length
    : 0;

  return (
    <section className="bg-white border border-black/15 p-6 lg:p-7 space-y-6 page-enter">
      {/* Header */}
      <div className="flex items-start justify-between gap-4 border-b border-black/10 pb-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 mb-1">
            <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-black/45 inline-flex items-center gap-1.5">
              <Layers size={12} />
              Утро и витрина
            </span>
            <span aria-hidden="true" className="text-black/25">·</span>
            <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-black tabular-nums">
              Бесплатно: {freeRemaining} из {freeLimit} техкарт · далее {unitPriceRub} ₽ (~1 цветок)
            </span>
          </div>
          <h2 className="font-display text-2xl lg:text-3xl font-light uppercase tracking-[-0.015em] text-black">
            Собрать готовые букеты
          </h2>
          <p className="text-xs text-black/55 mt-1 leading-relaxed max-w-2xl">
            Яркие, выразительные букеты из остатков с простыми и милыми посланиями — без ИИ-эскиза. Первые {freeLimit} техкарт бесплатно, далее по {unitPriceRub} ₽ за букет (~1 цветок).
          </p>
        </div>

        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="p-2 text-black/50 hover:text-black shrink-0"
            aria-label="Закрыть панель готовых букетов"
          >
            <X size={18} />
          </button>
        )}
      </div>

      {/* Leftovers input */}
      <div className="space-y-2">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <label
            htmlFor="ready-bouquets-inventory"
            className="font-mono text-[10px] uppercase tracking-[0.12em] text-black/45"
          >
            Остатки цветов и зелени
          </label>
          <div className="flex items-center gap-3">
            {!localInventory.trim() && (
              <button
                type="button"
                onClick={() => handleInventoryEdit(SAMPLE_INVENTORY)}
                className="font-mono text-[10px] uppercase tracking-[0.1em] text-black/60 hover:text-black underline underline-offset-2"
              >
                Подставить пример
              </button>
            )}
            <span className="font-mono text-[10px] text-black/45 tabular-nums">
              {itemsCount} поз.
            </span>
          </div>
        </div>
        <textarea
          id="ready-bouquets-inventory"
          value={localInventory}
          onChange={(e) => handleInventoryEdit(e.target.value)}
          disabled={phase !== 'idle'}
          placeholder="Перечислите, что осталось и примерно сколько: белая роза 9 шт, кустовая роза 6 веток, альстромерия 5 шт, эустома, эвкалипт..."
          className="w-full bg-[#fafafa] border border-black/15 p-3.5 text-sm text-black placeholder:text-black/30 focus:outline-none focus:border-black min-h-[96px] leading-relaxed disabled:opacity-60"
        />
      </div>

      {/* Settings row */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-5 pt-1">
        {/* Purpose */}
        <div className="md:col-span-5">
          <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-black/45 block mb-2">
            Назначение
          </span>
          <div className="grid grid-cols-3 border border-black/15" role="group" aria-label="Назначение букетов">
            {PURPOSE_OPTIONS.map((opt, i) => (
              <button
                key={opt.id}
                type="button"
                disabled={phase !== 'idle'}
                onClick={() => setPurpose(opt.id)}
                aria-pressed={purpose === opt.id}
                className={`px-2.5 py-2.5 font-mono text-[10px] uppercase tracking-[0.08em] transition-colors min-h-[42px] ${
                  i > 0 ? 'border-l border-black/15' : ''
                } ${
                  purpose === opt.id
                    ? 'bg-black text-white'
                    : 'bg-[#fafafa] text-black/60 hover:text-black'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
          <p className="text-[11px] text-black/45 mt-1.5">
            {PURPOSE_OPTIONS.find((p) => p.id === purpose)?.hint}
          </p>
        </div>

        {/* Count stepper */}
        <div className="md:col-span-4">
          <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-black/45 block mb-2">
            Количество букетов
          </span>
          <div className="flex items-center gap-2">
            <div className="inline-flex items-center border border-black/15 bg-[#fafafa]">
              <button
                type="button"
                disabled={phase !== 'idle' || count <= MIN_COUNT}
                onClick={() => setCount((c) => Math.max(MIN_COUNT, c - 1))}
                className="w-10 h-[42px] flex items-center justify-center text-black hover:bg-[#f1f1f1] disabled:opacity-30 transition-colors"
                aria-label="Меньше букетов"
              >
                <Minus size={14} />
              </button>
              <span className="w-10 text-center font-mono text-sm text-black tabular-nums">
                {count}
              </span>
              <button
                type="button"
                disabled={phase !== 'idle' || count >= MAX_COUNT}
                onClick={() => setCount((c) => Math.min(MAX_COUNT, c + 1))}
                className="w-10 h-[42px] flex items-center justify-center text-black hover:bg-[#f1f1f1] disabled:opacity-30 transition-colors"
                aria-label="Больше букетов"
              >
                <Plus size={14} />
              </button>
            </div>

            <div className="inline-flex border border-black/15" role="group" aria-label="Быстрый выбор количества">
              {[1, 3, 5].map((preset, i) => (
                <button
                  key={preset}
                  type="button"
                  disabled={phase !== 'idle'}
                  onClick={() => setCount(preset)}
                  className={`w-9 h-[42px] font-mono text-[11px] tabular-nums transition-colors ${
                    i > 0 ? 'border-l border-black/15' : ''
                  } ${
                    count === preset
                      ? 'bg-black text-white'
                      : 'bg-[#fafafa] text-black/60 hover:text-black'
                  }`}
                >
                  {preset}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Parity */}
        <div className="md:col-span-3">
          <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-black/45 block mb-2">
            Чётность бутонов
          </span>
          <div className="grid grid-cols-2 border border-black/15" role="group" aria-label="Чётность бутонов">
            <button
              type="button"
              disabled={phase !== 'idle'}
              onClick={() => setTargetParity('odd')}
              aria-pressed={targetParity === 'odd'}
              className={`py-2.5 font-mono text-[10px] uppercase tracking-[0.1em] transition-colors min-h-[42px] ${
                targetParity === 'odd'
                  ? 'bg-black text-white'
                  : 'bg-[#fafafa] text-black/60 hover:text-black'
              }`}
            >
              Нечёт
            </button>
            <button
              type="button"
              disabled={phase !== 'idle'}
              onClick={() => setTargetParity('even')}
              aria-pressed={targetParity === 'even'}
              className={`py-2.5 font-mono text-[10px] uppercase tracking-[0.1em] border-l border-black/15 transition-colors min-h-[42px] ${
                targetParity === 'even'
                  ? 'bg-black text-white'
                  : 'bg-[#fafafa] text-black/60 hover:text-black'
              }`}
            >
              Чёт
            </button>
          </div>
        </div>
      </div>

      {/* Extra composition settings */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div>
          <label
            htmlFor="ready-mood"
            className="font-mono text-[10px] uppercase tracking-[0.12em] text-black/45 block mb-1.5"
          >
            Настроение посланий
          </label>
          <select
            id="ready-mood"
            disabled={phase !== 'idle'}
            value={mood}
            onChange={(e) => setMood(e.target.value as ShowcaseMood)}
            className="w-full bg-[#fafafa] border border-black/15 px-3 py-2.5 text-sm text-black focus:outline-none focus:border-black min-h-[42px] disabled:opacity-60"
          >
            {MOOD_OPTIONS.map((o) => (
              <option key={o.id} value={o.id}>
                {o.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="ready-color"
            className="font-mono text-[10px] uppercase tracking-[0.12em] text-black/45 block mb-1.5"
          >
            Колорит
          </label>
          <select
            id="ready-color"
            disabled={phase !== 'idle'}
            value={colorStrategy}
            onChange={(e) => setColorStrategy(e.target.value as ShowcaseColorStrategy)}
            className="w-full bg-[#fafafa] border border-black/15 px-3 py-2.5 text-sm text-black focus:outline-none focus:border-black min-h-[42px] disabled:opacity-60"
          >
            {COLOR_OPTIONS.map((o) => (
              <option key={o.id} value={o.id}>
                {o.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="ready-assembly"
            className="font-mono text-[10px] uppercase tracking-[0.12em] text-black/45 block mb-1.5"
          >
            Форма сборки
          </label>
          <select
            id="ready-assembly"
            disabled={phase !== 'idle'}
            value={assemblyStyle}
            onChange={(e) => setAssemblyStyle(e.target.value as ShowcaseAssembly)}
            className="w-full bg-[#fafafa] border border-black/15 px-3 py-2.5 text-sm text-black focus:outline-none focus:border-black min-h-[42px] disabled:opacity-60"
          >
            {ASSEMBLY_OPTIONS.map((o) => (
              <option key={o.id} value={o.id}>
                {o.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Pricing & Payment action bar */}
      <div className="border-t border-black/10 pt-5 space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-3 bg-[#f1f1f1] border border-black/[0.08] px-4 py-3.5">
          <div>
            <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-black/50 block">
              {paidCount === 0
                ? 'В рамках бесплатного лимита (5 техкарт)'
                : `Сверх лимита · ~1 цветок за букет`}
            </span>
            <span className="text-xs text-black/70 tabular-nums">
              {paidCount === 0
                ? `Спишется ${freeApplied} из ${freeRemaining} бесплатных техкарт · без эскиза`
                : freeApplied > 0
                ? `${freeApplied} бесплатно + ${paidCount} × ${unitPriceRub} ₽ (QR-код с расшифровкой оплачивается отдельно — 100 ₽)`
                : `${paidCount} × ${unitPriceRub} ₽ (QR-код с расшифровкой оплачивается отдельно — 100 ₽)`}
            </span>
          </div>
          <span className="font-display text-3xl font-light text-black tabular-nums">
            {paidCount === 0 ? '0 ₽' : `${totalPriceRub} ₽`}
          </span>
        </div>

        {error && (
          <div className="p-3.5 border border-black/25 bg-[#f1f1f1] flex items-start gap-2 text-xs text-[#8F2D2D]">
            <AlertCircle size={15} className="shrink-0 mt-0.5" />
            <span className="leading-snug">{error}</span>
          </div>
        )}

        {phase === 'generating' ? (
          <div className="py-5 border border-black/10 bg-[#fafafa] flex items-center justify-center gap-3 text-black">
            <Loader2 size={18} className="animate-spin" />
            <span className="font-mono text-[11px] uppercase tracking-[0.12em]">
              Распределяем остатки и собираем {count} техкарт...
            </span>
          </div>
        ) : phase === 'paying' ? (
          <div className="py-5 border border-black/10 bg-[#fafafa] flex items-center justify-center gap-3 text-black">
            <Loader2 size={18} className="animate-spin" />
            <span className="font-mono text-[11px] uppercase tracking-[0.12em]">
              Создаём счёт в Т-Банке...
            </span>
          </div>
        ) : phase === 'awaiting' && paymentUrl ? (
          <div className="p-4 border border-black/20 bg-[#fafafa] space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-black/50">
                  Т-Банк Эквайринг · № {paymentId?.slice(-6)} · {totalPriceRub} ₽
                </p>
                <p className="text-xs text-black/75 mt-1 leading-relaxed">
                  Откройте страницу Т-Банка для оплаты. Как только банк подтвердит платёж, подборка соберётся автоматически.
                </p>
                {bankStateLabel && (
                  <p className="font-mono text-[10px] text-black/45 mt-1">
                    Статус: {bankStateLabel}
                  </p>
                )}
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <a
                href={paymentUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="px-5 py-3 bg-black hover:bg-[#1b1b1b] text-white font-mono text-[11px] uppercase tracking-[0.12em] inline-flex items-center gap-2 transition-colors min-h-[44px]"
              >
                <span>Оплатить {totalPriceRub} ₽</span>
                <ExternalLink size={14} />
              </a>
              <button
                type="button"
                onClick={handleManualStatusCheck}
                className="font-mono text-[10px] uppercase tracking-[0.1em] text-black underline underline-offset-2 min-h-[36px]"
              >
                Проверить оплату
              </button>
              <button
                type="button"
                onClick={() => {
                  setPaymentId(null);
                  setPaymentUrl(null);
                  setBankStateLabel('');
                  setPhase('idle');
                }}
                className="font-mono text-[10px] uppercase tracking-[0.1em] text-black/45 hover:text-black ml-auto"
              >
                Отмена
              </button>
            </div>
          </div>
        ) : paidCount === 0 ? (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <p className="text-xs text-black/55 leading-relaxed max-w-md">
              Оплата берётся только за <span className="text-black">QR-код с расшифровкой послания — 100 ₽</span> (~1 цветок) и техкарты сверх бесплатного лимита {freeLimit} шт.
            </p>
            <button
              type="button"
              onClick={() => runGeneration()}
              disabled={!localInventory.trim()}
              className="px-6 py-3 bg-black hover:bg-[#1b1b1b] text-white font-mono text-[11px] uppercase tracking-[0.12em] inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-35 min-h-[44px] shrink-0"
            >
              Собрать бесплатно ({count} шт.)
            </button>
          </div>
        ) : tbankConfig?.configured ? (
          <div className="flex flex-col sm:flex-row sm:items-end gap-3">
            <div className="flex-1">
              <label
                htmlFor="ready-tbank-email"
                className="block font-mono text-[10px] uppercase tracking-[0.12em] text-black/45 mb-1.5"
              >
                Email для чека 54-ФЗ (необязательно)
              </label>
              <input
                id="ready-tbank-email"
                type="email"
                value={payerEmail}
                onChange={(e) => setPayerEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full bg-[#fafafa] border border-black/15 px-3 py-2.5 text-sm text-black placeholder:text-black/30 focus:outline-none focus:border-black min-h-[44px]"
              />
            </div>
            <button
              type="button"
              onClick={handlePayAndGenerate}
              disabled={!localInventory.trim()}
              className="px-6 py-3 bg-black hover:bg-[#1b1b1b] text-white font-mono text-[11px] uppercase tracking-[0.12em] inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-35 min-h-[44px] shrink-0"
            >
              <CreditCard size={14} />
              Оплатить {totalPriceRub} ₽ и собрать
            </button>
          </div>
        ) : (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <p className="text-xs text-black/55 leading-relaxed max-w-md">
              Бесплатный лимит {freeLimit} техкарт исчерпан. Т-Банк пока не подключён (<span className="font-mono text-black">TBANK_TERMINAL_KEY</span> / <span className="font-mono text-black">TBANK_PASSWORD</span> в <span className="font-mono text-black">Settings → Secrets</span>) — доступен демо-режим.
            </p>
            <button
              type="button"
              onClick={() => runGeneration()}
              disabled={!localInventory.trim()}
              className="px-6 py-3 bg-black hover:bg-[#1b1b1b] text-white font-mono text-[11px] uppercase tracking-[0.12em] inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-35 min-h-[44px] shrink-0"
            >
              Собрать демо ({count} шт.)
            </button>
          </div>
        )}
      </div>

      {/* Results list */}
      {results.length > 0 && (
        <div className="border-t border-black/10 pt-6 space-y-5">
          <div className="flex flex-wrap items-baseline justify-between gap-3">
            <div>
              <h3 className="font-display text-2xl font-light uppercase text-black">
                Готовая подборка ({results.length})
              </h3>
              {leftoverSummary && (
                <p className="text-xs text-black/60 mt-1 max-w-2xl leading-relaxed">
                  {leftoverSummary}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => {
                setResults([]);
                setLeftoverSummary('');
              }}
              className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.1em] text-black/45 hover:text-black transition-colors"
            >
              <Trash2 size={12} />
              Очистить
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {results.map((b, idx) => {
              const stems = b.components.reduce((sum, c) => sum + (Number(c.quantity) || 0), 0);
              return (
                <article
                  key={b.id}
                  className="bg-[#fafafa] border border-black/15 p-5 flex flex-col gap-4"
                >
                  <div>
                    <div className="flex items-baseline justify-between gap-2 font-mono text-[10px] uppercase tracking-[0.12em] text-black/45 tabular-nums mb-1.5">
                      <span>№ {String(idx + 1).padStart(2, '0')} · {stems} цв. · {b.targetParity === 'even' ? 'чёт' : 'нечёт'}</span>
                      {b.totalPriceEstimate > 0 && (
                        <span className="text-black">~{b.totalPriceEstimate} ₽</span>
                      )}
                    </div>
                    <h4 className="font-display text-2xl font-light uppercase text-black leading-tight">
                      {b.showcaseTitle || `Букет №${idx + 1}`}
                    </h4>
                    <p className="font-accent italic text-lg text-black/80 mt-1 leading-snug">
                      «{b.originalMessage}»
                    </p>
                    {b.showcasePitch && (
                      <p className="text-xs text-black/60 mt-2 leading-relaxed">
                        {b.showcasePitch}
                      </p>
                    )}
                  </div>

                  <ul className="divide-y divide-black/10 border-y border-black/10 py-1 text-xs">
                    {b.components.map((c, ci) => (
                      <li key={ci} className="py-1.5 flex items-baseline justify-between gap-2">
                        <span className="text-black truncate">
                          {c.flowerType} <span className="text-black/45">({c.color})</span>
                        </span>
                        <span className="font-mono text-black tabular-nums shrink-0">
                          {c.quantity}×
                        </span>
                      </li>
                    ))}
                  </ul>

                  <p className="font-mono text-[10px] uppercase tracking-[0.06em] text-black/45 leading-relaxed">
                    {ASSEMBLY_LABELS[b.assemblyStyle] || b.assemblyStyle} · {COLOR_LABELS[b.colorStrategy] || b.colorStrategy} · {PACKAGING_LABELS[b.packaging] || b.packaging}
                    {b.greenery?.length ? ` · ${b.greenery.join(', ')}` : ''}
                  </p>

                  <div className="mt-auto pt-1 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onOpenBouquet({ ...b, imageUrl: undefined })}
                      className="flex-1 bg-black hover:bg-[#1b1b1b] text-white py-2.5 px-3 font-mono text-[10px] uppercase tracking-[0.1em] inline-flex items-center justify-center gap-1.5 transition-colors min-h-[40px]"
                    >
                      <span>В сборку</span>
                      <ArrowRight size={12} />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleCopyCard(b, idx)}
                      className="px-3 py-2.5 border border-black/15 hover:border-black bg-white text-black font-mono text-[10px] uppercase tracking-[0.08em] inline-flex items-center justify-center gap-1.5 transition-colors min-h-[40px]"
                      title="Скопировать техкарту"
                      aria-label="Скопировать техкарту"
                    >
                      {copiedId === b.id ? <Check size={13} /> : <Copy size={13} />}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
};
