import React, { useState, useEffect } from 'react';
import {
  X,
  Camera,
  Download,
  RefreshCw,
  Loader2,
  AlertCircle,
  Maximize2,
  Copy,
  Check,
  Terminal,
} from 'lucide-react';
import { Bouquet } from '../types';
import { generateBouquetImage } from '../services/geminiService';

interface BouquetVisualizerProps {
  imageUrl?: string;
  altText: string;
  message?: string;
  bouquet?: Bouquet;
  onClose?: () => void;
  onPhotoGenerated?: (url: string) => void;
}

export type StillLifePreset = 'dutch_still_life' | 'bright_studio' | 'moody_vintage';

function mapColorToEnglish(color?: string): string {
  const c = (color || '').toLowerCase().trim();
  if (!c) return 'natural';
  if (c.includes('бел') || c.includes('white') || c.includes('молоч')) return 'white';
  if (c.includes('крем') || c.includes('cream') || c.includes('айвор') || c.includes('ivory')) return 'cream white';
  if (c.includes('крас') || c.includes('алый') || c.includes('red')) return 'red';
  if (c.includes('борд') || c.includes('вишн') || c.includes('burgund')) return 'deep burgundy';
  if (c.includes('желт') || c.includes('жёлт') || c.includes('yellow')) return 'yellow';
  if (c.includes('золот') || c.includes('gold')) return 'golden yellow';
  if (c.includes('оранж') || c.includes('terracot') || c.includes('orange')) return 'warm orange';
  if (c.includes('перс') || c.includes('peach')) return 'soft peach';
  if (c.includes('роз') || c.includes('пудр') || c.includes('pink') || c.includes('blush')) return 'soft pink';
  if (c.includes('син') || c.includes('blue')) return 'deep blue';
  if (c.includes('голуб') || c.includes('light blue')) return 'pale blue';
  if (c.includes('фиол') || c.includes('лилов') || c.includes('purple')) return 'violet purple';
  if (c.includes('лаван') || c.includes('сирен') || c.includes('lavend') || c.includes('lilac')) return 'lavender lilac';
  if (c.includes('чер') || c.includes('чёр') || c.includes('black')) return 'dark obsidian black';
  if (c.includes('зелен') || c.includes('зелён') || c.includes('green') || c.includes('олив')) return 'muted sage green';
  return c;
}

function mapBudStateToEnglish(budState?: string): string {
  switch ((budState || '').toUpperCase()) {
    case 'CLOSED': return 'tight closed bud';
    case 'HALF': return 'half-open bloom';
    case 'BERRIES_PODS': return 'berried branch or seed pods';
    case 'DRIED': return 'delicate dried botanical';
    case 'FULL':
    default: return 'full open bloom';
  }
}

function mapPackagingToEnglish(packaging?: string): string {
  switch ((packaging || '').toUpperCase()) {
    case 'KRAFT': return 'unbleached matte kraft paper wrap tied with linen twine';
    case 'CANVAS': return 'raw natural linen cloth wrap';
    case 'HAT_BOX': return 'minimalist round matte hat box';
    case 'BASKET': return 'woven natural wicker basket';
    case 'WOOD_BOX': return 'aged rustic wooden florist crate';
    case 'FILM': return 'subtle translucent florist vellum wrap';
    default: return 'refined artisan paper wrap';
  }
}

export const buildStillLifePrompt = (bouquet?: Bouquet): string => {
  if (!bouquet) return '';
  const componentsDesc =
    bouquet.components
      ?.map((c: any) => {
        const qty = c.quantity ? `${c.quantity} stems of ` : '';
        const colorEn = mapColorToEnglish(c.color);
        const species = c.latinName ? `${c.latinName}` : (c.flowerType || 'seasonal flower');
        const budEn = mapBudStateToEnglish(c.budState);
        return `${qty}${colorEn} ${species} (${budEn})`;
      })
      ?.join(', ') || 'seasonal white roses and olive branches';

  const greeneryDesc = Array.isArray(bouquet.greenery) && bouquet.greenery.length > 0
    ? bouquet.greenery.join(', ')
    : 'eucalyptus and delicate greenery';
  const packagingDesc = mapPackagingToEnglish(bouquet.packaging);
  const assemblyDesc = (bouquet.assemblyStyle || 'classic round').toLowerCase().replace(/_/g, ' ');

  const rawPrompt = `Vertical 3:4 portrait aspect ratio. Masterpiece fine-art botanical still life photograph of a ${assemblyDesc} bouquet. Dutch Golden Age aesthetic captured on photorealistic medium format digital camera. The entire bouquet is completely visible in full from the topmost blooms down to the stems and base of the packaging, centered with generous negative space and margin around all edges, not cropped. Features ${componentsDesc}, accented with ${greeneryDesc}, styled in ${packagingDesc}. Dramatic chiaroscuro studio lighting against dark textured canvas backdrop, single soft directional beam illuminating translucent petals and delicate dewdrops. Museum gallery quality. No text, no words, no watermark.`;

  if (rawPrompt.length <= 950) return rawPrompt;
  const sliced = rawPrompt.slice(0, 950);
  const lastSpace = sliced.lastIndexOf(' ');
  return (lastSpace > 650 ? sliced.slice(0, lastSpace) : sliced).trim();
};

