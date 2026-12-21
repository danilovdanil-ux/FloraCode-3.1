import React, { useState, useEffect } from 'react';
import { AppMode, Bouquet, Language } from './types';
import { EntryView } from './components/EntryView';
import { FloristInventorySetup } from './components/FloristInventorySetup';
import { SenderView } from './components/SenderView';
import { FloristView } from './components/FloristView';
import { ReceiverView } from './components/ReceiverView';
import { DictionaryView } from './components/DictionaryView';
import { ReadyBouquetsPanel } from './components/ReadyBouquetsPanel';
import { GlidingNavBar, ContactFooterGrid } from './components/SiteChrome';
import { Flower, PenTool, Smartphone, BookOpen } from 'lucide-react';

const STORAGE_KEY = 'floracode_app_state_v4';
const BOUQUET_STORAGE_KEY = 'floracode_active_bouquet_v1';

function readSavedState(): Partial<{
  mode: AppMode;
  uiLang: Language;
  globalInventory: string;
  draftMessage: string;
}> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function readSavedBouquet(): Bouquet | null {
  try {
    const raw = localStorage.getItem(BOUQUET_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Bouquet) : null;
  } catch {
    return null;
  }
}

export const TRANSLATIONS: Record<string, any> = {
  [Language.RUSSIAN]: {
    write: 'Послание',
    build: 'Сборка',
    scanner: 'Расшифровка',
    rules: 'Устав',
    composeCta: 'Послание',
    emptyQueue: 'Очередь заказов пуста',
    emptyQueueHint: 'Составьте послание, чтобы сформировать метафорический букет и технологическую карту.',
    createMsg: 'Написать послание',
    changeRole: 'На главную',
    scanHint: 'Создайте или откройте букет в разделе «Сборка», чтобы увидеть расшифровку адресата.',
    scanInactive: 'Нет активного букета для расшифровки',
  },
  [Language.ENGLISH]: {
    write: 'Compose',
    build: 'Assemble',
    scanner: 'Decode',
    rules: 'Standard',
    composeCta: 'Compose',
    emptyQueue: 'No active order yet',
    emptyQueueHint: 'Write a message to generate a metaphorical bouquet and florist specification.',
    createMsg: 'Compose message',
    changeRole: 'Home',
    scanHint: 'Create a bouquet first to preview the recipient decoding view.',
    scanInactive: 'No bouquet selected',
  },
  [Language.FRENCH]: {
    write: 'Écrire',
    build: 'Montage',
    scanner: 'Lecture',
    rules: 'Règles',
    composeCta: 'Écrire',
    emptyQueue: 'Aucun bouquet actif',
    emptyQueueHint: 'Rédigez un message pour générer un bouquet métaphorique.',
    createMsg: 'Créer un message',
    changeRole: 'Accueil',
    scanHint: 'Créez un bouquet pour afficher la lecture destinataire.',
    scanInactive: 'Aucun bouquet actif',
  },
  [Language.JAPANESE]: {
    write: '作成',
    build: '構成',
    scanner: '解読',
    rules: '規定',
    composeCta: '作成',
    emptyQueue: '注文がありません',
    emptyQueueHint: 'メッセージを入力して花束を生成してください。',
    createMsg: 'メッセージ作成',
    changeRole: 'ホーム',
    scanHint: 'ブーケを作成すると受取人の解読画面を確認できます。',
    scanInactive: '選択されたブーケはありません',
  },
  [Language.ARABIC]: {
    write: 'كتابة',
    build: 'تنسيق',
    scanner: 'فك الشفرة',
    rules: 'المعيار',
    composeCta: 'كتابة',
    emptyQueue: 'لا توجد طلبات نشطة',
    emptyQueueHint: 'اكتب رسالة لإنشاء باقة استعارية.',
    createMsg: 'إنشاء رسالة',
    changeRole: 'الرئيسية',
    scanHint: 'أنشئ باقة أولاً لمعاينة قراءة المستلم.',
    scanInactive: 'لا توجد باقة نشطة',
  },
  [Language.SPANISH]: {
    write: 'Escribir',
    build: 'Montaje',
    scanner: 'Lectura',
    rules: 'Reglas',
    composeCta: 'Escribir',
    emptyQueue: 'Sin pedidos activos',
    emptyQueueHint: 'Escribe un mensaje para generar un ramo metafórico.',
    createMsg: 'Crear mensaje',
    changeRole: 'Inicio',
    scanHint: 'Crea un ramo primero para ver la decodificación.',
    scanInactive: 'Ningún ramo activo',
  },
  [Language.GERMAN]: {
    write: 'Schreiben',
    build: 'Aufbau',
    scanner: 'Deutung',
    rules: 'Standard',
    composeCta: 'Schreiben',
    emptyQueue: 'Kein aktiver Auftrag',
    emptyQueueHint: 'Verfassen Sie eine Nachricht, um einen metaphorischen Strauß zu erstellen.',
    createMsg: 'Nachricht schreiben',
    changeRole: 'Startseite',
    scanHint: 'Erstellen Sie zuerst einen Strauß für die Empfängeransicht.',
    scanInactive: 'Kein Strauß ausgewählt',
  },
};

