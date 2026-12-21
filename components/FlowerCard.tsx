import React, { useState, useEffect } from 'react';
import { BouquetComponent, BudState } from '../types';
import { getFlowerSubstitutes } from '../services/geminiService';
import { RefreshCw, Loader2, X, Check, AlertCircle, Palette } from 'lucide-react';
import { LAYER_LABELS, MODULE_USED_LABELS, FCSpatialLayer } from '../data/floraCode31';

interface FlowerCardProps {
  component: BouquetComponent;
  revealMeaning?: boolean;
  isEditable?: boolean;
  onUpdate?: (newComponent: BouquetComponent) => void;
}

const roleTranslations: Record<string, string> = {
  Topic: 'Тема',
  Negation: 'Отрицание',
  Action: 'Действие',
  Question: 'Вопрос',
  Hyperbole: 'Акцент',
  Finality: 'Финал',
};

const budLabels: Record<BudState, string> = {
  [BudState.CLOSED]: 'Закрытый бутон · будущее',
  [BudState.HALF]: 'Полураскрытый · настоящее',
  [BudState.FULL]: 'Раскрытый · факт',
  [BudState.BERRIES_PODS]: 'Плоды / ягоды · итог',
  [BudState.DRIED]: 'Сухоцвет · память',
};

const FLORA_COLORS = [
  { name: 'Белый', hex: '#FFFFFF', border: true },
  { name: 'Красный', hex: '#8F2D2D' },
  { name: 'Розовый', hex: '#C98996' },
  { name: 'Жёлтый', hex: '#C99E3D' },
  { name: 'Оранжевый', hex: '#C86D3B' },
  { name: 'Синий', hex: '#2E4E7E' },
  { name: 'Фиолетовый', hex: '#5D4777' },
  { name: 'Бордовый / чёрный', hex: '#2A161A' },
  { name: 'Зелёный', hex: '#3E6250' },
];

function resolveColorHex(colorName?: string): string {
  const n = (colorName || '').toLowerCase();
  if (n.includes('бел') || n.includes('white') || n.includes('cream') || n.includes('крем')) return '#F2F0EA';
  if (n.includes('борд') || n.includes('burg') || n.includes('чер') || n.includes('чёр') || n.includes('black')) return '#2A161A';
  if (n.includes('крас') || n.includes('red') || n.includes('crim')) return '#8F2D2D';
  if (n.includes('оранж') || n.includes('orange')) return '#C86D3B';
  if (n.includes('желт') || n.includes('жёлт') || n.includes('yellow') || n.includes('gold')) return '#C99E3D';
  if (n.includes('син') || n.includes('blue') || n.includes('голуб')) return '#2E4E7E';
  if (n.includes('роз') || n.includes('pink') || n.includes('peach') || n.includes('перс')) return '#C98996';
  if (n.includes('фиол') || n.includes('purple') || n.includes('lavend') || n.includes('лаван')) return '#6E5A8A';
  if (n.includes('зелен') || n.includes('зелён') || n.includes('green')) return '#3E6250';
  return '#7B8780';
}

