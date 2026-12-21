import React, { useState, useEffect } from 'react';
import { Bouquet, ConnotationMode, DefinitionStyle } from '../types';
import { FlowerCard } from './FlowerCard';
import { BouquetVisualizer } from './BouquetVisualizer';
import { Scan, MessageSquare, Share2, Check, Loader2 } from 'lucide-react';

interface ReceiverViewProps {
  bouquet: Bouquet;
  onReply: () => void;
  onPhotoGenerated?: (url: string) => void;
}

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

export const ReceiverView: React.FC<ReceiverViewProps> = ({
  bouquet,
  onReply,
  onPhotoGenerated,
}) => {
  const [step, setStep] = useState<'scan' | 'analyzing' | 'done'>('scan');
  const [photoUrl, setPhotoUrl] = useState<string | undefined>(bouquet.imageUrl);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setPhotoUrl(bouquet.imageUrl);
  }, [bouquet.id, bouquet.imageUrl]);

  useEffect(() => {
    if (step === 'analyzing') {
      const timer = setTimeout(() => setStep('done'), 900);
      return () => clearTimeout(timer);
    }
  }, [step]);

  const handleShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'Послание FloraCode',
          text: `Мне прислали зашифрованный букет: «${bouquet.originalMessage}»`,
          url: window.location.href,
        });
        return;
      } catch {
        // user cancelled or unavailable — fall through to clipboard
      }
    }

    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      setCopied(false);
    }
  };

  if (step === 'scan') {
    return (
      <div className="max-w-lg mx-auto py-16 lg:py-24 text-center">
        <button
          onClick={() => setStep('analyzing')}
          className="w-52 h-52 mx-auto border border-dashed border-black/25 hover:border-black bg-[#f1f1f1] flex flex-col items-center justify-center gap-4 transition-colors mb-10 group"
        >
          <Scan
            size={42}
            strokeWidth={1.2}
            className="text-black group-hover:scale-105 transition-transform"
          />
          <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-black/45 tabular-nums">
            Specimen #{bouquet.id.slice(-4)}
          </span>
        </button>

        <p className="font-accent text-lg italic text-black/50 mb-2">( Открыть послание )</p>
        <h1 className="font-display text-4xl lg:text-5xl font-light uppercase tracking-[-0.02em] text-black mb-4">
          Расшифровать букет
        </h1>
        <p className="text-sm text-black/55 leading-relaxed max-w-sm mx-auto mb-9">
          Наведите камеру на QR-карточку букета или откройте экземпляр вручную, чтобы прочесть состав, коннотации и дефиниции.
        </p>

        <button
          onClick={() => setStep('analyzing')}
          className="px-7 py-3.5 bg-black hover:bg-[#1b1b1b] text-white font-mono text-[11px] uppercase tracking-[0.14em] transition-colors min-h-[46px]"
        >
          Открыть расшифровку
        </button>
      </div>
    );
  }

  if (step === 'analyzing') {
    return (
      <div className="max-w-md mx-auto py-24 text-center space-y-4">
        <Loader2 size={26} className="animate-spin text-black mx-auto" />
        <h2 className="font-display text-3xl font-light uppercase text-black">Чтение состава...</h2>
        <p className="text-xs text-black/50">
          Восстанавливаем семантические связи между растениями и текстом.
        </p>
      </div>
    );
  }

  const analysis = bouquet.semanticAnalysis;

  return (
    <div className="space-y-10">
      <header className="max-w-4xl border-b border-black/10 pb-8">
        <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-black/45 tabular-nums mb-3">
          {bouquet.standard ? `${bouquet.standard} · ` : ''}Расшифровка образца #{bouquet.id.slice(-4)}
          {bouquet.targetParity && ` · ${bouquet.targetParity === 'even' ? 'чётное' : 'нечётное'}`}
          {bouquet.connotationMode && ` · ${CONNOTATION_LABELS[bouquet.connotationMode]} коннотация`}
          {bouquet.definitionStyle && ` · ${DEFINITION_LABELS[bouquet.definitionStyle]} дефиниция`}
        </p>
        <h1 className="font-accent italic text-4xl lg:text-6xl text-black leading-[1.08]">
          «{bouquet.originalMessage}»
        </h1>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        <aside className="lg:col-span-5 lg:sticky lg:top-24">
          <BouquetVisualizer
            key={bouquet.id}
            imageUrl={photoUrl}
            altText="Ваш букет"
            message={bouquet.originalMessage}
            bouquet={bouquet}
            onPhotoGenerated={(url) => {
              setPhotoUrl(url);
              onPhotoGenerated?.(url);
            }}
          />
        </aside>

        <div className="lg:col-span-7 space-y-10">
          {analysis && (
            <section className="bg-[#f1f1f1] border border-black/[0.08] p-6 lg:p-7">
              <h2 className="font-display text-2xl font-light uppercase tracking-wide text-black pb-3 border-b border-black/10 mb-5">
                Семантический разбор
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
                    Тон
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
                    <dt className="font-mono text-[10px] uppercase tracking-[0.12em] text-black/45 mb-1">
                      Ключевые концепты
                    </dt>
                    <dd className="font-display text-lg font-light uppercase text-black">
                      {analysis.keyConcepts.join(' · ')}
                    </dd>
                  </div>
                )}
              </dl>
            </section>
          )}

          <section>
            <div className="flex items-center justify-between border-b border-black/10 pb-3">
              <h2 className="font-display text-2xl font-light uppercase tracking-wide text-black">
                Анатомия смысла
              </h2>
              <button
                onClick={handleShare}
                className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.12em] text-black/50 hover:text-black transition-colors min-h-[36px]"
              >
                {copied ? <Check size={13} /> : <Share2 size={13} />}
                {copied ? 'Скопировано' : 'Поделиться'}
              </button>
            </div>

            <div className="divide-y divide-black/10">
              {bouquet.components.map((comp, idx) => (
                <FlowerCard key={`${bouquet.id}-${idx}`} component={comp} revealMeaning={true} />
              ))}
            </div>
          </section>

          <section className="space-y-5 border-t border-black/10 pt-6">
            {(bouquet.greenery?.length > 0 || bouquet.punctuation?.length > 0) && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                {bouquet.greenery?.length > 0 && (
                  <div>
                    <h3 className="font-mono text-[10px] uppercase tracking-[0.12em] text-black/45 mb-1">
                      Контекст (зелень)
                    </h3>
                    <p className="text-black leading-relaxed">{bouquet.greenery.join(' · ')}</p>
                  </div>
                )}
                {bouquet.punctuation?.length > 0 && (
                  <div>
                    <h3 className="font-mono text-[10px] uppercase tracking-[0.12em] text-black/45 mb-1">
                      Пунктуация
                    </h3>
                    <p className="text-black leading-relaxed">{bouquet.punctuation.join(' · ')}</p>
                  </div>
                )}
              </div>
            )}

            <p className="font-accent italic text-2xl text-black leading-snug border-t border-black/10 pt-5">
              «{bouquet.explanation}»
            </p>
          </section>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              onClick={onReply}
              className="px-6 py-3.5 bg-black hover:bg-[#1b1b1b] text-white font-mono text-[11px] uppercase tracking-[0.12em] inline-flex items-center gap-2 transition-colors min-h-[46px]"
            >
              <MessageSquare size={15} />
              Отправить ответный букет
            </button>
            <button
              onClick={handleShare}
              className="px-5 py-3.5 border border-black/15 hover:border-black bg-white text-black font-mono text-[11px] uppercase tracking-[0.12em] inline-flex items-center gap-2 transition-colors min-h-[46px]"
            >
              {copied ? <Check size={14} /> : <Share2 size={14} />}
              {copied ? 'Ссылка скопирована' : 'Поделиться'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
