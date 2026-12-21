import React, { useState, useEffect } from 'react';
import {
  Bouquet,
  BouquetComponent,
  AssemblyStyle,
  MessageMode,
  TranslationMode,
  Region,
  Language,
  ColorStrategy,
  Packaging,
  ConnotationMode,
  DefinitionStyle,
} from '../types';
import { FlowerCard } from './FlowerCard';
import { BouquetVisualizer } from './BouquetVisualizer';
import {
  softenBouquet,
  adaptBouquetToInventory,
  translateTextToBouquet,
} from '../services/geminiService';
import {
  RefreshCw,
  Loader2,
  Cloud,
  Undo2,
  Store,
  QrCode,
  CreditCard,
  CheckCircle2,
  X,
  AlertCircle,
  Settings2,
  Camera,
  ExternalLink,
  Layers,
} from 'lucide-react';
import { ReadyBouquetsPanel } from './ReadyBouquetsPanel';
import QRCode from 'react-qr-code';
import {
  getTBankConfig,
  initTBankPayment,
  checkTBankPaymentStatus,
  TBankConfig,
} from '../services/paymentService';

interface FloristViewProps {
  bouquet: Bouquet;
  initialInventory: string;
  onInventoryChange?: (newInv: string) => void;
  onBouquetUpdated?: (next: Bouquet) => void;
  lang?: Language;
}

const QUANTITY_LEVELS = [
  { label: 'Лаконичный', range: '1–3', value: 3 },
  { label: 'Лапидарный', range: '3–5', value: 5 },
  { label: 'Вежливый', range: '5–7', value: 7 },
  { label: 'Страстный', range: '7–15', value: 15 },
  { label: 'Щедрый', range: '15–51', value: 51 },
  { label: 'Пленяющий', range: '51–101', value: 101 },
];

const MODE_LABELS: Record<MessageMode, string> = {
  [MessageMode.REGULAR]: 'Обычный',
  [MessageMode.FRIENDLY]: 'Дружеский',
  [MessageMode.FAMILY]: 'Семейный',
  [MessageMode.ROMANTIC]: 'Романтический',
  [MessageMode.POISON]: 'Ядовитый',
  [MessageMode.CORPORATE]: 'Корпоративный',
};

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

const TRANS_LABELS: Record<TranslationMode, string> = {
  [TranslationMode.METAPHORS]: 'Метафоры',
  [TranslationMode.WORDS]: 'Слова',
  [TranslationMode.SYLLABLES]: 'Слоги',
  [TranslationMode.LETTERS]: 'Буквы',
};

const CONNOTATION_LABELS: Record<ConnotationMode, string> = {
  [ConnotationMode.CLASSICAL]: 'Классическая',
  [ConnotationMode.POETIC]: 'Поэтическая',
  [ConnotationMode.IRONIC]: 'Ироничная',
  [ConnotationMode.DIRECT]: 'Прямая',
  [ConnotationMode.CULTURAL]: 'Культурная',
};

const DEFINITION_LABELS: Record<DefinitionStyle, string> = {
  [DefinitionStyle.LITERARY]: 'Художественная',
  [DefinitionStyle.BOTANICAL]: 'Ботаническая',
  [DefinitionStyle.PSYCHOLOGICAL]: 'Психологическая',
  [DefinitionStyle.CONCISE]: 'Лаконичная',
};

const REGION_OPTIONS: { id: Region; label: string }[] = [
  { id: Region.RUSSIA, label: 'Россия' },
  { id: Region.FRANCE, label: 'Франция' },
  { id: Region.JAPAN, label: 'Япония' },
  { id: Region.UAE, label: 'ОАЭ' },
  { id: Region.USA, label: 'США' },
  { id: Region.ITALY, label: 'Италия' },
  { id: Region.UK, label: 'Великобритания' },
  { id: Region.GERMANY, label: 'Германия' },
  { id: Region.NETHERLANDS, label: 'Нидерланды' },
  { id: Region.CHINA, label: 'Китай' },
  { id: Region.KOREA, label: 'Корея' },
  { id: Region.TURKEY, label: 'Турция' },
  { id: Region.MEXICO, label: 'Мексика' },
  { id: Region.BRAZIL, label: 'Бразилия' },
  { id: Region.INDIA, label: 'Индия' },
];

const LANG_OPTIONS: { id: Language; label: string }[] = [
  { id: Language.RUSSIAN, label: 'Русский' },
  { id: Language.ENGLISH, label: 'English' },
  { id: Language.FRENCH, label: 'Français' },
  { id: Language.GERMAN, label: 'Deutsch' },
  { id: Language.SPANISH, label: 'Español' },
  { id: Language.JAPANESE, label: '日本語' },
  { id: Language.ARABIC, label: 'العربية' },
];

