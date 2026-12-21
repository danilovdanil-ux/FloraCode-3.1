import React, { useMemo, useState } from 'react';
import { Search, X } from 'lucide-react';
import {
  FLORA_CODE_31,
  FLORA_CODE_31_BY_ID,
  FLORA_CODE_31_EXAMPLES,
  BUD_STAGE_UI,
  COLLISION_RULES,
  COLOR_MODIFIER_UI,
  FCBudStage,
  FCColorModifier,
  FCSeason,
  LAYER_LABELS,
  NLP_CASCADE_STEPS,
  PHONEME_RULES_DISPLAY,
  PRICE_TIER_LABELS,
  PUNCTUATION_LABELS,
  ROLE_LABELS,
  SCALABILITY_RULES,
  SEASON_LABELS,
  STEM_TYPE_LABELS,
  MODULE_USED_LABELS,
} from '../data/floraCode31';

type DictTab = 'core' | 'modifiers' | 'acrophony' | 'syllabic' | 'syntax' | 'examples';
type SeasonFilter = 'all' | 'all_season' | FCSeason;

const TABS: { id: DictTab; label: string }[] = [
  { id: 'core', label: 'Ядро (40)' },
  { id: 'modifiers', label: 'Цвет и бутон' },
  { id: 'acrophony', label: 'Акрофония' },
  { id: 'syllabic', label: 'Слоги' },
  { id: 'syntax', label: 'Синтаксис и знаки' },
  { id: 'examples', label: 'Кейсы (4)' },
];

const SEASON_FILTERS: { id: SeasonFilter; label: string }[] = [
  { id: 'all', label: 'Все' },
  { id: 'all_season', label: 'Всесезонные' },
  { id: 'spring', label: 'Весна' },
  { id: 'summer', label: 'Лето' },
  { id: 'autumn', label: 'Осень' },
  { id: 'winter', label: 'Зима' },
];

