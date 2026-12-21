import React, { useState } from 'react';
import { ArrowLeft, Loader2 } from 'lucide-react';
import { Language } from '../types';

interface FloristInventorySetupProps {
  onComplete: (inventory: string) => void;
  onBack: () => void;
  lang?: Language;
}

export const FloristInventorySetup: React.FC<FloristInventorySetupProps> = ({ onComplete, onBack }) => {
  const [text, setText] = useState('');
  const [isSettingUp, setIsSettingUp] = useState(false);

  const handleSubmit = () => {
    setIsSettingUp(true);
    setTimeout(() => {
      onComplete(text);
      setIsSettingUp(false);
    }, 300);
  };

  return (
    <div className="min-h-screen bg-[#fafafa] flex items-center justify-center px-5 py-14">
      <div className="w-full max-w-xl">
        <button
          onClick={onBack}
          className="inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.12em] text-black/50 hover:text-black mb-10 transition-colors min-h-[36px]"
        >
          <ArrowLeft size={14} strokeWidth={1.5} />
          Назад
        </button>

        <p className="font-accent text-lg italic text-black/50 mb-2">( Склад и наличие )</p>
        <h2 className="font-display text-4xl lg:text-5xl font-light uppercase tracking-[-0.02em] text-black mb-4">
          Ассортимент склада
        </h2>
        <p className="text-sm text-black/60 leading-relaxed mb-8">
          Перечислите цветы и зелень в наличии — при адаптации заказа состав подстроится под ваш склад с сохранением смысла и коннотаций.
        </p>

        <div className="bg-white border border-black/15 p-5 mb-6 focus-within:border-black transition-colors">
          <label
            htmlFor="inventory-setup"
            className="block font-mono text-[10px] uppercase tracking-[0.14em] text-black/45 mb-3"
          >
            Текущее наличие
          </label>
          <textarea
            id="inventory-setup"
            autoFocus
            className="w-full bg-transparent border-none focus:ring-0 outline-none resize-none h-40 text-[15px] text-black placeholder:text-black/30 leading-relaxed"
            placeholder="Например: белые розы 20 шт, лаванда, гиперикум зелёный, эвкалипт цинерея, пионовидные кустовые розы..."
            value={text}
            onChange={(e) => setText(e.target.value)}
          />
          <div className="pt-3 border-t border-black/10 flex items-center justify-between font-mono text-[11px] text-black/45 tabular-nums">
            <span>
              {text.trim()
                ? `${text.trim().split(/[\n,]+/).filter(Boolean).length} поз.`
                : 'Список пуст'}
            </span>
            <span>{text.length} симв.</span>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <button
            onClick={handleSubmit}
            disabled={isSettingUp || !text.trim()}
            className="flex-1 bg-black hover:bg-[#1b1b1b] text-white py-4 px-6 font-mono text-[11px] uppercase tracking-[0.12em] transition-colors disabled:opacity-30 flex items-center justify-center gap-2 min-h-[48px]"
          >
            {isSettingUp && <Loader2 className="animate-spin" size={15} />}
            Перейти к сборке
          </button>
          <button
            onClick={() => onComplete('')}
            className="py-4 px-6 border border-black/15 text-black/60 hover:text-black hover:border-black font-mono text-[11px] uppercase tracking-[0.12em] transition-colors min-h-[48px]"
          >
            Пропустить
          </button>
        </div>
      </div>
    </div>
  );
};