function getImageExtension(dataUrl: string): string {
  if (dataUrl.startsWith('data:image/webp')) return 'webp';
  if (dataUrl.startsWith('data:image/jpeg') || dataUrl.startsWith('data:image/jpg')) return 'jpg';
  return 'png';
}

export const BouquetVisualizer: React.FC<BouquetVisualizerProps> = ({
  imageUrl: initialImageUrl,
  altText,
  message,
  bouquet,
  onClose,
  onPhotoGenerated,
}) => {
  const [currentImage, setCurrentImage] = useState<string | undefined>(initialImageUrl);
  const [renderedModel, setRenderedModel] = useState<string>('FLUX.1-schnell');
  const [activeTab, setActiveTab] = useState<'photo' | 'herbarium'>(initialImageUrl ? 'photo' : 'herbarium');
  const [isGenerating, setIsGenerating] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [canOpenPrompt, setCanOpenPrompt] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showPromptModal, setShowPromptModal] = useState(false);
  const [copiedPrompt, setCopiedPrompt] = useState(false);
  const [copyError, setCopyError] = useState(false);

  // Sync external image updates (e.g., when switching/regenerating bouquet)
  useEffect(() => {
    setCurrentImage(initialImageUrl);
    if (initialImageUrl) {
      setActiveTab('photo');
    }
  }, [initialImageUrl]);

  // Live timer while rendering
  useEffect(() => {
    if (!isGenerating) {
      setElapsedSec(0);
      return;
    }
    const id = setInterval(() => setElapsedSec((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, [isGenerating]);

  // Close overlays on Escape key
  useEffect(() => {
    if (!isFullscreen && !showPromptModal) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (isFullscreen) setIsFullscreen(false);
        else if (showPromptModal) setShowPromptModal(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isFullscreen, showPromptModal]);

  const currentPrompt = buildStillLifePrompt(bouquet);

  const handleCopyPrompt = async () => {
    if (!currentPrompt) return;
    try {
      await navigator.clipboard.writeText(currentPrompt);
      setCopyError(false);
      setCopiedPrompt(true);
      setTimeout(() => setCopiedPrompt(false), 2000);
    } catch {
      setCopyError(true);
      setTimeout(() => setCopyError(false), 2500);
    }
  };

  const handleCreatePhoto = async () => {
    if (!bouquet) return;
    setIsGenerating(true);
    setErrorMessage(null);
    setCanOpenPrompt(false);

    try {
      const result = await generateBouquetImage(bouquet, 'dutch_still_life', 'free');
      if (result.imageUrl) {
        setCurrentImage(result.imageUrl);
        if (result.model) setRenderedModel(result.model);
        setActiveTab('photo');
        onPhotoGenerated?.(result.imageUrl);
      } else {
        setCanOpenPrompt(true);
        setErrorMessage(result.error || 'Не удалось сформировать студийную фотографию.');
      }
    } catch (e: any) {
      setCanOpenPrompt(true);
      setErrorMessage(e?.message || 'Ошибка при генерации фото.');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleDownload = () => {
    if (!currentImage) return;
    const ext = getImageExtension(currentImage);
    const a = document.createElement('a');
    a.href = currentImage;
    a.download = `FloraCode-${bouquet?.id ? bouquet.id.slice(-4) : 'bouquet'}.${ext}`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  return (
    <div className="bg-white border border-black/15 p-5 w-full">
      {/* Header row with view tabs */}
      <div className="flex items-center justify-between gap-4 border-b border-black/10 pb-3 mb-4">
        <div className="flex items-center gap-6">
          <button
            type="button"
            onClick={() => setActiveTab('herbarium')}
            className={`font-mono text-[10px] uppercase tracking-[0.12em] pb-1 border-b-2 transition-colors ${
              activeTab === 'herbarium'
                ? 'border-black text-black'
                : 'border-transparent text-black/45 hover:text-black'
            }`}
          >
            Паспорт образца
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('photo')}
            className={`font-mono text-[10px] uppercase tracking-[0.12em] pb-1 border-b-2 transition-colors ${
              activeTab === 'photo'
                ? 'border-black text-black'
                : 'border-transparent text-black/45 hover:text-black'
            }`}
          >
            Студийное фото
          </button>
        </div>

        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="p-1 text-black/50 hover:text-black transition-colors"
            aria-label="Закрыть"
          >
            <X size={18} />
          </button>
        )}
      </div>

      {/* Main portrait 3:4 frame */}
      <div className="aspect-[3/4] w-full overflow-hidden bg-[#f1f1f1] border border-black/[0.08] relative mb-4">
        {activeTab === 'photo' ? (
          currentImage ? (
            <div className="relative w-full h-full group">
              <img
                src={currentImage}
                alt={altText}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
              {isGenerating && (
                <div className="absolute inset-0 bg-[#fafafa]/80 backdrop-blur-xs flex flex-col items-center justify-center gap-2.5 text-black">
                  <Loader2 size={22} className="animate-spin" />
                  <span className="font-mono text-[10px] uppercase tracking-[0.12em] tabular-nums">
                    Пересъёмка · {elapsedSec}с
                  </span>
                </div>
              )}
              <div className="absolute bottom-3 right-3 flex gap-1.5 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
                <button
                  type="button"
                  onClick={() => setIsFullscreen(true)}
                  className="p-2.5 bg-black/85 text-white hover:bg-black transition-colors"
                  title="Во весь экран"
                  aria-label="Во весь экран"
                >
                  <Maximize2 size={14} />
                </button>
                <button
                  type="button"
                  onClick={handleDownload}
                  className="p-2.5 bg-black/85 text-white hover:bg-black transition-colors"
                  title="Скачать"
                  aria-label="Скачать"
                >
                  <Download size={14} />
                </button>
              </div>
            </div>
          ) : (
            <div className="w-full h-full p-5 sm:p-6 flex flex-col justify-between gap-3">
              <div>
                <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-black/45 mb-2">
                  FLUX.1-schnell · Бесплатный рендер · 3:4
                </p>
                <h4 className="font-display text-2xl sm:text-3xl font-light uppercase leading-tight text-black mb-2">
                  Голландский натюрморт
                </h4>
                <p className="text-xs text-black/55 leading-relaxed">
                  Кьяроскуро, тёмный фон, направленный свет. Вертикальный кадр 3:4, букет целиком.
                </p>
              </div>

              <button
                type="button"
                onClick={handleCreatePhoto}
                disabled={isGenerating}
                className="w-full bg-black hover:bg-[#1b1b1b] text-white py-3.5 font-mono text-[11px] uppercase tracking-[0.12em] flex items-center justify-center gap-2 transition-colors disabled:opacity-45 min-h-[46px]"
              >
                {isGenerating ? <Loader2 size={14} className="animate-spin" /> : <Camera size={14} />}
                <span className="tabular-nums">
                  {isGenerating ? `Рендер снимка · ${elapsedSec}с` : 'Создать фото'}
                </span>
              </button>
            </div>
          )
        ) : (
          <div className="w-full h-full p-5 flex flex-col justify-between bg-[#fafafa]">
            <div className="border-b border-black/10 pb-3 flex items-baseline justify-between gap-2">
              <div className="min-w-0">
                <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-black/45 tabular-nums">
                  Specimen — #{bouquet?.id ? bouquet.id.slice(-4) : '0001'}
                </p>
                <h4 className="font-display text-2xl font-light uppercase text-black mt-0.5 truncate">
                  Ботанический паспорт
                </h4>
              </div>
              <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-black/45 shrink-0">
                {bouquet?.region || 'RUSSIA'}
              </span>
            </div>

            <div className="divide-y divide-black/10 my-auto py-2">
              {bouquet?.components?.slice(0, 5).map((c, i) => (
                <div key={i} className="py-2 flex items-baseline justify-between gap-3">
                  <div className="min-w-0">
                    <span className="font-display text-base font-light uppercase text-black block truncate">
                      {c.flowerType}
                    </span>
                    <span className="text-[11px] text-black/50 block truncate">
                      {c.color} · {c.meaning}
                    </span>
                  </div>
                  <span className="font-mono text-xs text-black tabular-nums shrink-0">
                    {c.quantity}×
                  </span>
                </div>
              ))}
              {bouquet?.components && bouquet.components.length > 5 && (
                <p className="pt-2 font-mono text-[11px] text-black/45">
                  + ещё {bouquet.components.length - 5} поз.
                </p>
              )}
            </div>

            <div className="pt-3 border-t border-black/10 font-mono text-[10px] uppercase tracking-[0.08em] text-black/45 flex flex-wrap items-center gap-x-2">
              <span>{bouquet?.assemblyStyle?.replace('_', ' ') || 'Classic'}</span>
              <span aria-hidden="true">·</span>
              <span>{bouquet?.colorStrategy || 'Analogous'}</span>
              <span aria-hidden="true">·</span>
              <span>{bouquet?.packaging?.replace('_', ' ') || 'Kraft'}</span>
            </div>
          </div>
        )}
      </div>

      {/* Error banner */}
      {errorMessage && (
        <div className="mb-4 p-3.5 border border-black/25 bg-[#f1f1f1] space-y-2">
          <div className="flex items-start gap-2 text-xs text-black">
            <AlertCircle size={14} className="shrink-0 mt-0.5 text-[#8F2D2D]" />
            <p className="leading-snug">{errorMessage}</p>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={handleCreatePhoto}
              disabled={isGenerating}
              className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.1em] text-black underline"
            >
              <RefreshCw size={12} />
              Повторить
            </button>
            {canOpenPrompt && (
              <button
                type="button"
                onClick={() => setShowPromptModal(true)}
                className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.1em] text-black/60 hover:text-black underline"
              >
                <Terminal size={12} />
                Открыть промпт
              </button>
            )}
          </div>
        </div>
      )}

      {/* Photo actions */}
      {currentImage && activeTab === 'photo' && (
        <div className="mb-4 space-y-2.5">
          <button
            type="button"
            onClick={handleDownload}
            className="w-full py-2.5 px-4 bg-black text-white font-mono text-[10px] uppercase tracking-[0.1em] flex items-center justify-center gap-1.5 hover:bg-[#1b1b1b] transition-colors min-h-[42px]"
          >
            <Download size={13} />
            Скачать
          </button>
          <p className="text-[11px] leading-snug text-black/50 text-center">
            Полученный эскиз может отличаться от оригинала.
          </p>
        </div>
      )}

      {message && (
        <p className="font-accent italic text-xl text-black text-center leading-snug py-1">
          «{message}»
        </p>
      )}

      <div className="mt-3 pt-3 border-t border-black/10 flex items-center justify-between gap-2">
        <span className="font-mono text-[9px] uppercase tracking-[0.1em] text-black/35">
          {renderedModel}
        </span>
        <button
          type="button"
          onClick={() => setShowPromptModal(true)}
          className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.12em] text-black/50 hover:text-black transition-colors"
        >
          <Terminal size={12} />
          Промпт фотосъёмки
        </button>
      </div>

      {/* Fullscreen Image Modal */}
      {isFullscreen && currentImage && (
        <div
          className="fixed inset-0 z-[300] bg-black/95 flex items-center justify-center p-6"
          onClick={() => setIsFullscreen(false)}
        >
          <button
            type="button"
            onClick={() => setIsFullscreen(false)}
            className="absolute top-5 right-5 text-white/70 hover:text-white p-2"
            aria-label="Закрыть"
          >
            <X size={22} />
          </button>
          <img
            src={currentImage}
            alt={altText}
            referrerPolicy="no-referrer"
            className="max-h-[82vh] max-w-full object-contain"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}

      {/* Prompt Modal */}
      {showPromptModal && (
        <div
          className="fixed inset-0 z-[300] bg-black/55 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setShowPromptModal(false)}
        >
          <div
            className="bg-[#fafafa] border border-black/20 max-w-xl w-full p-6 shadow-xl flex flex-col max-h-[90vh]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 mb-5">
              <div>
                <h3 className="font-display text-3xl font-light uppercase text-black">
                  Промпт для натюрморта
                </h3>
                <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-black/45 mt-1">
                  FLUX.1-schnell · Голландский стиль · 3:4 (768×1024)
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowPromptModal(false)}
                className="p-1 text-black/50 hover:text-black"
                aria-label="Закрыть"
              >
                <X size={18} />
              </button>
            </div>

            <pre className="bg-white border border-black/15 text-black font-mono text-xs leading-relaxed p-4 overflow-y-auto whitespace-pre-wrap max-h-60 mb-5 select-all">
              {currentPrompt}
            </pre>

            <div className="flex items-center justify-between gap-3">
              <span className="font-mono text-[11px] text-black/45 tabular-nums">
                {copyError ? 'Выделите текст выше' : `${currentPrompt.length} / 950 симв.`}
              </span>
              <button
                type="button"
                onClick={handleCopyPrompt}
                className="px-5 py-3 bg-black hover:bg-[#1b1b1b] text-white font-mono text-[11px] uppercase tracking-[0.12em] flex items-center gap-2 transition-colors"
              >
                {copiedPrompt ? <Check size={14} /> : <Copy size={14} />}
                {copiedPrompt ? 'Скопировано' : 'Скопировать'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