export const FlowerCard: React.FC<FlowerCardProps> = ({
  component,
  revealMeaning = true,
  isEditable = false,
  onUpdate,
}) => {
  const [showSubModal, setShowSubModal] = useState(false);
  const [showColorModal, setShowColorModal] = useState(false);
  const [loadingSub, setLoadingSub] = useState(false);
  const [substitutes, setSubstitutes] = useState<BouquetComponent[]>([]);
  const [subError, setSubError] = useState<string | null>(null);

  const dotHex = resolveColorHex(component.color);

  useEffect(() => {
    if (!showSubModal && !showColorModal) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (showSubModal) setShowSubModal(false);
        else if (showColorModal) setShowColorModal(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [showSubModal, showColorModal]);

  const handleOpenSubstitution = async () => {
    setShowSubModal(true);
    setLoadingSub(true);
    setSubError(null);
    try {
      const subs = await getFlowerSubstitutes(component);
      setSubstitutes(subs);
    } catch (e: any) {
      setSubError(e?.message || 'Не удалось подобрать замены.');
    } finally {
      setLoadingSub(false);
    }
  };

  const selectSubstitute = (sub: BouquetComponent) => {
    if (onUpdate) {
      onUpdate({
        ...sub,
        role: component.role,
        quantity: component.quantity,
        budState: component.budState,
        letter: component.letter,
        definition: sub.definition || component.definition,
      });
    }
    setShowSubModal(false);
  };

  const selectColor = (colorName: string) => {
    if (onUpdate) {
      onUpdate({ ...component, color: colorName });
    }
    setShowColorModal(false);
  };

  return (
    <article className="py-5 border-b border-black/10 last:border-b-0">
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-start gap-4 min-w-0">
          <div className="shrink-0 w-12 text-center pt-0.5">
            <span className="font-mono text-base text-black tabular-nums block leading-none">
              {component.quantity}×
            </span>
            <span
              className="block w-3 h-3 rounded-full mx-auto mt-2.5 border border-black/20"
              style={{ backgroundColor: dotHex }}
              title={component.color}
            />
          </div>

          <div className="min-w-0 flex-1">
            <h4 className="font-display text-2xl font-light uppercase text-black leading-snug">
              {component.letter && (
                <span className="font-mono text-[11px] text-black/55 mr-2">[{component.letter}]</span>
              )}
              {component.flowerType}
              {component.latinName && (
                <span className="font-accent italic text-lg normal-case text-black/45 ml-2.5">
                  {component.latinName}
                </span>
              )}
            </h4>

            <p className="font-mono text-[10px] uppercase tracking-[0.08em] text-black/45 mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-0.5">
              <span>{component.color}</span>
              <span aria-hidden="true">·</span>
              <span>{roleTranslations[component.role] || component.role}</span>
              <span aria-hidden="true">·</span>
              <span>{budLabels[component.budState] || component.budState}</span>
              {component.moduleUsed && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{MODULE_USED_LABELS[component.moduleUsed] || component.moduleUsed}</span>
                </>
              )}
              {component.spatialLayer && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{LAYER_LABELS[component.spatialLayer as FCSpatialLayer] || component.spatialLayer}</span>
                </>
              )}
            </p>

            {revealMeaning && (
              <div className="mt-3 space-y-1.5">
                <p className="text-sm text-black/85 leading-relaxed">{component.meaning}</p>
                {component.definition && (
                  <p className="font-accent italic text-[17px] text-black/55 leading-snug">
                    Дефиниция: {component.definition}
                  </p>
                )}
                {component.floristNote && (
                  <p className="font-mono text-[10px] tracking-[0.04em] text-black/45 pt-1">
                    Техкарта: {component.floristNote}
                  </p>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {isEditable && (
        <div className="mt-4 pl-16 flex items-center gap-6">
          <button
            type="button"
            onClick={handleOpenSubstitution}
            className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.12em] text-black/50 hover:text-black transition-colors min-h-[36px]"
          >
            <RefreshCw size={12} />
            Заменить вид
          </button>
          <button
            type="button"
            onClick={() => setShowColorModal(true)}
            className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.12em] text-black/50 hover:text-black transition-colors min-h-[36px]"
          >
            <Palette size={12} />
            Сменить оттенок
          </button>
        </div>
      )}

      {/* Substitution Modal */}
      {showSubModal && (
        <div
          className="fixed inset-0 z-[300] bg-black/55 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setShowSubModal(false)}
        >
          <div
            className="bg-[#fafafa] border border-black/20 w-full max-w-md shadow-xl overflow-hidden flex flex-col max-h-[82vh]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-black/10 flex justify-between items-center">
              <div>
                <h3 className="font-display text-2xl font-light uppercase text-black">Альтернативы</h3>
                <p className="font-mono text-[10px] uppercase tracking-[0.1em] text-black/45 mt-0.5">
                  Для: {component.flowerType}
                </p>
              </div>
              <button
                onClick={() => setShowSubModal(false)}
                className="p-2 text-black/50 hover:text-black transition-colors"
                aria-label="Закрыть"
              >
                <X size={18} />
              </button>
            </div>

            <div className="p-6 overflow-y-auto editorial-scroll">
              {loadingSub ? (
                <div className="py-12 flex flex-col items-center gap-3 text-black/50">
                  <Loader2 className="animate-spin text-black" size={24} />
                  <p className="font-mono text-[11px] uppercase tracking-[0.1em]">Подбираем аналоги...</p>
                </div>
              ) : subError ? (
                <div className="py-8 text-center">
                  <AlertCircle size={22} className="text-[#8F2D2D] mx-auto mb-2" />
                  <p className="text-sm text-[#8F2D2D] mb-4">{subError}</p>
                  <button
                    onClick={handleOpenSubstitution}
                    className="font-mono text-[11px] uppercase tracking-[0.1em] text-black underline"
                  >
                    Повторить запрос
                  </button>
                </div>
              ) : (
                <div className="divide-y divide-black/10">
                  {substitutes.map((sub, i) => (
                    <button
                      key={i}
                      onClick={() => selectSubstitute(sub)}
                      className="w-full py-4 flex items-center justify-between gap-4 text-left hover:bg-[#f1f1f1] px-2 -mx-2 transition-colors"
                    >
                      <div className="flex items-start gap-3 min-w-0">
                        <span
                          className="w-3.5 h-3.5 rounded-full shrink-0 mt-1.5 border border-black/20"
                          style={{ backgroundColor: resolveColorHex(sub.color) }}
                        />
                        <div className="min-w-0">
                          <span className="font-display text-lg font-light uppercase text-black block">
                            {sub.flowerType}
                          </span>
                          <span className="text-xs text-black/55 block mt-0.5">
                            {sub.color} · {sub.meaning}
                          </span>
                        </div>
                      </div>
                      <Check size={15} className="text-black shrink-0" />
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Color Modal */}
      {showColorModal && (
        <div
          className="fixed inset-0 z-[300] bg-black/55 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setShowColorModal(false)}
        >
          <div
            className="bg-[#fafafa] border border-black/20 w-full max-w-sm shadow-xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-black/10 flex justify-between items-center">
              <div>
                <h3 className="font-display text-2xl font-light uppercase text-black">Оттенок</h3>
                <p className="text-xs text-black/50 mt-0.5">Смена цвета меняет смысловой корень</p>
              </div>
              <button
                onClick={() => setShowColorModal(false)}
                className="p-2 text-black/50 hover:text-black"
                aria-label="Закрыть"
              >
                <X size={18} />
              </button>
            </div>

            <div className="p-4 divide-y divide-black/10">
              {FLORA_COLORS.map((color) => {
                const active = component.color === color.name;
                return (
                  <button
                    key={color.name}
                    onClick={() => selectColor(color.name)}
                    className="w-full py-3.5 px-2 flex items-center justify-between text-left hover:bg-[#f1f1f1] transition-colors"
                  >
                    <span className="flex items-center gap-3 font-display text-lg font-light uppercase text-black">
                      <span
                        className={`w-4 h-4 rounded-full ${color.border ? 'border border-black/25' : ''}`}
                        style={{ backgroundColor: color.hex }}
                      />
                      {color.name}
                    </span>
                    {active && <Check size={15} className="text-black" />}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </article>
  );
};
