import React from 'react';
import { motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { Language } from '../types';
import { FloraLogo, MonoActionButton, StageFooterBar } from './SiteChrome';
import DotMatrix, { BOTANICAL_GLYPHS, BOTANICAL_GLYPH_FONT } from './DotMatrix';
import InlineSvg from './InlineSvg';
import { BlurWords, LetterFade, RevealLines } from './TextFx';
import { popIn } from './popIn';
import { HERO_GRID_SVG } from './svgAssets';
import heroHalftone from '../src/assets/images/flora_hero_halftone_1797667149182.jpg';
import statueBust from '../src/assets/images/flora_statue_bust_1797667148455.jpg';
import tileBud from '../src/assets/images/flora_tile_bud_1797667148176.jpg';
import tileBranch from '../src/assets/images/flora_tile_branch_1797667151230.jpg';
import heroStillLife from '../src/assets/images/hero_botanical_archive_1797662292865.jpg';

interface EntryViewProps {
  onSelectRole: (role: 'SENDER' | 'FLORIST_SETUP') => void;
  lang: Language;
  onSetLang: (lang: Language) => void;
}

const HERO_DOT_INK = [120, 120, 120] as const;

const LANG_MAP = [
  { id: Language.RUSSIAN, label: 'RU' },
  { id: Language.ENGLISH, label: 'EN' },
  { id: Language.FRENCH, label: 'FR' },
  { id: Language.SPANISH, label: 'ES' },
  { id: Language.GERMAN, label: 'DE' },
  { id: Language.JAPANESE, label: 'JP' },
  { id: Language.ARABIC, label: 'AR' },
];

const STRINGS: Record<string, any> = {
  [Language.RUSSIAN]: {
    kicker: '( Искусство смыслов )',
    headline: 'НОВАЯ ЭРА ЯЗЫКА ЦВЕТОВ',
    leadLeft: 'Семантический разбор послания',
    leadRight: 'Коннотации · Дефиниции · Форма',
    sub: 'Текст превращается в метафорическую композицию: мы разбираем намерение, тон и подтекст, а затем подбираем виды, латинские дефиниции и студийный натюрморт.',
    create: 'Создать послание',
    createNote: 'Для отправителя',
    florist: 'Кабинет флориста',
    floristNote: 'Сборка и склад',
    cta: 'Послание',
    manifestoLines: ['БУКЕТ — НЕ ТОЛЬКО', 'ФОРМА И ОТТЕНОК.', 'ЭТО ТО, ЧТО ОСТАЁТСЯ', 'ПОСЛЕ СЛОВ.'],
    specimenTitle: 'КАТАЛОГ ОБРАЗЦОВ',
    cards: [
      { no: '01', title: 'Семантический разбор', desc: 'Выделение намерения, эмоционального тона, подтекста и ключевых концептов.', img: statueBust, blend: true },
      { no: '02', title: 'Коннотации и дефиниции', desc: 'Пять оптик трактовки и четыре стиля описаний с ботанической латынью.', img: tileBud, blend: true },
      { no: '03', title: 'Техкарта и студийное фото', desc: 'Адаптация под склад, замена оттенков, QR-код и бесплатный ИИ-рендер.', img: heroStillLife, blend: false },
    ],
  },
  [Language.ENGLISH]: {
    kicker: '( The Art of Meaning )',
    headline: 'A NEW ERA FOR FLORAL LANGUAGE',
    leadLeft: 'Semantic message analysis',
    leadRight: 'Connotations · Definitions · Form',
    sub: 'Text becomes a metaphorical arrangement: we distill intent, tone, and subtext, then match botanical species, Latin definitions, and studio still life.',
    create: 'Compose message',
    createNote: 'Sender workspace',
    florist: 'Florist studio',
    floristNote: 'Assembly & stock',
    cta: 'Compose',
    manifestoLines: ['A BOUQUET IS NOT', 'ONLY FORM AND COLOR.', 'IT IS WHAT REMAINS', 'AFTER THE WORDS.'],
    specimenTitle: 'SPECIMEN INDEX',
    cards: [
      { no: '01', title: 'Semantic parsing', desc: 'Extracts intent, emotional tone, subtext, and core conceptual motifs.', img: statueBust, blend: true },
      { no: '02', title: 'Connotations & definitions', desc: 'Five interpretive lenses and four lexical styles with Latin taxonomy.', img: tileBud, blend: true },
      { no: '03', title: 'Spec sheet & studio photo', desc: 'Stock adaptation, color swaps, QR code, and free AI studio render.', img: heroStillLife, blend: false },
    ],
  },
  [Language.FRENCH]: {
    kicker: '( L’Art du Sens )',
    headline: 'UNE NOUVELLE ÈRE FLORALE',
    leadLeft: 'Analyse sémantique du message',
    leadRight: 'Connotations · Définitions · Forme',
    sub: 'Le texte devient une composition métaphorique guidée par vos connotations et définitions botaniques.',
    create: 'Créer un message',
    createNote: 'Expéditeur',
    florist: 'Atelier fleuriste',
    floristNote: 'Montage et stock',
    cta: 'Écrire',
    manifestoLines: ['UN BOUQUET N’EST PAS', 'SEULEMENT LA FORME.', 'C’EST CE QUI RESTE', 'APRÈS LES MOTS.'],
    specimenTitle: 'INDEX DES SPÉCIMENS',
    cards: [
      { no: '01', title: 'Analyse sémantique', desc: 'Intention, tonalité, sous-texte et concepts clés.', img: statueBust, blend: true },
      { no: '02', title: 'Connotations & définitions', desc: 'Cinq optiques et quatre styles lexicaux.', img: tileBud, blend: true },
      { no: '03', title: 'Fiche & photo studio', desc: 'Stock, QR code et rendu photo IA gratuit.', img: heroStillLife, blend: false },
    ],
  },
};

export const EntryView: React.FC<EntryViewProps> = ({ onSelectRole, lang, onSetLang }) => {
  const s = STRINGS[lang] || STRINGS[Language.ENGLISH];

  return (
    <div className="min-h-screen bg-[#fafafa] text-black overflow-x-clip">
      {/* Floating Hero Sheet */}
      <section className="relative w-full bg-[#fafafa] shadow-[0_18px_40px_-24px_rgba(0,0,0,0.1)] border-b border-black/10">
        {/* Live interactive DotMatrix halftone background (desktop & large tablet) */}
        <div className="pointer-events-none absolute inset-0 hidden lg:block overflow-hidden">
          <DotMatrix
            src={heroHalftone}
            width={1600}
            height={820}
            pitch={10}
            gain={1.8}
            threshold={0.1}
            dotScale={0.78}
            radius={120}
            ink={HERO_DOT_INK}
            inkOpacity={0.5}
            glyphs={BOTANICAL_GLYPHS}
            glyphFont={BOTANICAL_GLYPH_FONT}
            glyphScale={1.55}
            className="h-full w-full object-cover"
          />
        </div>

        {/* Soft monochrome photo backdrop on mobile */}
        <div className="pointer-events-none absolute inset-0 lg:hidden overflow-hidden opacity-25">
          <img src={heroHalftone} alt="" className="h-full w-full object-cover" />
        </div>

        {/* Top bar */}
        <div className="relative z-10 mx-auto flex h-20 max-w-7xl items-center justify-between gap-4 px-5 lg:px-10">
          <FloraLogo onClick={() => onSelectRole('SENDER')} />

          <div className="hidden lg:flex items-center gap-1" role="group" aria-label="Language">
            {LANG_MAP.map((l) => (
              <button
                key={l.id}
                type="button"
                onClick={() => onSetLang(l.id)}
                className={`px-2.5 py-1 font-mono text-[11px] uppercase tracking-[0.12em] transition-colors min-h-[32px] ${
                  lang === l.id ? 'bg-black text-white' : 'text-black/45 hover:text-black'
                }`}
              >
                {l.label}
              </button>
            ))}
          </div>

          <MonoActionButton label={s.cta} onClick={() => onSelectRole('SENDER')} />
        </div>

        {/* Center hero typography */}
        <div className="relative z-10 mx-auto flex min-h-[540px] lg:min-h-[620px] max-w-5xl flex-col items-center justify-center px-5 pb-16 pt-12 text-center">
          <p className="font-accent text-[20px] lg:text-[22px] italic leading-none text-black/55 mb-6">
            <LetterFade text={s.kicker} play delay={0.1} spread={0.7} />
          </p>

          <h1
            className="font-display font-light uppercase leading-[0.96] tracking-[-0.025em] text-black max-w-4xl"
            style={{ fontSize: 'clamp(2.65rem, 6.2vw, 5.5rem)', textWrap: 'balance' }}
          >
            <BlurWords text={s.headline} play delay={0.22} stagger={0.1} />
          </h1>

          <p className="mt-8 max-w-xl text-sm lg:text-[15px] leading-relaxed text-black/60">
            {s.sub}
          </p>

          {/* Primary role actions */}
          <div className="mt-10 flex w-full max-w-lg flex-col sm:flex-row items-stretch justify-center gap-3">
            <button
              type="button"
              onClick={() => onSelectRole('SENDER')}
              className="group flex flex-1 items-center justify-between bg-black px-5 py-4 text-left text-white transition-colors hover:bg-[#1b1b1b] min-h-[58px]"
            >
              <div>
                <span className="block font-mono text-[10px] uppercase tracking-[0.14em] text-white/55">
                  {s.createNote}
                </span>
                <span className="font-display text-lg font-light uppercase tracking-wide">
                  {s.create}
                </span>
              </div>
              <ArrowRight size={17} strokeWidth={1.5} className="transition-transform group-hover:translate-x-1" />
            </button>

            <button
              type="button"
              onClick={() => onSelectRole('FLORIST_SETUP')}
              className="group flex flex-1 items-center justify-between border border-black/20 bg-[#fafafa]/90 px-5 py-4 text-left text-black backdrop-blur-xs transition-colors hover:border-black hover:bg-white min-h-[58px]"
            >
              <div>
                <span className="block font-mono text-[10px] uppercase tracking-[0.14em] text-black/45">
                  {s.floristNote}
                </span>
                <span className="font-display text-lg font-light uppercase tracking-wide">
                  {s.florist}
                </span>
              </div>
              <ArrowRight size={17} strokeWidth={1.5} className="transition-transform group-hover:translate-x-1" />
            </button>
          </div>

          {/* Mobile language switcher */}
          <div className="mt-8 flex flex-wrap justify-center gap-1 lg:hidden">
            {LANG_MAP.map((l) => (
              <button
                key={l.id}
                type="button"
                onClick={() => onSetLang(l.id)}
                className={`px-2.5 py-1.5 font-mono text-[11px] uppercase min-h-[36px] ${
                  lang === l.id ? 'bg-black text-white' : 'text-black/45'
                }`}
              >
                {l.label}
              </button>
            ))}
          </div>
        </div>

        {/* Hero footnote bar */}
        <div className="relative z-10 mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 border-t border-black/[0.06] px-5 py-5 lg:px-10 font-display text-[11px] font-light uppercase tracking-[0.06em] text-black/70">
          <div className="flex items-center gap-4">
            <motion.span className="size-[7px] bg-black" {...popIn(true, 0.7)} />
            <span className="-rotate-[0.25deg]">
              <LetterFade text={s.leadLeft} play delay={0.65} />
            </span>
          </div>
          <div className="flex items-center gap-4">
            <span className="rotate-[0.25deg]">
              <LetterFade text={s.leadRight} play delay={0.8} />
            </span>
            <motion.span className="size-[7px] bg-black" {...popIn(true, 0.85)} />
          </div>
        </div>
      </section>

      {/* Manifesto Band on #ededed with drawing SVG grid */}
      <section className="relative w-full overflow-hidden bg-[#ededed] border-b border-black/10">
        <InlineSvg
          markup={HERO_GRID_SVG}
          fit
          spread={1.1}
          pulse={[1, 4, 9]}
          className="pointer-events-none absolute inset-0 size-full"
        />

        <div className="relative z-10 mx-auto grid max-w-7xl grid-cols-1 lg:grid-cols-12 gap-10 items-center px-5 py-20 lg:px-10 lg:py-28">
          <div className="lg:col-span-8">
            <h2
              className="font-display font-light uppercase leading-[1.02] tracking-[-0.02em] text-black"
              style={{ fontSize: 'clamp(2.1rem, 4.8vw, 4.2rem)' }}
            >
              <RevealLines lines={s.manifestoLines} stagger={0.1} />
            </h2>
          </div>

          <div className="lg:col-span-4 flex justify-center lg:justify-end">
            <div className="relative w-full max-w-[290px] border border-black/[0.08] bg-[#f1f1f1] p-4">
              <img
                src={tileBranch}
                alt="Botanical herbarium branch"
                className="aspect-[3/4] w-full object-contain mix-blend-darken"
              />
              <p className="mt-3 border-t border-black/10 pt-2.5 font-mono text-[10px] uppercase tracking-[0.12em] text-black/45 flex justify-between tabular-nums">
                <span>Specimen — 01</span>
                <span>Olea europaea</span>
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Specimen Cards Band on #f1f1f1 */}
      <section className="w-full bg-[#f1f1f1] py-20 lg:py-24">
        <div className="mx-auto max-w-7xl px-5 lg:px-10">
          <div className="flex items-baseline justify-between border-b border-black/10 pb-4 mb-10">
            <h3 className="font-display text-2xl font-light uppercase tracking-wide text-black">
              {s.specimenTitle}
            </h3>
            <span className="font-mono text-[11px] text-black/45 tabular-nums">01 — 03</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {s.cards.map((card: any, i: number) => (
              <motion.article
                key={card.no}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.08 }}
                transition={{ duration: 0.7, delay: i * 0.1, ease: [0.22, 1, 0.36, 1] }}
                className="flex flex-col border border-black/[0.08] bg-[#fafafa] transition-[border-color,box-shadow] duration-500 hover:border-black/25 hover:shadow-[0_14px_32px_-22px_rgba(0,0,0,0.35)]"
              >
                <div className="aspect-[4/3] w-full overflow-hidden border-b border-black/[0.06] bg-[#f1f1f1] flex items-center justify-center p-4">
                  <img
                    src={card.img}
                    alt={card.title}
                    className={`h-full w-full ${
                      card.blend ? 'object-contain mix-blend-darken' : 'object-cover'
                    }`}
                  />
                </div>
                <div className="flex flex-1 flex-col p-6">
                  <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-black/44 mb-2 tabular-nums">
                    No. {card.no}
                  </span>
                  <h4 className="font-display text-2xl font-light uppercase leading-tight text-black mb-3">
                    {card.title}
                  </h4>
                  <p className="text-sm leading-relaxed text-black/55 mt-auto">{card.desc}</p>
                </div>
              </motion.article>
            ))}
          </div>
        </div>
      </section>

      <div className="border-t border-black/10 bg-[#fafafa]">
        <StageFooterBar showWave={false} />
      </div>
    </div>
  );
};
