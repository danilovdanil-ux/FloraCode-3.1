export enum AppMode {
  ENTRY = 'ENTRY',
  SENDER = 'SENDER',
  FLORIST = 'FLORIST',
  RECEIVER = 'RECEIVER',
  DICTIONARY = 'DICTIONARY',
}

export enum MessageMode {
  REGULAR = 'REGULAR',
  POISON = 'POISON',
  CORPORATE = 'CORPORATE',
  FRIENDLY = 'FRIENDLY',
  FAMILY = 'FAMILY',
  ROMANTIC = 'ROMANTIC',
}

export enum BudState {
  CLOSED = 'CLOSED',           // Будущее время / Намерение
  HALF = 'HALF',               // Настоящее длительное / Процесс
  FULL = 'FULL',               // Настоящее совершенное / Факт (вкл. reflexed)
  BERRIES_PODS = 'BERRIES_PODS', // Прошедшее результативное / Итог, плоды
  DRIED = 'DRIED',             // Прошедшее дальнее / Память, вечность
}

export enum AssemblyStyle {
  CLASSIC_ROUND = 'CLASSIC_ROUND',
  ASYMMETRIC = 'ASYMMETRIC',
  LINEAR = 'LINEAR',
  CASCADE = 'CASCADE',
  FRAME = 'FRAME',
}

export enum ColorStrategy {
  ANALOGOUS = 'ANALOGOUS',
  CONTRAST = 'CONTRAST',
  MONOCHROME = 'MONOCHROME',
  POLYCHROME = 'POLYCHROME',
}

export enum Packaging {
  FILM = 'FILM',
  KRAFT = 'KRAFT',
  CANVAS = 'CANVAS',
  HAT_BOX = 'HAT_BOX',
  BASKET = 'BASKET',
  WOOD_BOX = 'WOOD_BOX',
}

export enum TranslationMode {
  LETTERS = 'LETTERS',     // Буквенный шифр
  SYLLABLES = 'SYLLABLES', // Слоговое письмо
  WORDS = 'WORDS',         // Словарные логемы
  METAPHORS = 'METAPHORS', // Семантический перевод
}

export enum ConnotationMode {
  CLASSICAL = 'CLASSICAL',   // Классическая флориография
  POETIC = 'POETIC',         // Поэтические и эмоциональные ассоциации
  IRONIC = 'IRONIC',         // Ирония и двойное дно
  DIRECT = 'DIRECT',         // Прямое однозначное значение
  CULTURAL = 'CULTURAL',     // Культурно-мифологический контекст региона
}

export enum DefinitionStyle {
  LITERARY = 'LITERARY',           // Художественные дефиниции
  BOTANICAL = 'BOTANICAL',         // Ботанические (с латынью и морфологией)
  PSYCHOLOGICAL = 'PSYCHOLOGICAL', // Психологические (чувства и намерения)
  CONCISE = 'CONCISE',             // Лаконичные (одной точной фразой)
}

export enum Region {
  RUSSIA = 'RUSSIA',
  FRANCE = 'FRANCE',
  JAPAN = 'JAPAN',
  UAE = 'UAE',
  USA = 'USA',
  NETHERLANDS = 'NETHERLANDS',
  MEXICO = 'MEXICO',
  CHINA = 'CHINA',
  ITALY = 'ITALY',
  UK = 'UK',
  GERMANY = 'GERMANY',
  TURKEY = 'TURKEY',
  BRAZIL = 'BRAZIL',
  INDIA = 'INDIA',
  KOREA = 'KOREA',
}

export enum Language {
  RUSSIAN = 'RUSSIAN',
  ENGLISH = 'ENGLISH',
  FRENCH = 'FRENCH',
  JAPANESE = 'JAPANESE',
  ARABIC = 'ARABIC',
  SPANISH = 'SPANISH',
  GERMAN = 'GERMAN',
}

export interface SemanticAnalysis {
  coreIntent: string;
  emotionalTone: string;
  keyConcepts: string[];
  subtext: string;
  metaphorLogic: string;
  appliedConnotation: string;
  appliedDefinition: string;
}

export interface BouquetComponent {
  flowerType: string;
  latinName?: string;
  color: string;
  quantity: number;
  meaning: string;
  definition?: string;
  role: 'Topic' | 'Negation' | 'Action' | 'Question' | 'Hyperbole' | 'Finality';
  budState: BudState;
  letter?: string;
  originalType?: string;
  moduleUsed?: 'semantic_core' | 'acrophonic_ru' | 'acrophonic_lat' | 'syllabic' | 'syntax';
  spatialLayer?: string;
  floristNote?: string;
}

export interface Bouquet {
  id: string;
  originalMessage: string;
  components: BouquetComponent[];
  greenery: string[];
  punctuation: string[];
  style: string;
  assemblyStyle: AssemblyStyle;
  colorStrategy: ColorStrategy;
  packaging: Packaging;
  messageMode: MessageMode;
  translationMode?: TranslationMode;
  connotationMode?: ConnotationMode;
  definitionStyle?: DefinitionStyle;
  customConnotations?: string;
  semanticAnalysis?: SemanticAnalysis;
  region?: Region;
  language?: Language;
  totalPriceEstimate: number;
  explanation: string;
  imageUrl?: string;
  preferredQuantity?: number;
  standard?: string;
  sentimentPolarity?: 'positive_neutral' | 'negative_curse';
  targetParity?: 'odd' | 'even';
  showcaseTitle?: string;
  showcasePitch?: string;
  isReadyShowcase?: boolean;
}