export const FloristView: React.FC<FloristViewProps> = ({
  bouquet: initialBouquet,
  initialInventory,
  onInventoryChange,
  onBouquetUpdated,
}) => {
  const [bouquet, setBouquet] = useState<Bouquet>(initialBouquet);
  const [originalBouquet, setOriginalBouquet] = useState<Bouquet | null>(null);
  const [inventory, setInventory] = useState(initialInventory);
  const [showInventory, setShowInventory] = useState(false);
  const [showConfig, setShowConfig] = useState(false);
  const [showReadyBouquets, setShowReadyBouquets] = useState(false);
  const [showPhotoModal, setShowPhotoModal] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);

  const [isSoftening, setIsSoftening] = useState(false);
  const [isAdapting, setIsAdapting] = useState(false);
  const [isFullRegen, setIsFullRegen] = useState(false);

  const [regenMode, setRegenMode] = useState<MessageMode>(initialBouquet.messageMode);
  const [regenAssembly, setRegenAssembly] = useState<AssemblyStyle>(initialBouquet.assemblyStyle);
  const [regenColorStrategy, setRegenColorStrategy] = useState<ColorStrategy>(
    initialBouquet.colorStrategy || ColorStrategy.ANALOGOUS
  );
  const [regenPackaging, setRegenPackaging] = useState<Packaging>(
    initialBouquet.packaging || Packaging.KRAFT
  );
  const [regenRegion, setRegenRegion] = useState<Region>(
    initialBouquet.region || Region.RUSSIA
  );
  const [regenLang, setRegenLang] = useState<Language>(
    initialBouquet.language || Language.RUSSIAN
  );
  const [regenTransMode, setRegenTransMode] = useState<TranslationMode>(
    initialBouquet.translationMode || TranslationMode.METAPHORS
  );
  const [regenConnotationMode, setRegenConnotationMode] = useState<ConnotationMode>(
    initialBouquet.connotationMode || ConnotationMode.CLASSICAL
  );
  const [regenDefinitionStyle, setRegenDefinitionStyle] = useState<DefinitionStyle>(
    initialBouquet.definitionStyle || DefinitionStyle.LITERARY
  );
  const [regenCustomConnotations, setRegenCustomConnotations] = useState<string>(
    initialBouquet.customConnotations || ''
  );

  const findQuantityIdx = (val?: number) => {
    const target = val || 15;
    const idx = QUANTITY_LEVELS.findIndex((l) => l.value >= target);
    return idx === -1 ? 2 : idx;
  };
  const [regenQuantityIdx, setRegenQuantityIdx] = useState<number>(() =>
    findQuantityIdx(initialBouquet.preferredQuantity)
  );
  const [regenParity, setRegenParity] = useState<'odd' | 'even'>(
    initialBouquet.targetParity || 'odd'
  );

  const [showPayment, setShowPayment] = useState(false);
  const [paymentStatus, setPaymentStatus] = useState<'idle' | 'loading' | 'awaiting' | 'success'>('idle');
  const [tbankConfig, setTbankConfig] = useState<TBankConfig | null>(null);
  const [payerEmail, setPayerEmail] = useState('');
  const [paymentId, setPaymentId] = useState<string | null>(null);
  const [paymentUrl, setPaymentUrl] = useState<string | null>(null);
  const [bankStateLabel, setBankStateLabel] = useState<string>('');
  const [paymentError, setPaymentError] = useState<string | null>(null);
  const [showFinalQR, setShowFinalQR] = useState(false);

  useEffect(() => {
    if (initialBouquet.id !== bouquet.id) {
      setBouquet(initialBouquet);
      setOriginalBouquet(null);
      setHasUnsavedChanges(false);
      setRegenMode(initialBouquet.messageMode);
      setRegenAssembly(initialBouquet.assemblyStyle);
      setRegenColorStrategy(initialBouquet.colorStrategy || ColorStrategy.ANALOGOUS);
      setRegenPackaging(initialBouquet.packaging || Packaging.KRAFT);
      setRegenRegion(initialBouquet.region || Region.RUSSIA);
      setRegenLang(initialBouquet.language || Language.RUSSIAN);
      setRegenTransMode(initialBouquet.translationMode || TranslationMode.METAPHORS);
      setRegenConnotationMode(initialBouquet.connotationMode || ConnotationMode.CLASSICAL);
      setRegenDefinitionStyle(initialBouquet.definitionStyle || DefinitionStyle.LITERARY);
      setRegenCustomConnotations(initialBouquet.customConnotations || '');
      setRegenQuantityIdx(findQuantityIdx(initialBouquet.preferredQuantity));
      setRegenParity(initialBouquet.targetParity || 'odd');
    }
  }, [initialBouquet, bouquet.id]);

  useEffect(() => {
    if (!showPhotoModal && !showPayment && !showFinalQR) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (showFinalQR) setShowFinalQR(false);
        else if (showPayment) setShowPayment(false);
        else if (showPhotoModal) setShowPhotoModal(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [showPhotoModal, showPayment, showFinalQR]);

  useEffect(() => {
    if (!showPayment) return;
    let active = true;
    setPaymentError(null);
    getTBankConfig()
      .then((cfg) => {
        if (active) setTbankConfig(cfg);
      })
      .catch(() => {
        if (active) setTbankConfig({ configured: false, isTestMode: false, amountRub: 100 });
      });
    return () => {
      active = false;
    };
  }, [showPayment]);

  useEffect(() => {
    if (!showPayment || paymentStatus !== 'awaiting' || !paymentId) return;
    const id = setInterval(async () => {
      try {
        const res = await checkTBankPaymentStatus(paymentId);
        if (res.success && res.status) {
          setBankStateLabel(res.status);
          if (res.paid) {
            setPaymentStatus('success');
            setTimeout(() => {
              setShowPayment(false);
              setPaymentStatus('idle');
              setPaymentId(null);
              setPaymentUrl(null);
              setShowFinalQR(true);
            }, 900);
          } else if (res.status === 'REJECTED' || res.status === 'CANCELED' || res.status === 'DEADLINE_EXPIRED') {
            setPaymentError('Платёж отклонён или отменён. Попробуйте создать новую ссылку.');
            setPaymentStatus('idle');
          }
        }
      } catch {
        // retry on next interval
      }
    }, 4000);
    return () => clearInterval(id);
  }, [showPayment, paymentStatus, paymentId]);

  const commitBouquet = (next: Bouquet) => {
    setBouquet(next);
    onBouquetUpdated?.(next);
  };

  const handleError = (e: any) => {
    console.error(e);
    const msg = e?.message?.toLowerCase() || '';
    if (e?.status === 429 || msg.includes('429') || msg.includes('quota')) {
      setError('Квота API исчерпана. Пожалуйста, подождите немного и попробуйте снова.');
    } else if (msg.includes('api key not valid') || msg.includes('api_key_invalid') || msg.includes('403')) {
      setError('Ошибка API-ключа. Проверьте настройки окружения.');
    } else {
      setError(e?.message || 'Ошибка при обработке запроса.');
    }
    setTimeout(() => setError(null), 6000);
  };

  const handleFullRegenerate = async () => {
    setIsFullRegen(true);
    setError(null);
    try {
      if (!originalBouquet) setOriginalBouquet(JSON.parse(JSON.stringify(bouquet)));
      const preferredQuantity = QUANTITY_LEVELS[regenQuantityIdx].value;
      const newBouquet = await translateTextToBouquet(
        bouquet.originalMessage,
        regenMode,
        regenAssembly,
        regenTransMode,
        regenRegion,
        regenLang,
        preferredQuantity,
        regenColorStrategy,
        regenPackaging,
        regenConnotationMode,
        regenDefinitionStyle,
        regenCustomConnotations.trim(),
        regenParity
      );
      commitBouquet({ ...newBouquet, imageUrl: undefined });
      setShowConfig(false);
      setHasUnsavedChanges(false);
    } catch (e) {
      handleError(e);
    } finally {
      setIsFullRegen(false);
    }
  };

  const handleSoften = async () => {
    setIsSoftening(true);
    setError(null);
    try {
      if (!originalBouquet) setOriginalBouquet(JSON.parse(JSON.stringify(bouquet)));
      const softened = await softenBouquet(bouquet);
      commitBouquet(softened);
      setHasUnsavedChanges(true);
    } catch (e) {
      handleError(e);
    } finally {
      setIsSoftening(false);
    }
  };

  const handleAdapt = async () => {
    if (!inventory.trim()) return;
    setIsAdapting(true);
    setError(null);
    try {
      if (!originalBouquet) setOriginalBouquet(JSON.parse(JSON.stringify(bouquet)));
      const adapted = await adaptBouquetToInventory(bouquet, inventory);
      commitBouquet(adapted);
      onInventoryChange?.(inventory);
      setShowInventory(false);
      setHasUnsavedChanges(true);
    } catch (e) {
      handleError(e);
    } finally {
      setIsAdapting(false);
    }
  };

  const handleRevert = () => {
    if (originalBouquet) {
      commitBouquet(originalBouquet);
      setOriginalBouquet(null);
      setHasUnsavedChanges(false);
    }
  };

  const updateBouquetComponent = (idx: number, newComp: BouquetComponent) => {
    const comps = [...bouquet.components];
    comps[idx] = newComp;
    commitBouquet({ ...bouquet, components: comps });
    setHasUnsavedChanges(true);
  };

  const handleTBankInit = async () => {
    setPaymentError(null);
    const trimmedEmail = payerEmail.trim();
    if (trimmedEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setPaymentError('Проверьте адрес электронной почты для чека.');
      return;
    }

    setPaymentStatus('loading');
    try {
      const res = await initTBankPayment({
        bouquetId: bouquet.id,
        email: trimmedEmail || undefined,
      });
      if (res.success && res.paymentId && res.paymentUrl) {
        setPaymentId(res.paymentId);
        setPaymentUrl(res.paymentUrl);
        setBankStateLabel(res.status || 'NEW');
        setPaymentStatus('awaiting');
      } else {
        setPaymentError(res.error || 'Не удалось создать платёж в Т-Банке.');
        setPaymentStatus('idle');
      }
    } catch (e: any) {
      setPaymentError(e?.message || 'Ошибка соединения с сервером оплаты.');
      setPaymentStatus('idle');
    }
  };

  const handleManualStatusCheck = async () => {
    if (!paymentId) return;
    setPaymentError(null);
    try {
      const res = await checkTBankPaymentStatus(paymentId);
      if (res.success && res.status) {
        setBankStateLabel(res.status);
        if (res.paid) {
          setPaymentStatus('success');
          setTimeout(() => {
            setShowPayment(false);
            setPaymentStatus('idle');
            setPaymentId(null);
            setPaymentUrl(null);
            setShowFinalQR(true);
          }, 800);
        } else {
          setPaymentError(`Ожидаем подтверждение банка (текущий статус: ${res.status}).`);
        }
      } else {
        setPaymentError(res.error || 'Не удалось проверить статус платежа.');
      }
    } catch (e: any) {
      setPaymentError(e?.message || 'Ошибка при проверке статуса.');
    }
  };

  const handleDemoPreviewQR = () => {
    setPaymentError(null);
    setShowPayment(false);
    setPaymentStatus('idle');
    setShowFinalQR(true);
  };

  const totalStems = bouquet.components.reduce((sum, c) => sum + (Number(c.quantity) || 0), 0);
  const analysis = bouquet.semanticAnalysis;

  return (
    <div className="space-y-10">
      {/* Header */}
      <header className="border-b border-black/10 pb-8 flex flex-col lg:flex-row lg:items-end justify-between gap-5">
        <div className="min-w-0">
          <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-black/45 tabular-nums mb-3">
            {bouquet.standard ? `${bouquet.standard} · ` : ''}Образец #{bouquet.id.slice(-4)} · {totalStems} стебл.
            {bouquet.targetParity && (
              <>
                {' · '}
                {bouquet.targetParity === 'even' ? 'чётное' : 'нечётное'}
              </>
            )}
          </p>
          <h1 className="font-display text-3xl lg:text-5xl font-light uppercase tracking-[-0.02em] text-black leading-[1.06]">
            «{bouquet.originalMessage}»
          </h1>
          <p className="font-mono text-[10px] uppercase tracking-[0.08em] text-black/45 mt-4 flex flex-wrap items-center gap-x-2 gap-y-1">
            <span>{MODE_LABELS[bouquet.messageMode] || bouquet.messageMode}</span>
            <span aria-hidden="true">·</span>
            <span>{ASSEMBLY_LABELS[bouquet.assemblyStyle] || bouquet.assemblyStyle}</span>
            <span aria-hidden="true">·</span>
            <span>{COLOR_LABELS[bouquet.colorStrategy] || bouquet.colorStrategy}</span>
            <span aria-hidden="true">·</span>
            <span>{PACKAGING_LABELS[bouquet.packaging] || bouquet.packaging}</span>
            {bouquet.connotationMode && (
              <>
                <span aria-hidden="true">·</span>
                <span>{CONNOTATION_LABELS[bouquet.connotationMode]} коннотация</span>
              </>
            )}
            {bouquet.definitionStyle && (
              <>
                <span aria-hidden="true">·</span>
                <span>{DEFINITION_LABELS[bouquet.definitionStyle]} дефиниция</span>
              </>
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            onClick={() => {
              setShowReadyBouquets(!showReadyBouquets);
              if (!showReadyBouquets) {
                setShowConfig(false);
                setShowInventory(false);
              }
            }}
            className={`px-4 py-2.5 border font-mono text-[10px] uppercase tracking-[0.12em] inline-flex items-center gap-2 transition-colors min-h-[44px] ${
              showReadyBouquets
                ? 'bg-black text-white border-black'
                : 'bg-[#fafafa] text-black border-black/15 hover:border-black'
            }`}
          >
            <Layers size={13} />
            Готовые букеты
          </button>
          <button
            onClick={() => {
              setShowConfig(!showConfig);
              if (!showConfig) setShowReadyBouquets(false);
            }}
            className={`px-4 py-2.5 border font-mono text-[10px] uppercase tracking-[0.12em] inline-flex items-center gap-2 transition-colors min-h-[44px] ${
              showConfig
                ? 'bg-black text-white border-black'
                : 'bg-[#fafafa] text-black border-black/15 hover:border-black'
            }`}
          >
            <Settings2 size={13} />
            Параметры
          </button>
          <button
            onClick={() => {
              setShowInventory(!showInventory);
              if (!showInventory) setShowReadyBouquets(false);
            }}
            className={`px-4 py-2.5 border font-mono text-[10px] uppercase tracking-[0.12em] inline-flex items-center gap-2 transition-colors min-h-[44px] ${
              showInventory
                ? 'bg-black text-white border-black'
                : 'bg-[#fafafa] text-black border-black/15 hover:border-black'
            }`}
          >
            <Store size={13} />
            Склад
          </button>
        </div>
      </header>

      {showReadyBouquets && (
        <ReadyBouquetsPanel
          inventory={inventory}
          onInventoryChange={(next) => {
            setInventory(next);
            onInventoryChange?.(next);
          }}
          lang={bouquet.language}
          region={bouquet.region}
          onClose={() => setShowReadyBouquets(false)}
          onOpenBouquet={(next) => {
            commitBouquet(next);
            setOriginalBouquet(null);
            setHasUnsavedChanges(false);
            setShowReadyBouquets(false);
          }}
        />
      )}

      {error && (
        <div className="p-4 border border-black/25 bg-[#f1f1f1] flex items-start gap-2.5 text-sm text-black">
          <AlertCircle size={16} className="shrink-0 mt-0.5 text-[#8F2D2D]" />
          <span>{error}</span>
        </div>
      )}

      {/* Regeneration Configuration Drawer */}
      {showConfig && (
        <section className="bg-white border border-black/15 p-6 space-y-6 page-enter">
          <div className="flex items-center justify-between border-b border-black/10 pb-4">
            <div>
              <h2 className="font-display text-2xl font-light uppercase text-black">
                Пересборка букета
              </h2>
              <p className="text-xs text-black/50 mt-0.5">
                Измените коннотацию, стиль дефиниций или форму — разбор выполнится заново.
              </p>
            </div>
            <button
              onClick={() => setShowConfig(false)}
              className="p-2 text-black/50 hover:text-black"
              aria-label="Закрыть параметры"
            >
              <X size={18} />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            <div>
              <label className="font-mono text-[10px] uppercase tracking-[0.12em] text-black/45 block mb-1.5">
                Коннотация
              </label>
              <select
                value={regenConnotationMode}
                onChange={(e) => setRegenConnotationMode(e.target.value as ConnotationMode)}
                className="w-full bg-[#fafafa] border border-black/15 px-3 py-2.5 text-sm text-black focus:outline-none focus:border-black min-h-[44px]"
              >
                {Object.values(ConnotationMode).map((c) => (
                  <option key={c} value={c}>
                    {CONNOTATION_LABELS[c]}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="font-mono text-[10px] uppercase tracking-[0.12em] text-black/45 block mb-1.5">
                Стиль дефиниций
              </label>
              <select
                value={regenDefinitionStyle}
                onChange={(e) => setRegenDefinitionStyle(e.target.value as DefinitionStyle)}
                className="w-full bg-[#fafafa] border border-black/15 px-3 py-2.5 text-sm text-black focus:outline-none focus:border-black min-h-[44px]"
              >
                {Object.values(DefinitionStyle).map((d) => (
                  <option key={d} value={d}>
                    {DEFINITION_LABELS[d]}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="font-mono text-[10px] uppercase tracking-[0.12em] text-black/45 block mb-1.5">
                Кодирование
              </label>
              <select
                value={regenTransMode}
                onChange={(e) => setRegenTransMode(e.target.value as TranslationMode)}
                className="w-full bg-[#fafafa] border border-black/15 px-3 py-2.5 text-sm text-black focus:outline-none focus:border-black min-h-[44px]"
              >
                {Object.values(TranslationMode).map((t) => (
                  <option key={t} value={t}>
                    {TRANS_LABELS[t]}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="font-mono text-[10px] uppercase tracking-[0.12em] text-black/45 block mb-1.5">
                Регистр тона
              </label>
              <select
                value={regenMode}
                onChange={(e) => setRegenMode(e.target.value as MessageMode)}
                className="w-full bg-[#fafafa] border border-black/15 px-3 py-2.5 text-sm text-black focus:outline-none focus:border-black min-h-[44px]"
              >
                {Object.values(MessageMode).map((m) => (
                  <option key={m} value={m}>
                    {MODE_LABELS[m]}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="font-mono text-[10px] uppercase tracking-[0.12em] text-black/45 block mb-1.5">
                Форма сборки
              </label>
              <select
                value={regenAssembly}
                onChange={(e) => setRegenAssembly(e.target.value as AssemblyStyle)}
                className="w-full bg-[#fafafa] border border-black/15 px-3 py-2.5 text-sm text-black focus:outline-none focus:border-black min-h-[44px]"
              >
                {Object.values(AssemblyStyle).map((a) => (
                  <option key={a} value={a}>
                    {ASSEMBLY_LABELS[a]}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="font-mono text-[10px] uppercase tracking-[0.12em] text-black/45 block mb-1.5">
                Колорит
              </label>
              <select
                value={regenColorStrategy}
                onChange={(e) => setRegenColorStrategy(e.target.value as ColorStrategy)}
                className="w-full bg-[#fafafa] border border-black/15 px-3 py-2.5 text-sm text-black focus:outline-none focus:border-black min-h-[44px]"
              >
                {Object.values(ColorStrategy).map((c) => (
                  <option key={c} value={c}>
                    {COLOR_LABELS[c]}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="font-mono text-[10px] uppercase tracking-[0.12em] text-black/45 block mb-1.5">
                Упаковка
              </label>
              <select
                value={regenPackaging}
                onChange={(e) => setRegenPackaging(e.target.value as Packaging)}
                className="w-full bg-[#fafafa] border border-black/15 px-3 py-2.5 text-sm text-black focus:outline-none focus:border-black min-h-[44px]"
              >
                {Object.values(Packaging).map((p) => (
                  <option key={p} value={p}>
                    {PACKAGING_LABELS[p]}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="font-mono text-[10px] uppercase tracking-[0.12em] text-black/45 block mb-1.5">
                Культурный регион
              </label>
              <select
                value={regenRegion}
                onChange={(e) => setRegenRegion(e.target.value as Region)}
                className="w-full bg-[#fafafa] border border-black/15 px-3 py-2.5 text-sm text-black focus:outline-none focus:border-black min-h-[44px]"
              >
                {REGION_OPTIONS.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="font-mono text-[10px] uppercase tracking-[0.12em] text-black/45 block mb-1.5">
                Язык описания
              </label>
              <select
                value={regenLang}
                onChange={(e) => setRegenLang(e.target.value as Language)}
                className="w-full bg-[#fafafa] border border-black/15 px-3 py-2.5 text-sm text-black focus:outline-none focus:border-black min-h-[44px]"
              >
                {LANG_OPTIONS.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-1">
            <div>
              <div className="flex justify-between items-baseline mb-2">
                <label className="font-mono text-[10px] uppercase tracking-[0.12em] text-black/45">
                  Объём: {QUANTITY_LEVELS[regenQuantityIdx].label}
                </label>
                <span className="font-mono text-xs text-black tabular-nums">
                  {QUANTITY_LEVELS[regenQuantityIdx].range} шт.
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={QUANTITY_LEVELS.length - 1}
                step={1}
                value={regenQuantityIdx}
                onChange={(e) => setRegenQuantityIdx(parseInt(e.target.value, 10))}
                className="w-full archive-range"
              />
            </div>

            <div>
              <label className="font-mono text-[10px] uppercase tracking-[0.12em] text-black/45 block mb-1.5">
                Личные ассоциации (необязательно)
              </label>
              <input
                type="text"
                value={regenCustomConnotations}
                onChange={(e) => setRegenCustomConnotations(e.target.value)}
                placeholder="Например: сдержанно, без пафоса, отсылка к осени"
                className="w-full bg-[#fafafa] border border-black/15 px-3 py-2.5 text-sm text-black placeholder:text-black/30 focus:outline-none focus:border-black min-h-[44px]"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-3 border-t border-black/10">
            <div className="flex items-center gap-3">
              <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-black/45">
                Чётность бутонов:
              </span>
              <div className="inline-flex border border-black/15" role="group" aria-label="Чётность количества цветов">
                <button
                  type="button"
                  onClick={() => setRegenParity('odd')}
                  aria-pressed={regenParity === 'odd'}
                  className={`px-3.5 py-2 font-mono text-[10px] uppercase tracking-[0.12em] transition-colors min-h-[38px] ${
                    regenParity === 'odd'
                      ? 'bg-black text-white'
                      : 'bg-[#fafafa] text-black/60 hover:text-black'
                  }`}
                >
                  Нечёт
                </button>
                <button
                  type="button"
                  onClick={() => setRegenParity('even')}
                  aria-pressed={regenParity === 'even'}
                  className={`px-3.5 py-2 font-mono text-[10px] uppercase tracking-[0.12em] border-l border-black/15 transition-colors min-h-[38px] ${
                    regenParity === 'even'
                      ? 'bg-black text-white'
                      : 'bg-[#fafafa] text-black/60 hover:text-black'
                  }`}
                >
                  Чёт
                </button>
              </div>
            </div>

            <button
              onClick={handleFullRegenerate}
              disabled={isFullRegen}
              className="px-6 py-3 bg-black hover:bg-[#1b1b1b] text-white font-mono text-[11px] uppercase tracking-[0.12em] inline-flex items-center gap-2 transition-colors disabled:opacity-40 min-h-[44px]"
            >
              {isFullRegen ? <Loader2 size={14} className="animate-spin" /> : <RefreshCw size={14} />}
              {isFullRegen ? 'Пересборка...' : 'Пересобрать букет'}
            </button>
          </div>
        </section>
      )}

      {/* Inventory Drawer */}
      {showInventory && (
        <section className="bg-white border border-black/15 p-6 space-y-4 page-enter">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-display text-2xl font-light uppercase text-black">
                Адаптация под склад
              </h2>
              <p className="text-xs text-black/50 mt-0.5">
                Укажите доступные цветы и зелень — композиция перестроится с сохранением смысла.
              </p>
            </div>
            <button
              onClick={() => setShowInventory(false)}
              className="p-2 text-black/50 hover:text-black"
              aria-label="Закрыть склад"
            >
              <X size={18} />
            </button>
          </div>

          <textarea
            className="w-full bg-[#fafafa] border border-black/15 p-3.5 text-sm text-black placeholder:text-black/30 focus:outline-none focus:border-black min-h-[96px] leading-relaxed"
            placeholder="Белые розы, эустома, эвкалипт, оливковая ветвь, ранункулюс..."
            value={inventory}
            onChange={(e) => {
              setInventory(e.target.value);
              onInventoryChange?.(e.target.value);
            }}
          />

          <div className="flex items-center justify-between gap-4">
            <span className="font-mono text-[11px] text-black/45 tabular-nums">
              {inventory.length} симв.
            </span>
            <button
              onClick={handleAdapt}
              disabled={isAdapting || !inventory.trim()}
              className="px-5 py-2.5 bg-black hover:bg-[#1b1b1b] text-white font-mono text-[11px] uppercase tracking-[0.12em] inline-flex items-center gap-2 transition-colors disabled:opacity-35 min-h-[44px]"
            >
              {isAdapting ? <Loader2 size={14} className="animate-spin" /> : <RefreshCw size={14} />}
              Адаптировать состав
            </button>
          </div>
        </section>
      )}

      {/* Main 2-column layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        <div className="lg:col-span-7 space-y-10">
          {analysis && (
            <section className="bg-[#f1f1f1] border border-black/[0.08] p-6 lg:p-7">
              <h2 className="font-display text-2xl font-light uppercase tracking-wide text-black pb-3 border-b border-black/10 mb-5">
                Семантический разбор послания
              </h2>

              <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-5 text-sm">
                <div>
                  <dt className="font-mono text-[10px] uppercase tracking-[0.12em] text-black/45 mb-1">
                    Замысел
                  </dt>
                  <dd className="text-black leading-relaxed">{analysis.coreIntent}</dd>
                </div>

                <div>
                  <dt className="font-mono text-[10px] uppercase tracking-[0.12em] text-black/45 mb-1">
                    Эмоциональный тон
                  </dt>
                  <dd className="text-black leading-relaxed">{analysis.emotionalTone}</dd>
                </div>

                <div className="sm:col-span-2">
                  <dt className="font-mono text-[10px] uppercase tracking-[0.12em] text-black/45 mb-1">
                    Подтекст
                  </dt>
                  <dd className="text-black leading-relaxed">{analysis.subtext}</dd>
                </div>

                <div className="sm:col-span-2">
                  <dt className="font-mono text-[10px] uppercase tracking-[0.12em] text-black/45 mb-1">
                    Логика метафоры
                  </dt>
                  <dd className="text-black leading-relaxed">{analysis.metaphorLogic}</dd>
                </div>

                {analysis.keyConcepts?.length > 0 && (
                  <div className="sm:col-span-2 pt-3 border-t border-black/10">
                    <dt className="font-mono text-[10px] uppercase tracking-[0.12em] text-black/45 mb-1.5">
                      Ключевые концепты
                    </dt>
                    <dd className="font-display text-lg font-light uppercase text-black">
                      {analysis.keyConcepts.join(' · ')}
                    </dd>
                  </div>
                )}

                <div>
                  <dt className="font-mono text-[10px] uppercase tracking-[0.12em] text-black/45 mb-1">
                    Применённая коннотация
                  </dt>
                  <dd className="text-xs text-black/60 leading-relaxed">
                    {analysis.appliedConnotation}
                  </dd>
                </div>

                <div>
                  <dt className="font-mono text-[10px] uppercase tracking-[0.12em] text-black/45 mb-1">
                    Подход к дефинициям
                  </dt>
                  <dd className="text-xs text-black/60 leading-relaxed">
                    {analysis.appliedDefinition}
                  </dd>
                </div>
              </dl>
            </section>
          )}

          <section className="border-t border-black/10 pt-6">
            <h2 className="font-mono text-[10px] uppercase tracking-[0.14em] text-black/45 mb-2.5">
              Смысловой подстрочник
            </h2>
            <p className="font-accent italic text-2xl text-black leading-snug">
              {bouquet.explanation}
            </p>
          </section>

          <section>
            <div className="flex items-baseline justify-between border-b border-black/10 pb-3">
              <h2 className="font-display text-2xl font-light uppercase tracking-wide text-black">
                Состав композиции
              </h2>
              <span className="font-mono text-[11px] text-black/45 tabular-nums">
                {bouquet.components.length} поз. · {totalStems} стебл.
              </span>
            </div>

            <div className="divide-y divide-black/10">
              {bouquet.components.map((comp, idx) => (
                <FlowerCard
                  key={`${bouquet.id}-${idx}-${comp.flowerType}`}
                  component={comp}
                  isEditable={true}
                  onUpdate={(newComp) => updateBouquetComponent(idx, newComp)}
                />
              ))}
            </div>
          </section>

          {(bouquet.greenery?.length > 0 || bouquet.punctuation?.length > 0) && (
            <section className="grid grid-cols-1 sm:grid-cols-2 gap-6 border-t border-black/10 pt-6 text-sm">
              <div>
                <h3 className="font-mono text-[10px] uppercase tracking-[0.12em] text-black/45 mb-2">
                  Фоновая зелень
                </h3>
                <p className="text-black leading-relaxed">
                  {bouquet.greenery?.length ? bouquet.greenery.join(' · ') : 'Не задана'}
                </p>
              </div>
              <div>
                <h3 className="font-mono text-[10px] uppercase tracking-[0.12em] text-black/45 mb-2">
                  Пунктуация (травы)
                </h3>
                <p className="text-black leading-relaxed">
                  {bouquet.punctuation?.length ? bouquet.punctuation.join(' · ') : 'Отсутствует'}
                </p>
              </div>
            </section>
          )}

          <div className="flex flex-wrap items-center gap-3 pt-4 border-t border-black/10">
            {!originalBouquet ? (
              <button
                onClick={handleSoften}
                disabled={isSoftening}
                className="px-4 py-2.5 border border-black/15 hover:border-black bg-white text-black font-mono text-[10px] uppercase tracking-[0.12em] inline-flex items-center gap-2 transition-colors disabled:opacity-40 min-h-[44px]"
              >
                {isSoftening ? <Loader2 size={13} className="animate-spin" /> : <Cloud size={13} />}
                Смягчить композицию
              </button>
            ) : (
              <button
                onClick={handleRevert}
                className="px-4 py-2.5 border border-black/35 hover:border-black bg-white text-black font-mono text-[10px] uppercase tracking-[0.12em] inline-flex items-center gap-2 transition-colors min-h-[44px]"
              >
                <Undo2 size={13} />
                Вернуть исходный
              </button>
            )}

            <button
              onClick={() => setShowPhotoModal(true)}
              className="lg:hidden px-4 py-2.5 border border-black/15 hover:border-black bg-white text-black font-mono text-[10px] uppercase tracking-[0.12em] inline-flex items-center gap-2 transition-colors min-h-[44px]"
            >
              <Camera size={13} />
              Фото и паспорт
            </button>

            <button
              type="button"
              onClick={() => setShowPayment(true)}
              className="lg:hidden ml-auto px-6 py-2.5 bg-black hover:bg-[#1b1b1b] text-white font-mono text-[10px] uppercase tracking-[0.12em] inline-flex items-center gap-2 transition-colors min-h-[44px]"
            >
              <QrCode size={14} />
              QR-код · {tbankConfig?.amountRub ?? 100} ₽
            </button>
          </div>

          {hasUnsavedChanges && (
            <p className="font-mono text-[10px] uppercase tracking-[0.1em] text-black/50">
              Состав изменён — при желании переснимите студийное фото под новую формулу.
            </p>
          )}
        </div>

        {/* Right: Sticky Passport & Studio Photo */}
        <aside className="hidden lg:block lg:col-span-5 lg:sticky lg:top-24 space-y-4">
          <BouquetVisualizer
            key={bouquet.id}
            imageUrl={bouquet.imageUrl}
            altText="FloraCode Specimen"
            message={bouquet.originalMessage}
            bouquet={bouquet}
            onPhotoGenerated={(url) => {
              commitBouquet({ ...bouquet, imageUrl: url });
              setHasUnsavedChanges(false);
            }}
          />

          <button
            onClick={() => setShowPayment(true)}
            className="w-full py-4 bg-black hover:bg-[#1b1b1b] text-white font-mono text-[11px] uppercase tracking-[0.14em] inline-flex items-center justify-center gap-2.5 transition-colors min-h-[50px]"
          >
            <QrCode size={15} />
            QR-код с расшифровкой · {tbankConfig?.amountRub ?? 100} ₽
          </button>
        </aside>
      </div>

      {/* Mobile Photo & Passport Modal */}
      {showPhotoModal && (
        <div
          className="fixed inset-0 z-[200] bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setShowPhotoModal(false)}
        >
          <div className="w-full max-w-md max-h-[92vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <BouquetVisualizer
              key={bouquet.id}
              imageUrl={bouquet.imageUrl}
              altText="FloraCode Specimen"
              message={bouquet.originalMessage}
              bouquet={bouquet}
              onClose={() => setShowPhotoModal(false)}
              onPhotoGenerated={(url) => {
                commitBouquet({ ...bouquet, imageUrl: url });
                setHasUnsavedChanges(false);
              }}
            />
          </div>
        </div>
      )}

      {/* Checkout Modal */}
      {showPayment && (
        <div
          className="fixed inset-0 z-[220] bg-black/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-4"
          onClick={() => setShowPayment(false)}
        >
          <div
            className="bg-[#fafafa] border border-black/20 w-full max-w-sm overflow-hidden shadow-xl p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-between items-start mb-5">
              <div>
                <h3 className="font-display text-2xl font-light uppercase text-black">
                  QR-код с расшифровкой
                </h3>
                <p className="text-xs text-black/50 mt-0.5">
                  Оплата только за QR-расшифровку послания — примерно 1 цветок
                </p>
              </div>
              <button
                onClick={() => setShowPayment(false)}
                className="p-1.5 text-black/50 hover:text-black"
                aria-label="Закрыть"
              >
                <X size={18} />
              </button>
            </div>

            <div className="border-y border-black/10 py-4 mb-5 flex justify-between items-baseline">
              <div>
                <span className="text-sm text-black/75 block">QR-код с расшифровкой послания</span>
                <span className="font-mono text-[10px] text-black/45">~1 цветок по стоимости</span>
              </div>
              <span className="font-display text-3xl font-light text-black tabular-nums shrink-0">
                {tbankConfig?.amountRub ?? 100} ₽
              </span>
            </div>

            {paymentError && (
              <div className="mb-4 p-3 border border-black/25 bg-[#f1f1f1] text-xs text-[#8F2D2D] leading-snug">
                {paymentError}
              </div>
            )}

            {paymentStatus === 'loading' ? (
              <div className="py-10 flex flex-col items-center gap-3">
                <Loader2 className="animate-spin text-black" size={26} />
                <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-black/50">
                  Подключение к Т-Банку...
                </p>
              </div>
            ) : paymentStatus === 'awaiting' && paymentUrl ? (
              <div className="space-y-3.5">
                <div className="bg-[#f1f1f1] border border-black/10 p-3.5 space-y-1">
                  <p className="font-mono text-[10px] uppercase tracking-[0.1em] text-black/50">
                    Т-Банк Эквайринг · № {paymentId?.slice(-6)}
                  </p>
                  <p className="text-xs text-black/75 leading-relaxed">
                    Перейдите на защищённую страницу Т-Банка для оплаты. После подтверждения QR-карта откроется автоматически.
                  </p>
                  {bankStateLabel && (
                    <p className="font-mono text-[10px] text-black/45 pt-1">
                      Статус: {bankStateLabel}
                    </p>
                  )}
                </div>

                <a
                  href={paymentUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full bg-black hover:bg-[#1b1b1b] text-white py-3.5 font-mono text-[11px] uppercase tracking-[0.12em] transition-colors min-h-[46px] flex items-center justify-center gap-2"
                >
                  <span>Открыть оплату Т-Банк</span>
                  <ExternalLink size={14} />
                </a>

                <div className="flex items-center justify-between gap-2 pt-1">
                  <button
                    type="button"
                    onClick={handleManualStatusCheck}
                    className="font-mono text-[10px] uppercase tracking-[0.1em] text-black underline underline-offset-2"
                  >
                    Проверить оплату
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setPaymentStatus('idle');
                      setPaymentId(null);
                      setPaymentUrl(null);
                    }}
                    className="font-mono text-[10px] uppercase tracking-[0.1em] text-black/45 hover:text-black"
                  >
                    Назад
                  </button>
                </div>
              </div>
            ) : paymentStatus === 'success' ? (
              <div className="py-10 flex flex-col items-center gap-2">
                <CheckCircle2 size={32} className="text-black" />
                <p className="font-display text-2xl font-light uppercase text-black">Оплачено</p>
                <p className="text-xs text-black/50">Открываем QR-код...</p>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="bg-[#f1f1f1] border border-black/10 p-3.5 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <CreditCard size={18} className="text-black shrink-0" />
                    <div className="min-w-0">
                      <span className="text-xs font-medium text-black block">
                        Т-Банк Эквайринг
                      </span>
                      <span className="font-mono text-[10px] text-black/45 block truncate">
                        {tbankConfig === null
                          ? 'Проверка подключения...'
                          : tbankConfig.configured
                          ? tbankConfig.isTestMode
                            ? 'Тестовый терминал подключён'
                            : 'Боевой терминал · СБП и карты'
                          : 'Ожидание ключей терминала'}
                      </span>
                    </div>
                  </div>
                </div>

                {tbankConfig?.configured ? (
                  <>
                    <div>
                      <label
                        htmlFor="tbank-email"
                        className="block font-mono text-[10px] uppercase tracking-[0.12em] text-black/45 mb-1.5"
                      >
                        Email для чека 54-ФЗ (необязательно)
                      </label>
                      <input
                        id="tbank-email"
                        type="email"
                        value={payerEmail}
                        onChange={(e) => setPayerEmail(e.target.value)}
                        placeholder="you@example.com"
                        className="w-full bg-white border border-black/15 px-3 py-2.5 text-sm text-black placeholder:text-black/30 focus:outline-none focus:border-black min-h-[42px]"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={handleTBankInit}
                      className="w-full bg-black hover:bg-[#1b1b1b] text-white py-3.5 font-mono text-[11px] uppercase tracking-[0.12em] transition-colors min-h-[46px]"
                    >
                      Оплатить через Т-Банк
                    </button>
                  </>
                ) : (
                  <div className="space-y-3">
                    <p className="text-xs text-black/60 leading-relaxed">
                      Для приёма реальных платежей добавьте{' '}
                      <span className="font-mono text-black">TBANK_TERMINAL_KEY</span> и{' '}
                      <span className="font-mono text-black">TBANK_PASSWORD</span> в{' '}
                      <span className="font-mono text-black">Settings → Secrets</span>.{' '}
                      <a
                        href="https://developer.tbank.ru/eacq/api/"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="underline text-black"
                      >
                        Документация Т-Банка
                      </a>
                    </p>
                    <button
                      type="button"
                      onClick={handleDemoPreviewQR}
                      className="w-full border border-black/25 hover:border-black bg-white text-black py-3 font-mono text-[10px] uppercase tracking-[0.12em] transition-colors min-h-[44px]"
                    >
                      Демо-просмотр QR (без оплаты)
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Final QR Modal */}
      {showFinalQR && (
        <div
          className="fixed inset-0 z-[250] bg-black/80 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setShowFinalQR(false)}
        >
          <div
            className="bg-[#fafafa] border border-black/20 p-7 max-w-sm w-full text-center space-y-5 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-black/45 tabular-nums">
                Specimen — #{bouquet.id.slice(-4)}
              </p>
              <h3 className="font-display text-3xl font-light uppercase text-black mt-1">
                Технологическая карта
              </h3>
              <p className="text-xs text-black/50 mt-1">
                Покажите QR-код флористу или приложите к букету.
              </p>
            </div>

            <div className="bg-white border border-black/15 p-5 inline-block">
              <QRCode
                value={JSON.stringify({ id: bouquet.id, mode: bouquet.messageMode })}
                size={180}
                viewBox="0 0 256 256"
              />
            </div>

            <div className="text-left border-t border-black/10 pt-4 space-y-1.5 max-h-40 overflow-y-auto editorial-scroll">
              {bouquet.components.map((c, i) => (
                <div key={i} className="flex justify-between gap-2 text-xs text-black">
                  <span className="truncate">
                    {c.flowerType} ({c.color})
                  </span>
                  <span className="font-mono text-black/45 tabular-nums shrink-0">
                    {c.quantity}×
                  </span>
                </div>
              ))}
            </div>

            <button
              onClick={() => setShowFinalQR(false)}
              className="w-full bg-black hover:bg-[#1b1b1b] text-white py-3.5 font-mono text-[11px] uppercase tracking-[0.12em] transition-colors min-h-[44px]"
            >
              Закрыть
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