export const DictionaryView: React.FC = () => {
  const [activeTab, setActiveTab] = useState<DictTab>('core');
  const [seasonFilter, setSeasonFilter] = useState<SeasonFilter>('all');
  const [coreQuery, setCoreQuery] = useState('');
  const [acroScript, setAcroScript] = useState<'ru' | 'lat'>('ru');
  const [acroQuery, setAcroQuery] = useState('');
  const [activeCaseId, setActiveCaseId] = useState<string>(FLORA_CODE_31_EXAMPLES[0].id);

  const filteredPlants = useMemo(() => {
    const q = coreQuery.trim().toLowerCase();
    return FLORA_CODE_31.semantic_core.filter((plant) => {
      if (seasonFilter === 'all_season' && plant.seasonality.length < 4) return false;
      if (
        seasonFilter !== 'all' &&
        seasonFilter !== 'all_season' &&
        !plant.seasonality.includes(seasonFilter)
      ) {
        return false;
      }
      if (!q) return true;
      return (
        plant.name_ru.toLowerCase().includes(q) ||
        plant.name_en.toLowerCase().includes(q) ||
        plant.botanical_name.toLowerCase().includes(q) ||
        plant.id.toLowerCase().includes(q) ||
        plant.concepts_ru.some((c) => c.toLowerCase().includes(q)) ||
        plant.concepts_en.some((c) => c.toLowerCase().includes(q))
      );
    });
  }, [seasonFilter, coreQuery]);

  const acroEntries = useMemo(() => {
    const source = acroScript === 'ru' ? FLORA_CODE_31.acrophonic_ru : FLORA_CODE_31.acrophonic_lat;
    const q = acroQuery.trim().toLowerCase();
    return Object.entries(source).filter(([letter, entry]) => {
      if (!q) return true;
      return (
        letter.toLowerCase().includes(q) ||
        entry.primary.toLowerCase().includes(q) ||
        entry.fallback.some((f) => f.toLowerCase().includes(q)) ||
        entry.note.toLowerCase().includes(q)
      );
    });
  }, [acroScript, acroQuery]);

  const activeExample =
    FLORA_CODE_31_EXAMPLES.find((c) => c.id === activeCaseId) || FLORA_CODE_31_EXAMPLES[0];

  const colorEntries = Object.entries(FLORA_CODE_31.color_modifiers) as Array<
    [FCColorModifier, (typeof FLORA_CODE_31.color_modifiers)[FCColorModifier]]
  >;
  const budEntries = Object.entries(FLORA_CODE_31.bud_stages) as Array<
    [FCBudStage, (typeof FLORA_CODE_31.bud_stages)[FCBudStage]]
  >;
  const punctEntries = Object.entries(FLORA_CODE_31.syntax_punctuation);

  return (
    <div className="max-w-5xl mx-auto">
      <header className="pb-8 border-b border-black/10 mb-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="font-accent text-lg italic text-black/50 mb-2">
            ( {FLORA_CODE_31.meta.standard} · Спецификация v{FLORA_CODE_31.meta.version} )
          </p>
          <h2 className="font-display text-4xl lg:text-5xl font-light uppercase tracking-[-0.02em] text-black">
            Устав и словарь
          </h2>
        </div>
        <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-black/45 tabular-nums sm:text-right">
          {FLORA_CODE_31.semantic_core.length} растений · 9 цветов · 5 стадий
          <br />
          33 RU / 26 LAT · {punctEntries.length} знаков
        </p>
      </header>

      <nav className="flex overflow-x-auto gap-7 border-b border-black/10 mb-10 editorial-scroll">
        {TABS.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`pb-3.5 font-mono text-[11px] uppercase tracking-[0.12em] whitespace-nowrap shrink-0 border-b-2 transition-colors ${
                active
                  ? 'border-black text-black'
                  : 'border-transparent text-black/45 hover:text-black'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </nav>

      {/* ==================== TAB 1: SEMANTIC CORE (40 PLANTS) ==================== */}
      {activeTab === 'core' && (
        <div className="space-y-10">
          <div className="space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="relative flex-1 max-w-md">
                <Search
                  size={15}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-black/35 pointer-events-none"
                />
                <input
                  type="text"
                  value={coreQuery}
                  onChange={(e) => setCoreQuery(e.target.value)}
                  placeholder="Поиск: растение, латынь или концепт..."
                  className="w-full bg-white border border-black/15 focus:border-black pl-10 pr-9 py-2.5 text-sm text-black placeholder:text-black/35 focus:outline-none min-h-[42px]"
                />
                {coreQuery && (
                  <button
                    type="button"
                    onClick={() => setCoreQuery('')}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-black/40 hover:text-black"
                    aria-label="Очистить поиск"
                  >
                    <X size={14} />
                  </button>
                )}
              </div>

              <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-black/45 tabular-nums">
                Найдено: {filteredPlants.length} из {FLORA_CODE_31.semantic_core.length}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-b border-black/10 pb-3">
              {SEASON_FILTERS.map((sf) => {
                const active = seasonFilter === sf.id;
                return (
                  <button
                    key={sf.id}
                    type="button"
                    onClick={() => setSeasonFilter(sf.id)}
                    className={`font-mono text-[10px] uppercase tracking-[0.12em] pb-1 border-b transition-colors ${
                      active
                        ? 'border-black text-black'
                        : 'border-transparent text-black/45 hover:text-black'
                    }`}
                  >
                    {sf.label}
                  </button>
                );
              })}
            </div>
          </div>

          {filteredPlants.length === 0 ? (
            <div className="py-16 text-center border-b border-black/10">
              <p className="font-display text-2xl font-light uppercase text-black/60 mb-2">
                Ничего не найдено
              </p>
              <button
                type="button"
                onClick={() => {
                  setCoreQuery('');
                  setSeasonFilter('all');
                }}
                className="font-mono text-[10px] uppercase tracking-[0.12em] text-black underline"
              >
                Сбросить фильтры
              </button>
            </div>
          ) : (
            <div className="divide-y divide-black/10 border-b border-black/10">
              {filteredPlants.map((plant) => {
                const seasonLabel =
                  plant.seasonality.length === 4
                    ? 'Всесезонный'
                    : plant.seasonality.map((s) => SEASON_LABELS[s]).join(', ');
                const fallbackNames = plant.fallback_ids
                  .map((id) => FLORA_CODE_31_BY_ID[id]?.name_ru || id)
                  .join(' · ');

                return (
                  <article key={plant.id} className="py-5 grid grid-cols-1 lg:grid-cols-12 gap-4">
                    <div className="lg:col-span-4 min-w-0">
                      <h3 className="font-display text-xl font-light uppercase text-black leading-snug">
                        {plant.name_ru}
                      </h3>
                      <p className="font-accent italic text-[17px] text-black/50 leading-snug">
                        {plant.botanical_name}
                      </p>
                      <p className="font-mono text-[10px] uppercase tracking-[0.08em] text-black/40 mt-2">
                        {ROLE_LABELS[plant.linguistic_role]} · {LAYER_LABELS[plant.spatial_layer]}
                      </p>
                    </div>

                    <div className="lg:col-span-5 space-y-2.5 min-w-0">
                      <p className="text-sm text-black leading-relaxed">
                        {plant.concepts_ru.join(' · ')}
                      </p>
                      <p className="font-mono text-[10px] uppercase tracking-[0.08em] text-black/45">
                        {STEM_TYPE_LABELS[plant.stem_type]} · {seasonLabel} ·{' '}
                        {plant.price_tier.map((t) => PRICE_TIER_LABELS[t]).join(' / ')}
                      </p>
                      {fallbackNames && (
                        <p className="text-xs text-black/45">
                          Замена: <span className="text-black/65">{fallbackNames}</span>
                        </p>
                      )}
                    </div>

                    <div className="lg:col-span-3 space-y-2.5 lg:text-right">
                      <div
                        className="flex flex-wrap lg:justify-end gap-1.5"
                        title="Доступные оттенки (ботанический фильтр)"
                      >
                        {plant.available_colors.map((c) => {
                          const ui = COLOR_MODIFIER_UI[c];
                          return (
                            <span
                              key={c}
                              className={`w-3.5 h-3.5 rounded-full shrink-0 ${
                                ui.border ? 'border border-black/30' : 'border border-black/10'
                              }`}
                              style={{ backgroundColor: ui.hex }}
                              title={ui.label}
                            />
                          );
                        })}
                      </div>
                      <p className="font-mono text-[10px] tracking-[0.04em] text-black/45 leading-relaxed">
                        {plant.available_stages.map((st) => BUD_STAGE_UI[st].label).join(' · ')}
                      </p>
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          <section className="bg-[#f1f1f1] border border-black/[0.08] p-6 space-y-4">
            <h3 className="font-display text-2xl font-light uppercase tracking-wide text-black">
              Правила разрешения коллизий
            </h3>
            <div className="divide-y divide-black/10">
              {COLLISION_RULES.map((rule) => (
                <div key={rule.title} className="py-3.5 first:pt-0 last:pb-0">
                  <p className="font-mono text-[11px] uppercase tracking-[0.1em] text-black mb-1">
                    {rule.title}
                  </p>
                  <p className="text-sm text-black/65 leading-relaxed">{rule.description}</p>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* ==================== TAB 2: COLOR & BUD MODIFIERS ==================== */}
      {activeTab === 'modifiers' && (
        <div className="space-y-12">
          <section>
            <h3 className="font-display text-2xl font-light uppercase tracking-wide text-black mb-2">
              Модуль 2А. Колористика (эмоциональная модальность)
            </h3>
            <p className="text-sm text-black/55 mb-6">
              Цвет выступает грамматическим аффиксом и сдвигает модальность выбранного растения.
            </p>
            <dl className="divide-y divide-black/10 border-t border-b border-black/10">
              {colorEntries.map(([code, meta]) => {
                const ui = COLOR_MODIFIER_UI[code];
                return (
                  <div
                    key={code}
                    className="py-4 grid grid-cols-1 md:grid-cols-12 gap-2 md:gap-4 items-center"
                  >
                    <dt className="md:col-span-3 flex items-center gap-3 font-display text-lg font-light uppercase text-black">
                      <span
                        className={`w-3.5 h-3.5 rounded-full shrink-0 ${
                          ui.border ? 'border border-black/30' : ''
                        }`}
                        style={{ backgroundColor: ui.hex }}
                      />
                      {ui.label}
                    </dt>
                    <dd className="md:col-span-4 font-mono text-[10px] uppercase tracking-[0.1em] text-black/50">
                      {ui.fnLabel}
                    </dd>
                    <dd className="md:col-span-5 text-sm text-black/75">{meta.meaning_ru}</dd>
                  </div>
                );
              })}
            </dl>
          </section>

          <section>
            <h3 className="font-display text-2xl font-light uppercase tracking-wide text-black mb-2">
              Модуль 2Б. Стадия бутона (время и вид)
            </h3>
            <p className="text-sm text-black/55 mb-6">
              Пять фаз развития растения кодируют грамматическое время действия.
            </p>
            <dl className="divide-y divide-black/10 border-t border-b border-black/10">
              {budEntries.map(([code, meta], idx) => {
                const ui = BUD_STAGE_UI[code];
                return (
                  <div
                    key={code}
                    className="py-5 grid grid-cols-1 md:grid-cols-12 gap-2 md:gap-4 items-baseline"
                  >
                    <dt className="md:col-span-4 font-display text-lg font-light uppercase text-black">
                      <span className="font-mono text-[11px] text-black/35 mr-2.5 tabular-nums">
                        0{idx + 1}
                      </span>
                      {ui.label}
                    </dt>
                    <dd className="md:col-span-3 font-mono text-[10px] uppercase tracking-[0.08em] text-black/55">
                      {ui.tenseLabel}
                    </dd>
                    <dd className="md:col-span-5 space-y-1">
                      <p className="text-sm text-black/80">{meta.meaning_ru}</p>
                      <p className="font-accent italic text-[16px] text-black/50">{ui.execution}</p>
                    </dd>
                  </div>
                );
              })}
            </dl>
          </section>

          <section className="bg-[#f1f1f1] border border-black/[0.08] p-6">
            <h4 className="font-mono text-[11px] uppercase tracking-[0.12em] text-black mb-2">
              Ботанический фильтр валидации
            </h4>
            <p className="text-sm text-black/65 leading-relaxed">
              Перед добавлением в состав проверяется, существует ли комбинация цвета и стадии у
              конкретного вида. Если сочетание невозможно в природе (например, синий подсолнух или
              сухоцвет из тюльпана), движок подбирает ближайшую допустимую стадию или заменяет вид
              по списку <span className="font-mono text-xs text-black">fallback_ids</span>.
            </p>
          </section>
        </div>
      )}

      {/* ==================== TAB 3: ACROPHONY RU 33 / LAT 26 ==================== */}
      {activeTab === 'acrophony' && (
        <div className="space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-black/10 pb-4">
            <div className="flex items-center gap-6">
              <button
                type="button"
                onClick={() => setAcroScript('ru')}
                className={`font-mono text-[11px] uppercase tracking-[0.12em] pb-1 border-b-2 transition-colors ${
                  acroScript === 'ru'
                    ? 'border-black text-black'
                    : 'border-transparent text-black/45 hover:text-black'
                }`}
              >
                Кириллица (33)
              </button>
              <button
                type="button"
                onClick={() => setAcroScript('lat')}
                className={`font-mono text-[11px] uppercase tracking-[0.12em] pb-1 border-b-2 transition-colors ${
                  acroScript === 'lat'
                    ? 'border-black text-black'
                    : 'border-transparent text-black/45 hover:text-black'
                }`}
              >
                Латиница (26)
              </button>
            </div>

            <div className="relative w-full sm:w-64">
              <Search
                size={14}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-black/35 pointer-events-none"
              />
              <input
                type="text"
                value={acroQuery}
                onChange={(e) => setAcroQuery(e.target.value)}
                placeholder="Буква или растение..."
                className="w-full bg-white border border-black/15 focus:border-black pl-9 pr-8 py-2 text-sm text-black placeholder:text-black/35 focus:outline-none min-h-[38px]"
              />
              {acroQuery && (
                <button
                  type="button"
                  onClick={() => setAcroQuery('')}
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-black/40 hover:text-black"
                  aria-label="Очистить"
                >
                  <X size={13} />
                </button>
              )}
            </div>
          </div>

          <div className="bg-[#f1f1f1] border border-black/[0.08] p-5 text-sm text-black/65 leading-relaxed space-y-1.5">
            <p>
              <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-black mr-2">
                Кластер:
              </span>
              Имена собственные, бренды и редкие слова собираются плотным кластером и обрамляются
              «кавычками» из зелени (листья монстеры, пальмы Хамедореи или аспарагус плюмозус).
            </p>
            <p>
              <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-black mr-2">
                Code-switching и диакритика:
              </span>
              Алфавит выбирается пословно (RU / LAT). Для знаков{' '}
              <span className="font-mono text-xs text-black">é, ü, ñ, ç, ơ</span> рядом с базовой
              буквой добавляется микро-акцент — 1 мелкий цветок ваксфлауэра или гипсофилы.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-10 border-t border-black/10">
            {acroEntries.map(([letter, entry]) => (
              <div
                key={letter}
                className="py-3.5 border-b border-black/10 grid grid-cols-12 gap-3 items-baseline"
              >
                <span className="col-span-2 font-display text-2xl font-light text-black">
                  {letter}
                </span>
                <div className="col-span-10 min-w-0">
                  <p className="text-sm text-black font-medium">{entry.primary}</p>
                  {entry.fallback.length > 0 && (
                    <p className="text-xs text-black/50 mt-0.5">
                      Резерв: {entry.fallback.join(' · ')}
                    </p>
                  )}
                  {entry.note && (
                    <p className="font-accent italic text-[15px] text-black/55 mt-0.5">
                      {entry.note}
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ==================== TAB 4: SYLLABIC STENOGRAPHY ==================== */}
      {activeTab === 'syllabic' && (
        <div className="space-y-12">
          <section>
            <h3 className="font-display text-2xl font-light uppercase tracking-wide text-black mb-2">
              Модуль 4. Фонетическое соответствие
            </h3>
            <p className="text-sm text-black/55 mb-6">
              Используется для служебных частей речи (предлогов, союзов, частиц), междометий и
              передачи ритма.
            </p>
            <dl className="divide-y divide-black/10 border-t border-b border-black/10">
              {PHONEME_RULES_DISPLAY.map((row) => (
                <div
                  key={row.kind}
                  className="py-4 grid grid-cols-1 md:grid-cols-12 gap-2 md:gap-4 items-baseline"
                >
                  <dt className="md:col-span-4 font-display text-lg font-light uppercase text-black">
                    {row.kind}
                  </dt>
                  <dd className="md:col-span-3 font-mono text-[10px] uppercase tracking-[0.08em] text-black/55">
                    {row.form}
                  </dd>
                  <dd className="md:col-span-5 text-sm text-black/70">{row.plants}</dd>
                </div>
              ))}
            </dl>
          </section>

          <section>
            <h3 className="font-display text-2xl font-light uppercase tracking-wide text-black mb-2">
              Смягчённое правило бутонов (для техкарт)
            </h3>
            <p className="text-sm text-black/55 mb-6">
              Защищает естественный габитус кустовой ветки: лишние мелкие бутоны не обрезаются.
            </p>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {FLORA_CODE_31.syllabic_rules.softened_bud_tiers.map((tier) => {
                const [minS, maxS] = tier.syllable_range;
                const label = maxS >= 99 ? `${minS}+ слогов` : `${minS}–${maxS} слога`;
                return (
                  <div
                    key={label}
                    className="bg-white border border-black/15 p-5 flex flex-col justify-between gap-4"
                  >
                    <div>
                      <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-black/45 mb-2">
                        {tier.stem_count === 1 ? '1 стебель / ветка' : `${tier.stem_count} ветки в паре`}
                      </p>
                      <h4 className="font-display text-2xl font-light uppercase text-black mb-3">
                        {label}
                      </h4>
                      <p className="text-sm text-black/70 leading-relaxed">{tier.instruction_ru}</p>
                    </div>
                    <p className="font-mono text-[10px] uppercase tracking-[0.1em] text-black/45 border-t border-black/10 pt-3 tabular-nums">
                      Ориентир: {tier.target_open_buds[1] >= 99 ? `${tier.target_open_buds[0]}+` : `${tier.target_open_buds[0]}–${tier.target_open_buds[1]}`} раскрыт. бут.
                    </p>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      )}

      {/* ==================== TAB 5: SYNTAX, PUNCTUATION, PARITY, SCALABILITY ==================== */}
      {activeTab === 'syntax' && (
        <div className="space-y-12">
          <section>
            <h3 className="font-display text-2xl font-light uppercase tracking-wide text-black mb-2">
              Модуль 5. Пунктуация из декоративной зелени
            </h3>
            <p className="text-sm text-black/55 mb-6">
              Знаки препинания и структурные паузы формируются живой листвой, травами и направлением
              стрел.
            </p>
            <dl className="divide-y divide-black/10 border-t border-b border-black/10">
              {punctEntries.map(([key, item]) => {
                const ui = PUNCTUATION_LABELS[key] || { symbol: key, title: key };
                return (
                  <div
                    key={key}
                    className="py-4 grid grid-cols-1 md:grid-cols-12 gap-2 md:gap-4 items-baseline"
                  >
                    <dt className="md:col-span-3 flex items-baseline gap-3">
                      <span className="font-mono text-base text-black w-14 shrink-0">
                        {ui.symbol}
                      </span>
                      <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-black/45">
                        {ui.title}
                      </span>
                    </dt>
                    <dd className="md:col-span-4 font-display text-base font-light uppercase text-black">
                      {item.name_ru}
                    </dd>
                    <dd className="md:col-span-5 text-sm text-black/65 leading-relaxed">
                      {item.instruction_ru}
                    </dd>
                  </div>
                );
              })}
            </dl>
          </section>

          <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-[#f1f1f1] border border-black/[0.08] p-6 space-y-3">
              <h3 className="font-display text-2xl font-light uppercase text-black">
                Закон чётности стеблей
              </h3>
              <p className="text-sm text-black/70 leading-relaxed">
                <strong className="font-medium text-black">Нечётное число</strong> — для позитивных
                и нейтральных посланий (sentiment &ge; 0). При необходимости парная сумма
                выравнивается добавлением 1 нейтрального листа салала или ветки фисташки.
              </p>
              <p className="text-sm text-black/70 leading-relaxed">
                <strong className="font-medium text-black">Чётное число</strong> — намеренно для
                траурных, агрессивных и негативных посланий (sentiment &lt; 0), при этом стрелы
                аспидистры направляются остриём вниз.
              </p>
            </div>

            <div className="bg-[#f1f1f1] border border-black/[0.08] p-6 space-y-3">
              <h3 className="font-display text-2xl font-light uppercase text-black">
                Архитектура SVO / Икебана
              </h3>
              <dl className="space-y-2.5 text-sm">
                <div className="flex justify-between gap-4 border-b border-black/10 pb-2">
                  <dt className="font-mono text-[10px] uppercase tracking-[0.1em] text-black/50">
                    Верх / фокусный центр
                  </dt>
                  <dd className="text-black text-right">Подлежащее (субъект)</dd>
                </div>
                <div className="flex justify-between gap-4 border-b border-black/10 pb-2">
                  <dt className="font-mono text-[10px] uppercase tracking-[0.1em] text-black/50">
                    Средний ярус / диагональ
                  </dt>
                  <dd className="text-black text-right">Сказуемое (вектор действия)</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="font-mono text-[10px] uppercase tracking-[0.1em] text-black/50">
                    Нижний ярус / база
                  </dt>
                  <dd className="text-black text-right">Дополнение (объект)</dd>
                </div>
              </dl>
            </div>
          </section>

          <section>
            <h3 className="font-display text-2xl font-light uppercase tracking-wide text-black mb-5">
              Конвейер обработки текста
            </h3>
            <div className="divide-y divide-black/10 border-t border-b border-black/10">
              {NLP_CASCADE_STEPS.map((item) => (
                <div
                  key={item.step}
                  className="py-4 grid grid-cols-1 md:grid-cols-12 gap-2 md:gap-4 items-baseline"
                >
                  <dt className="md:col-span-4 font-display text-lg font-light uppercase text-black">
                    <span className="font-mono text-[11px] text-black/35 mr-3 tabular-nums">
                      {item.step}
                    </span>
                    {item.title}
                  </dt>
                  <dd className="md:col-span-8 text-sm text-black/65 leading-relaxed">
                    {item.desc}
                  </dd>
                </div>
              ))}
            </div>
          </section>

          <section>
            <h3 className="font-display text-2xl font-light uppercase tracking-wide text-black mb-5">
              Масштабируемость на языки мира
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {SCALABILITY_RULES.map((item) => (
                <div key={item.family} className="bg-white border border-black/15 p-5">
                  <h4 className="font-mono text-[10px] uppercase tracking-[0.12em] text-black mb-2.5">
                    {item.family}
                  </h4>
                  <p className="text-sm text-black/65 leading-relaxed">{item.rule}</p>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* ==================== TAB 6: 4 WORKED EXAMPLES ==================== */}
      {activeTab === 'examples' && (
        <div className="space-y-8">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {FLORA_CODE_31_EXAMPLES.map((ex, idx) => {
              const active = ex.id === activeExample.id;
              return (
                <button
                  key={ex.id}
                  type="button"
                  onClick={() => setActiveCaseId(ex.id)}
                  className={`text-left p-4 border transition-colors ${
                    active
                      ? 'bg-black text-white border-black'
                      : 'bg-white text-black border-black/15 hover:border-black'
                  }`}
                >
                  <p
                    className={`font-mono text-[10px] uppercase tracking-[0.12em] mb-1.5 tabular-nums ${
                      active ? 'text-white/60' : 'text-black/45'
                    }`}
                  >
                    Кейс 0{idx + 1} · {ex.totalElements} шт. ·{' '}
                    {ex.parity === 'odd' ? 'нечёт' : 'чёт'}
                  </p>
                  <p className="font-display text-base font-light leading-snug">{ex.title}</p>
                </button>
              );
            })}
          </div>

          <article className="bg-white border border-black/15 p-6 lg:p-8 space-y-8">
            <header className="border-b border-black/10 pb-5">
              <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-black/45 mb-2">
                {activeExample.params}
              </p>
              <h3 className="font-accent italic text-3xl lg:text-4xl text-black leading-tight mb-2">
                {activeExample.title}
              </h3>
              <p className="text-sm text-black/60">
                {activeExample.subtitle} · Итого элементов:{' '}
                <strong className="font-medium text-black tabular-nums">
                  {activeExample.totalElements}
                </strong>{' '}
                ({activeExample.parity === 'odd' ? 'нечётное' : 'чётное'})
              </p>
            </header>

            <section>
              <h4 className="font-mono text-[10px] uppercase tracking-[0.14em] text-black/45 mb-3">
                01. Семантический разбор (Trace)
              </h4>
              <div className="divide-y divide-black/10 border-t border-b border-black/10">
                {activeExample.trace.map((row, i) => (
                  <div
                    key={`${row.token}-${i}`}
                    className="py-3 grid grid-cols-1 md:grid-cols-12 gap-2 md:gap-4 items-baseline text-sm"
                  >
                    <span className="md:col-span-2 font-medium text-black">{row.token}</span>
                    <span className="md:col-span-2 font-mono text-[10px] uppercase tracking-[0.08em] text-black/45">
                      {MODULE_USED_LABELS[row.module] || row.module}
                    </span>
                    <span className="md:col-span-3 font-mono text-xs text-black/80">
                      {row.decision}
                    </span>
                    <span className="md:col-span-5 text-black/65 leading-relaxed">{row.logic}</span>
                  </div>
                ))}
              </div>
            </section>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              <section className="space-y-3">
                <h4 className="font-mono text-[10px] uppercase tracking-[0.14em] text-black/45">
                  02. Техкарта для флориста
                </h4>
                <ul className="space-y-2 text-sm text-black/80 leading-relaxed">
                  {activeExample.techCard.map((line, i) => (
                    <li key={i} className="flex gap-2.5">
                      <span className="font-mono text-[11px] text-black/35 shrink-0 tabular-nums mt-0.5">
                        {i + 1}.
                      </span>
                      <span>{line}</span>
                    </li>
                  ))}
                </ul>
                <p className="text-xs text-black/55 bg-[#f1f1f1] border border-black/[0.08] p-3.5 mt-3 leading-relaxed">
                  {activeExample.assemblyNote}
                </p>
              </section>

              <section className="space-y-3">
                <h4 className="font-mono text-[10px] uppercase tracking-[0.14em] text-black/45">
                  03. Карточка-дешифратор (QR)
                </h4>
                <ul className="space-y-2.5 text-sm text-black/80 leading-relaxed border-t border-black/10 pt-3">
                  {activeExample.qrSummary.map((line, i) => (
                    <li key={i} className="font-accent italic text-[19px] text-black/80 leading-snug">
                      — {line}
                    </li>
                  ))}
                </ul>
              </section>
            </div>
          </article>
        </div>
      )}
    </div>
  );
};
