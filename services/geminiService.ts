import { Bouquet, BouquetComponent, MessageMode, AssemblyStyle, TranslationMode, Region, Language, ColorStrategy, Packaging, ConnotationMode, DefinitionStyle } from "../types";

export const ensureApiKeySelected = async (): Promise<boolean> => {
  return true;
};

export const translateTextToBouquet = async (
  text: string,
  mode: MessageMode,
  assembly: AssemblyStyle,
  transMode: TranslationMode,
  region: Region,
  language: Language,
  preferredQuantity: number,
  colorStrategy: ColorStrategy,
  packaging: Packaging,
  connotationMode: ConnotationMode = ConnotationMode.CLASSICAL,
  definitionStyle: DefinitionStyle = DefinitionStyle.LITERARY,
  customConnotations: string = '',
  targetParity: 'odd' | 'even' = 'odd'
): Promise<Bouquet> => {
  let res: Response;
  try {
    res = await fetch('/api/translate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        text,
        mode,
        assembly,
        transMode,
        region,
        language,
        preferredQuantity,
        colorStrategy,
        packaging,
        connotationMode,
        definitionStyle,
        customConnotations,
        targetParity
      })
    });
  } catch {
    throw new Error('Потеряно соединение с сервером (сеть или таймаут). Попробуйте ещё раз.');
  }

  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.error || `Server error: ${res.status}`);
  }

  return res.json();
};

export interface GenerateImageResult {
  imageUrl?: string;
  error?: string;
  quotaExceeded?: boolean;
  missingKey?: boolean;
  model?: string;
  provider?: string;
  prompt?: string;
}

export const generateBouquetImage = async (
  bouquet: Bouquet,
  stylePreset: 'dutch_still_life' | 'bright_studio' | 'moody_vintage' = 'dutch_still_life',
  provider: 'free' | 'recraft' = 'free'
): Promise<GenerateImageResult> => {
  try {
    const res = await fetch('/api/generate-image', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ bouquet, stylePreset, provider })
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      return {
        error: data.error || `Ошибка сервера: ${res.status}`,
        prompt: data.prompt,
      };
    }

    return {
      imageUrl: data.imageUrl || undefined,
      error: data.error,
      quotaExceeded: data.quotaExceeded,
      missingKey: data.missingKey,
      model: data.model,
      provider: data.provider,
      prompt: data.prompt
    };
  } catch (err: any) {
    console.warn('Image generation error:', err);
    return {
      error: err?.message || 'Сетевая ошибка при генерации студийного фото'
    };
  }
};

export const adaptBouquetToInventory = async (bouquet: Bouquet, inventory: string): Promise<Bouquet> => {
  const res = await fetch('/api/adapt-inventory', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ bouquet, inventory })
  });

  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.error || `Server error: ${res.status}`);
  }

  return res.json();
};

export const softenBouquet = async (bouquet: Bouquet): Promise<Bouquet> => {
  const res = await fetch('/api/soften', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ bouquet })
  });

  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.error || `Server error: ${res.status}`);
  }

  return res.json();
};

export const getFlowerSubstitutes = async (component: BouquetComponent): Promise<BouquetComponent[]> => {
  const res = await fetch('/api/substitutes', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ component })
  });

  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.error || `Server error: ${res.status}`);
  }

  return res.json();
};

export type ShowcasePurpose = 'showcase' | 'morning' | 'express';
export type ShowcaseMood = 'ANY' | 'ROMANTIC' | 'FRIENDLY' | 'FAMILY' | 'CORPORATE';
export type ShowcaseColorStrategy = 'ANY' | 'POLYCHROME' | 'CONTRAST' | 'ANALOGOUS' | 'MONOCHROME';
export type ShowcaseAssembly = 'ANY' | 'CLASSIC_ROUND' | 'ASYMMETRIC' | 'LINEAR' | 'CASCADE' | 'FRAME';

export interface ReadyBouquetsResponse {
  bouquets: Bouquet[];
  leftoverSummary: string;
  unitPriceRub: number;
  freeApplied: number;
  paidCount: number;
  totalPriceRub: number;
  freeReadyLimit: number;
  freeReadyUsed: number;
  freeReadyRemaining: number;
  demoMode?: boolean;
}

export const generateReadyBouquets = async (params: {
  inventory: string;
  count: number;
  purpose: ShowcasePurpose;
  mood?: ShowcaseMood;
  colorStrategy?: ShowcaseColorStrategy;
  assemblyStyle?: ShowcaseAssembly;
  targetParity: 'odd' | 'even';
  language?: Language;
  region?: Region;
  paymentId?: string;
}): Promise<ReadyBouquetsResponse> => {
  const res = await fetch('/api/ready-bouquets', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Ошибка сервера: ${res.status}`);
  }

  return data;
};
