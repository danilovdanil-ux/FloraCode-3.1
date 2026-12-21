import React, { useState, useRef, useLayoutEffect } from 'react';
import { motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import InlineSvg from './InlineSvg';
import { popIn } from './popIn';
import { LetterFade } from './TextFx';
import DotMatrix, { BOTANICAL_GLYPHS, BOTANICAL_GLYPH_FONT } from './DotMatrix';
import { FOOTER_GRID_SVG, FOOTER_WAVE_SVG } from './svgAssets';
import tileBud from '../src/assets/images/flora_tile_bud_1797667148176.jpg';
import statueBust from '../src/assets/images/flora_statue_bust_1797667148455.jpg';
import tileBranch from '../src/assets/images/flora_tile_branch_1797667151230.jpg';
import tileHand from '../src/assets/images/flora_tile_hand_1797667150004.jpg';

const TILE_INK = [17, 17, 17] as const;

export function FloraLogo({ onClick, play = true }: { onClick: () => void; play?: boolean }) {
  return (
    <motion.button
      type="button"
      onClick={onClick}
      aria-label="FloraCode"
      className="flex h-[40px] items-stretch shrink-0 group cursor-pointer"
      {...popIn(play, 0.05)}
    >
      <span className="flex size-[40px] items-center justify-center bg-[#1b1b1b] text-white transition-colors group-hover:bg-black">
        <span className="-rotate-[0.4deg] font-display text-[19px] font-light uppercase leading-none tracking-tight">
          Fc
        </span>
      </span>
      <span className="flex size-[40px] items-center justify-center border border-l-0 border-black/15 bg-[#f1f1f1] overflow-hidden">
        <img
          src={tileBud}
          alt=""
          className="size-[34px] object-contain mix-blend-darken opacity-90 transition-transform duration-500 group-hover:rotate-12"
        />
      </span>
    </motion.button>
  );
}

export function MonoActionButton({
  label,
  onClick,
  play = true,
  className = '',
}: {
  label: string;
  onClick: () => void;
  play?: boolean;
  className?: string;
}) {
  return (
    <motion.button
      type="button"
      onClick={onClick}
      className={`flex items-center gap-px group shrink-0 min-h-[36px] ${className}`}
      {...popIn(play, 0.15)}
    >
      <span className="flex h-[34px] items-center bg-black px-3 font-mono text-[11px] uppercase leading-none tracking-[0.44px] text-white whitespace-nowrap">
        <LetterFade text={label} play={play} delay={0.3} spread={0.45} />
      </span>
      <span className="flex size-[34px] items-center justify-center bg-black text-white transition-transform duration-300 group-hover:translate-x-[2px]">
        <ArrowRight size={14} strokeWidth={1.6} />
      </span>
    </motion.button>
  );
}

export interface NavItem {
  id: string;
  label: string;
  active: boolean;
  onClick: () => void;
}

export function GlidingNavBar({
  items,
  onHome,
  ctaLabel,
  onCta,
}: {
  items: NavItem[];
  onHome: () => void;
  ctaLabel: string;
  onCta: () => void;
}) {
  const activeIdx = Math.max(0, items.findIndex((i) => i.active));
  const [hoverIdx, setHoverIdx] = useState<number>(activeIdx);
  const containerRef = useRef<HTMLDivElement>(null);
  const btnRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const [arrowPos, setArrowPos] = useState<{ x: number; y: number } | null>(null);

  const targetIdx = hoverIdx >= 0 ? hoverIdx : activeIdx;

  useLayoutEffect(() => {
    setHoverIdx(activeIdx);
  }, [activeIdx]);

  useLayoutEffect(() => {
    let alive = true;
    const update = () => {
      if (!alive) return;
      const container = containerRef.current;
      const btn = btnRefs.current[targetIdx];
      if (!container || !btn) return;
      const cRect = container.getBoundingClientRect();
      const bRect = btn.getBoundingClientRect();
      setArrowPos({
        x: bRect.left - cRect.left - 13,
        y: bRect.top - cRect.top + bRect.height / 2 - 3.2,
      });
    };
    update();
    document.fonts?.ready?.then(update).catch(() => {});
    window.addEventListener('resize', update);
    return () => {
      alive = false;
      window.removeEventListener('resize', update);
    };
  }, [targetIdx, items.length]);

  return (
    <header className="sticky top-0 z-40 border-b border-black/10 bg-[#fafafa]/95 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-6 px-5 lg:px-10">
        <FloraLogo onClick={onHome} />

        <nav
          ref={containerRef}
          onMouseLeave={() => setHoverIdx(activeIdx)}
          aria-label="Основная навигация"
          className="relative hidden lg:flex items-center gap-12 font-display text-[12px] font-light uppercase tracking-[0.08em] text-black"
        >
          {arrowPos && (
            <motion.svg
              viewBox="0 0 8 7"
              aria-hidden="true"
              className="pointer-events-none absolute h-[6.4px] w-[7.3px]"
              animate={{ left: arrowPos.x, top: arrowPos.y, scale: 1 }}
              transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
            >
              <path
                d="M4.448.215 7.724 3.5 4.448 6.786l-.695-.684 2.097-2.106H.105v-.99H5.85L3.753.909 4.448.215Z"
                fill="currentColor"
              />
            </motion.svg>
          )}
          {items.map((item, idx) => {
            const hold = targetIdx === idx;
            return (
              <button
                key={item.id}
                ref={(el) => {
                  btnRefs.current[idx] = el;
                }}
                type="button"
                onClick={() => {
                  setHoverIdx(idx);
                  item.onClick();
                }}
                onMouseEnter={() => setHoverIdx(idx)}
                onFocus={() => setHoverIdx(idx)}
                className={`whitespace-nowrap shrink-0 py-1 transition-[opacity,translate] duration-[350ms] ease-[cubic-bezier(0.16,1,0.3,1)] hover:opacity-100 ${
                  item.active ? 'opacity-100 font-normal' : 'opacity-60'
                }`}
                style={{ translate: hold ? '5px 0' : '0 0' }}
              >
                <LetterFade text={item.label} play delay={0.08 + idx * 0.05} spread={0.45} />
              </button>
            );
          })}
        </nav>

        <MonoActionButton label={ctaLabel} onClick={onCta} />
      </div>
    </header>
  );
}

const GRID_ROWS = 8;
const GRID_COLS = 18;
const GRID_NOTES = ['✿', '❀', '⚘', '✽'];
const GRID_CELLS = Array.from({ length: GRID_ROWS * GRID_COLS }, (_, i) => {
  const row = Math.floor(i / GRID_COLS);
  const col = i % GRID_COLS;
  const note =
    GRID_NOTES[
      Math.floor((((Math.sin(row * 12.9898 + col * 78.233) * 43758.5453) % 1) + 1) * 4) % 4
    ];
  return { row, col, note };
});

function tileMotion(order: number) {
  return {
    initial: { opacity: 0, scale: 0.92 },
    whileInView: { opacity: 1, scale: 1 },
    viewport: { once: true, margin: '-10% 0px' },
    transition: { duration: 0.7, delay: 0.1 * order, ease: [0.22, 1, 0.36, 1] as const },
  };
}

export function StageFooterBar({
  leftTop = 'Архив флориографии',
  leftBottom = 'Семантический движок',
  rightTop = 'FloraCode Edition',
  rightBottom = '2026 · Цифровой сад',
  showWave = true,
}: {
  leftTop?: string;
  leftBottom?: string;
  rightTop?: string;
  rightBottom?: string;
  showWave?: boolean;
}) {
  const captionClass =
    'font-display text-[10px] font-light uppercase leading-[1.35] tracking-[0.06em] text-black/[0.47]';

  return (
    <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-5 py-6 lg:px-10">
      <div className="flex items-center gap-6">
        <motion.span className="size-[7px] shrink-0 bg-black" {...popIn(undefined, 0)} />
        <p className={`-rotate-[0.3deg] ${captionClass}`}>
          <LetterFade text={leftTop} />
          <br />
          <LetterFade text={leftBottom} delay={0.15} />
        </p>
      </div>

      {showWave && (
        <div className="hidden lg:block h-[22px] w-[218px] opacity-70">
          <InlineSvg markup={FOOTER_WAVE_SVG} fit live="bottom" className="size-full" spread={0.7} />
        </div>
      )}

      <div className="flex items-center gap-6">
        <p className={`rotate-[0.3deg] text-right ${captionClass}`}>
          <LetterFade text={rightTop} />
          <br />
          <LetterFade text={rightBottom} delay={0.15} />
        </p>
        <motion.span className="size-[7px] shrink-0 bg-black" {...popIn(undefined, 0.12)} />
      </div>
    </div>
  );
}

export function ContactFooterGrid({
  onCompose,
  onDictionary,
}: {
  onCompose: () => void;
  onDictionary: () => void;
}) {
  return (
    <footer className="relative w-full overflow-hidden border-t border-black/10 bg-[#f1f1f1]">
      {/* Desktop interactive coordinate grid with 4 live DotMatrix botanical tiles */}
      <div className="relative mx-auto hidden min-h-[520px] max-w-[1440px] lg:block">
        <InlineSvg
          markup={FOOTER_GRID_SVG}
          fit
          spread={0.9}
          pulse={[2, 6, 13, 21]}
          className="pointer-events-none absolute inset-0 size-full"
        />

        {/* Hover trail cells */}
        <div className="absolute inset-0" aria-hidden="true">
          {GRID_CELLS.map(({ row, col, note }) => (
            <div
              key={`${row}-${col}`}
              className="grid-cell"
              style={{
                left: `${(col / GRID_COLS) * 100}%`,
                top: `${(row / GRID_ROWS) * 100}%`,
                width: `${100 / GRID_COLS}%`,
                height: `${100 / GRID_ROWS}%`,
              }}
            >
              <span className="grid-note" style={{ fontFamily: BOTANICAL_GLYPH_FONT }}>
                {note}
              </span>
            </div>
          ))}
        </div>

        {/* Tile 1: Sculpted blossom */}
        <motion.div
          className="pointer-events-auto absolute left-[4.5%] top-[18%] h-[150px] w-[150px] border border-black/[0.06] bg-[#f1f1f1] p-2"
          {...tileMotion(1)}
        >
          <DotMatrix
            src={tileBud}
            width={134}
            height={134}
            pitch={4}
            gain={1.35}
            threshold={0.12}
            dotScale={0.95}
            radius={42}
            ink={TILE_INK}
            inkOpacity={0.9}
            glyphs={BOTANICAL_GLYPHS}
            glyphFont={BOTANICAL_GLYPH_FONT}
            glyphScale={2.2}
            className="h-[134px] w-[134px]"
          />
        </motion.div>

        {/* Tile 2: Classical marble bust */}
        <motion.div
          className="pointer-events-auto absolute right-[16%] top-[9%] h-[168px] w-[130px] overflow-hidden border border-black/[0.06] bg-[#f1f1f1]"
          {...tileMotion(2)}
        >
          <DotMatrix
            src={statueBust}
            width={130}
            height={168}
            pitch={4}
            gain={1.25}
            threshold={0.1}
            dotScale={0.95}
            radius={44}
            ink={TILE_INK}
            inkOpacity={0.92}
            glyphs={BOTANICAL_GLYPHS}
            glyphFont={BOTANICAL_GLYPH_FONT}
            glyphScale={2.2}
            className="h-[168px] w-[130px]"
          />
        </motion.div>

        {/* Tile 3: Poppy seed pod */}
        <motion.div
          className="pointer-events-auto absolute bottom-[14%] left-[19%] h-[120px] w-[160px] overflow-hidden border border-black/[0.06] bg-[#f1f1f1]"
          {...tileMotion(3)}
        >
          <DotMatrix
            src={tileHand}
            width={160}
            height={120}
            pitch={4}
            gain={1.4}
            threshold={0.1}
            dotScale={0.95}
            radius={40}
            ink={TILE_INK}
            inkOpacity={0.9}
            glyphs={BOTANICAL_GLYPHS}
            glyphFont={BOTANICAL_GLYPH_FONT}
            glyphScale={2.2}
            className="h-[120px] w-[160px]"
          />
        </motion.div>

        {/* Tile 4: Olive branch */}
        <motion.div
          className="pointer-events-auto absolute bottom-[12%] right-[6%] h-[184px] w-[142px] overflow-hidden border border-black/[0.06] bg-[#f1f1f1]"
          {...tileMotion(4)}
        >
          <DotMatrix
            src={tileBranch}
            width={142}
            height={184}
            pitch={4}
            gain={1.35}
            threshold={0.1}
            dotScale={0.95}
            radius={44}
            ink={TILE_INK}
            inkOpacity={0.92}
            glyphs={BOTANICAL_GLYPHS}
            glyphFont={BOTANICAL_GLYPH_FONT}
            glyphScale={2.2}
            className="h-[184px] w-[142px]"
          />
        </motion.div>

        {/* Center signature action card */}
        <div className="relative z-10 flex min-h-[520px] flex-col items-center justify-center px-6">
          <motion.button
            type="button"
            onClick={onCompose}
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-12% 0px' }}
            transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
            className="group flex h-[108px] w-full max-w-[640px] items-center justify-between border border-[#d3d3d3] bg-[#f1f1f1] px-8 text-left transition-[border-color,background-color,box-shadow] duration-500 ease-out hover:border-[#bcbcbc] hover:bg-[#f5f5f5] hover:shadow-[0_14px_32px_-22px_rgba(0,0,0,0.35)]"
          >
            <div>
              <span className="block font-mono text-[10px] uppercase tracking-[0.16em] text-black/45 mb-1.5">
                Начать разбор
              </span>
              <span className="font-display text-2xl font-light uppercase tracking-tight text-black">
                <LetterFade text="Собрать новый букет" delay={0.15} spread={0.7} />
              </span>
            </div>
            <span className="flex size-[46px] shrink-0 items-center justify-center border border-black/10 transition-colors group-hover:bg-black/[0.04]">
              <ArrowRight
                size={18}
                strokeWidth={1.5}
                className="text-black transition-transform group-hover:translate-x-[3px]"
              />
            </span>
          </motion.button>

          <button
            type="button"
            onClick={onDictionary}
            className="mt-6 font-mono text-[11px] uppercase tracking-[0.14em] text-black/50 underline underline-offset-4 hover:text-black transition-colors"
          >
            Открыть устав флориографии
          </button>
        </div>
      </div>

      {/* Mobile / tablet compact grid */}
      <div className="px-5 py-12 lg:hidden space-y-6">
        <div className="grid grid-cols-2 gap-3">
          <div className="aspect-square border border-black/[0.06] bg-[#f1f1f1] p-3 flex items-center justify-center">
            <img src={tileBud} alt="" className="max-h-full max-w-full object-contain mix-blend-darken" />
          </div>
          <div className="aspect-square border border-black/[0.06] bg-[#f1f1f1] p-2 flex items-center justify-center overflow-hidden">
            <img src={statueBust} alt="" className="max-h-full max-w-full object-contain mix-blend-darken" />
          </div>
        </div>

        <button
          type="button"
          onClick={onCompose}
          className="flex min-h-[84px] w-full items-center justify-between border border-[#d3d3d3] bg-[#f1f1f1] px-5 text-left"
        >
          <div>
            <span className="block font-mono text-[10px] uppercase tracking-[0.14em] text-black/45 mb-1">
              Начать разбор
            </span>
            <span className="font-display text-lg font-light uppercase text-black">
              Собрать букет
            </span>
          </div>
          <span className="flex size-[42px] shrink-0 items-center justify-center border border-black/10">
            <ArrowRight size={16} strokeWidth={1.5} />
          </span>
        </button>

        <div className="text-center">
          <button
            type="button"
            onClick={onDictionary}
            className="font-mono text-[11px] uppercase tracking-[0.14em] text-black/50 underline underline-offset-4 hover:text-black transition-colors py-1"
          >
            Открыть устав флориографии
          </button>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="aspect-[4/3] border border-black/[0.06] bg-[#f1f1f1] p-2 flex items-center justify-center overflow-hidden">
            <img src={tileHand} alt="" className="max-h-full max-w-full object-contain mix-blend-darken" />
          </div>
          <div className="aspect-[4/3] border border-black/[0.06] bg-[#f1f1f1] p-2 flex items-center justify-center overflow-hidden">
            <img src={tileBranch} alt="" className="max-h-full max-w-full object-contain mix-blend-darken" />
          </div>
        </div>
      </div>

      <div className="border-t border-black/[0.08]">
        <StageFooterBar />
      </div>
    </footer>
  );
}