export default function App() {
  const [mode, setMode] = useState<AppMode>(() => readSavedState().mode || AppMode.ENTRY);
  const [uiLang, setUiLang] = useState<Language>(() => readSavedState().uiLang || Language.RUSSIAN);
  const [showInventorySetup, setShowInventorySetup] = useState(false);
  const [globalInventory, setGlobalInventory] = useState<string>(() => readSavedState().globalInventory || '');
  const [currentBouquet, setCurrentBouquet] = useState<Bouquet | null>(() => readSavedBouquet());
  const [draftMessage, setDraftMessage] = useState<string>(() => readSavedState().draftMessage || '');

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ mode, uiLang, globalInventory, draftMessage })
      );
    } catch {
      // ignore storage errors
    }
  }, [mode, uiLang, globalInventory, draftMessage]);

  useEffect(() => {
    try {
      if (currentBouquet) {
        localStorage.setItem(BOUQUET_STORAGE_KEY, JSON.stringify(currentBouquet));
      } else {
        localStorage.removeItem(BOUQUET_STORAGE_KEY);
      }
    } catch {
      try {
        if (currentBouquet) {
          localStorage.setItem(
            BOUQUET_STORAGE_KEY,
            JSON.stringify({ ...currentBouquet, imageUrl: undefined })
          );
        }
      } catch {
        // ignore storage errors
      }
    }
  }, [currentBouquet]);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [mode, showInventorySetup]);

  const t = TRANSLATIONS[uiLang] || TRANSLATIONS[Language.ENGLISH];

  const handleBouquetCreated = (bouquet: Bouquet) => {
    setCurrentBouquet(bouquet);
    setMode(AppMode.FLORIST);
  };

  const navItems = [
    { targetMode: AppMode.SENDER, label: t.write, icon: PenTool },
    { targetMode: AppMode.FLORIST, label: t.build, icon: Flower },
    { targetMode: AppMode.RECEIVER, label: t.scanner, icon: Smartphone },
    { targetMode: AppMode.DICTIONARY, label: t.rules, icon: BookOpen },
  ];

  if (mode === AppMode.ENTRY) {
    return (
      <main className="min-h-screen w-full overflow-x-clip bg-[#fafafa] text-black">
        {showInventorySetup ? (
          <FloristInventorySetup
            onComplete={(inv) => {
              setGlobalInventory(inv);
              setShowInventorySetup(false);
              setMode(AppMode.FLORIST);
            }}
            onBack={() => setShowInventorySetup(false)}
            lang={uiLang}
          />
        ) : (
          <EntryView
            lang={uiLang}
            onSetLang={setUiLang}
            onSelectRole={(role) =>
              role === 'SENDER' ? setMode(AppMode.SENDER) : setShowInventorySetup(true)
            }
          />
        )}
      </main>
    );
  }

  return (
    <div className="min-h-screen w-full bg-[#fafafa] text-black flex flex-col">
      <GlidingNavBar
        items={navItems.map((item) => ({
          id: item.targetMode,
          label: item.label,
          active: mode === item.targetMode,
          onClick: () => setMode(item.targetMode),
        }))}
        onHome={() => setMode(AppMode.ENTRY)}
        ctaLabel={t.composeCta}
        onCta={() => setMode(AppMode.SENDER)}
      />

      <main className="flex-1 w-full overflow-x-clip">
        <div className="mx-auto max-w-7xl px-5 py-10 lg:px-10 lg:py-14 pb-28 lg:pb-20">
          <div className="page-enter" key={mode}>
            {mode === AppMode.SENDER && (
              <SenderView
                lang={uiLang}
                inputText={draftMessage}
                setInputText={setDraftMessage}
                onBouquetCreated={handleBouquetCreated}
              />
            )}

            {mode === AppMode.FLORIST &&
              (currentBouquet ? (
                <FloristView
                  bouquet={currentBouquet}
                  initialInventory={globalInventory}
                  onInventoryChange={setGlobalInventory}
                  onBouquetUpdated={setCurrentBouquet}
                  lang={uiLang}
                />
              ) : (
                <div className="space-y-10">
                  <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5 border-b border-black/10 pb-8">
                    <div>
                      <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-black/45 mb-2">
                        Кабинет флориста
                      </p>
                      <h2 className="font-display text-3xl lg:text-5xl font-light uppercase text-black leading-[1.06]">
                        {t.emptyQueue}
                      </h2>
                      <p className="text-sm text-black/55 leading-relaxed mt-2 max-w-xl">
                        {t.emptyQueueHint} Или сразу соберите готовые букеты на утро и витрину из остатков ниже.
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-3 shrink-0">
                      <button
                        onClick={() => setMode(AppMode.SENDER)}
                        className="px-6 py-3.5 bg-black hover:bg-[#1b1b1b] text-white font-mono text-[11px] uppercase tracking-[0.12em] transition-colors min-h-[46px]"
                      >
                        {t.createMsg}
                      </button>
                      <button
                        onClick={() => setMode(AppMode.ENTRY)}
                        className="px-5 py-3.5 border border-black/15 hover:border-black font-mono text-[11px] uppercase tracking-[0.12em] text-black transition-colors min-h-[46px]"
                      >
                        {t.changeRole}
                      </button>
                    </div>
                  </div>

                  <ReadyBouquetsPanel
                    inventory={globalInventory}
                    onInventoryChange={setGlobalInventory}
                    onOpenBouquet={(b) => setCurrentBouquet(b)}
                    lang={uiLang}
                  />
                </div>
              ))}

            {mode === AppMode.RECEIVER &&
              (currentBouquet ? (
                <ReceiverView
                  bouquet={currentBouquet}
                  onPhotoGenerated={(url) =>
                    setCurrentBouquet((prev) => (prev ? { ...prev, imageUrl: url } : prev))
                  }
                  onReply={() => {
                    setMode(AppMode.SENDER);
                    setCurrentBouquet(null);
                    setDraftMessage('');
                  }}
                />
              ) : (
                <div className="mx-auto max-w-lg py-20 text-center">
                  <h2 className="font-display text-4xl font-light uppercase text-black mb-4">
                    {t.scanInactive}
                  </h2>
                  <p className="text-sm text-black/55 leading-relaxed mb-8">{t.scanHint}</p>
                  <button
                    onClick={() => setMode(AppMode.SENDER)}
                    className="px-6 py-3.5 bg-black hover:bg-[#1b1b1b] text-white font-mono text-[11px] uppercase tracking-[0.12em] transition-colors min-h-[46px]"
                  >
                    {t.createMsg}
                  </button>
                </div>
              ))}

            {mode === AppMode.DICTIONARY && <DictionaryView />}
          </div>
        </div>

        <ContactFooterGrid
          onCompose={() => setMode(AppMode.SENDER)}
          onDictionary={() => setMode(AppMode.DICTIONARY)}
        />
      </main>

      {/* Mobile Bottom Navigation */}
      <nav
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#fafafa]/95 backdrop-blur-md border-t border-black/10 h-16 px-2 grid grid-cols-4 items-center"
        aria-label="Мобильная навигация"
      >
        {navItems.map((item) => {
          const active = mode === item.targetMode;
          const Icon = item.icon;
          return (
            <button
              key={item.targetMode}
              onClick={() => setMode(item.targetMode)}
              className={`flex flex-col items-center justify-center gap-1 min-h-[48px] transition-colors ${
                active ? 'text-black' : 'text-black/40 hover:text-black'
              }`}
            >
              <Icon size={19} strokeWidth={active ? 2 : 1.5} />
              <span className="font-mono text-[9px] uppercase tracking-[0.06em] leading-none whitespace-nowrap">
                {item.label}
              </span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
