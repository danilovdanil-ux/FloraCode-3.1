import express from 'express';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import { GoogleGenAI } from '@google/genai';

// Load .env configuration without overriding already-injected environment variables
try {
  if (typeof (process as any).loadEnvFile === 'function' && fs.existsSync('.env')) {
    (process as any).loadEnvFile();
  } else if (fs.existsSync('.env')) {
    const envContent = fs.readFileSync('.env', 'utf-8');
    for (const line of envContent.split('\n')) {
      const match = line.match(/^\s*([\w.-]+)\s*=\s*(.*)?\s*$/);
      if (match) {
        const k = match[1];
        if (process.env[k]) continue;
        let val = (match[2] || '').trim();
        if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
          val = val.slice(1, -1);
        }
        process.env[k] = val;
      }
    }
  }
} catch {
  // Ignore env loading error if not present
}

const app = express();
const PORT = 3000;

app.use(express.json({ limit: '10mb' }));

// Models per current configuration
const TEXT_MODELS = ['gemini-3.5-flash-lite', 'gemini-helium'] as const;
const RECRAFT_MODEL = 'recraftv3';
const RECRAFT_API_URL = 'https://external.api.recraft.ai/v1/images/generations';

interface FreeFluxSpace {
  host: string;
  model: string;
  buildData: (prompt: string) => any[];
}

const FREE_FLUX_SPACES: FreeFluxSpace[] = [
  {
    host: 'black-forest-labs-flux-1-schnell.hf.space',
    model: 'FLUX.1-schnell',
    buildData: (prompt) => [prompt, 0, true, 768, 1024, 4],
  },
  {
    host: 'multimodalart-flux-1-merged.hf.space',
    model: 'FLUX.1-merged',
    buildData: (prompt) => [prompt, 0, true, 768, 1024, 3.5, 8],
  },
  {
    host: 'black-forest-labs-flux-1-dev.hf.space',
    model: 'FLUX.1-dev',
    buildData: (prompt) => [prompt, 0, true, 768, 1024, 3.5, 20],
  },
];

function getRecraftToken(): string | undefined {
  return process.env.RECRAFT_API_KEY || process.env.RECRAFT_API_TOKEN;
}

function truncatePrompt(prompt: string, maxLen = 1000): string {
  if (prompt.length <= maxLen) return prompt;
  const sliced = prompt.slice(0, maxLen);
  const lastSpace = sliced.lastIndexOf(' ');
  return (lastSpace > maxLen * 0.7 ? sliced.slice(0, lastSpace) : sliced).trim();
}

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

function buildBouquetImagePrompt(bouquet: any): string {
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

  return truncatePrompt(rawPrompt, 950);
}

async function generateWithFreeFlux(prompt: string): Promise<{ imageUrl: string; model: string; provider: string }> {
  let lastErr: any = null;

  for (const space of FREE_FLUX_SPACES) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 38_000);
    try {
      const postRes = await fetch(`https://${space.host}/gradio_api/call/infer`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ data: space.buildData(prompt) }),
        signal: controller.signal,
      });
      if (!postRes.ok) {
        const errBody = await postRes.text().catch(() => '');
        throw new Error(`${space.model} POST HTTP ${postRes.status} ${errBody.slice(0, 120)}`);
      }
      const postJson: any = await postRes.json();
      const eventId = postJson?.event_id;
      if (!eventId) {
        throw new Error(`${space.model} did not return event_id`);
      }

      const sseRes = await fetch(`https://${space.host}/gradio_api/call/infer/${eventId}`, {
        signal: controller.signal,
      });
      if (!sseRes.ok) {
        throw new Error(`${space.model} SSE HTTP ${sseRes.status}`);
      }
      const sseText = await sseRes.text();

      if (sseText.includes('event: error')) {
        const msgLine = sseText.split('\n').find((l) => l.startsWith('data:'))?.slice(5).trim() || '';
        const isQuotaOrNull = !msgLine || msgLine === 'null' || /quota|zerogpu|limit/i.test(msgLine);
        throw new Error(
          isQuotaOrNull
            ? 'Бесплатный GPU-рендер временно исчерпал лимит запросов. Попробуйте чуть позже или скопируйте готовый промпт ниже.'
            : `${space.model}: ${msgLine}`
        );
      }

      const dataLines = sseText
        .split('\n')
        .filter((l) => l.startsWith('data:'))
        .map((l) => l.slice(5).trim());

      let remoteImgUrl: string | null = null;
      for (let i = dataLines.length - 1; i >= 0; i--) {
        try {
          const parsed = JSON.parse(dataLines[i]);
          const first = Array.isArray(parsed) ? parsed[0] : parsed;
          if (first?.url && typeof first.url === 'string') {
            remoteImgUrl = first.url;
            break;
          }
          if (first?.path && typeof first.path === 'string') {
            remoteImgUrl = `https://${space.host}/gradio_api/file=${first.path}`;
            break;
          }
        } catch {
          // continue checking earlier SSE lines
        }
      }

      if (!remoteImgUrl) {
        throw new Error(`${space.model} returned no image URL`);
      }

      const imgRes = await fetch(remoteImgUrl, { signal: controller.signal });
      if (!imgRes.ok) {
        throw new Error(`Failed to fetch image bytes: HTTP ${imgRes.status}`);
      }
      const contentType = imgRes.headers.get('content-type') || 'image/webp';
      if (!contentType.startsWith('image/')) {
        throw new Error(`Unexpected image content-type: ${contentType}`);
      }
      const buf = Buffer.from(await imgRes.arrayBuffer());
      if (buf.length < 1024) {
        throw new Error('Generated image payload was unexpectedly small');
      }

      return {
        imageUrl: `data:${contentType.split(';')[0]};base64,${buf.toString('base64')}`,
        model: space.model,
        provider: 'free-flux',
      };
    } catch (err: any) {
      console.warn(`Free FLUX space ${space.host} failed:`, err?.message || err);
      lastErr = err;
    } finally {
      clearTimeout(timer);
    }
  }

  throw lastErr || new Error('Все бесплатные серверы рендера сейчас перегружены. Попробуйте через минуту.');
}

// Lazy Google GenAI client initialization with telemetry headers and timeout
function getGenAI(timeoutMs = 35_000) {
  const key = process.env.GEMINI_API_KEY || process.env.API_KEY;
  if (!key) {
    throw new Error('GEMINI_API_KEY environment variable is not set');
  }
  return new GoogleGenAI({
    apiKey: key,
    httpOptions: {
      timeout: timeoutMs,
      headers: {
        'User-Agent': 'aistudio-build',
      }
    }
  });
}

function cleanJsonString(str: string): string {
  return str.replace(/```json/g, '').replace(/```/g, '').trim();
}

function loadFloraCode31Summary(): string {
  try {
    const dictPath = path.join(process.cwd(), 'data', 'floraCode31.json');
    const raw = fs.readFileSync(dictPath, 'utf-8');
    const dict = JSON.parse(raw);

    const plants = (dict.semantic_core || [])
      .map((p: any) => {
        const seasons = Array.isArray(p.seasonality) ? p.seasonality.join('/') : 'all';
        const concepts = Array.isArray(p.concepts_ru) ? p.concepts_ru.slice(0, 4).join(', ') : '';
        const colors = Array.isArray(p.available_colors) ? p.available_colors.join(',') : '';
        const stages = Array.isArray(p.available_stages) ? p.available_stages.join(',') : '';
        return `${p.id}|${p.name_ru}(${p.botanical_name}): [${concepts}] role=${p.linguistic_role} layer=${p.spatial_layer} seasons=${seasons} colors=${colors} stages=${stages}`;
      })
      .join('\n');

    const punct = Object.entries(dict.syntax_punctuation || {})
      .map(([k, v]: [string, any]) => `${k}: ${v.name_ru} (${v.instruction_ru})`)
      .join('\n');

    const ruAcro = Object.entries(dict.acrophonic_ru || {})
      .map(([k, v]: [string, any]) => `${k}=${v.primary}`)
      .join(', ');

    const latAcro = Object.entries(dict.acrophonic_lat || {})
      .map(([k, v]: [string, any]) => `${k}=${v.primary}`)
      .join(', ');

    return `
CORE LEXICON (40 plants — prefer these exact species and obey available colors & stages):
${plants}

PUNCTUATION (Module 5 foliage):
${punct}

ACROPHONY RU (Module 3-RU): ${ruAcro}
ACROPHONY LAT (Module 3-LAT): ${latAcro}
Diacritics rule: ${dict.diacritics_rule?.accent_marker || '1 tiny floret of waxflower or gypsophila next to base letter flower'}.
`;
  } catch (err) {
    console.warn('Could not load data/floraCode31.json for system instruction:', err);
    return '';
  }
}

const FLORA_CODE_31_SUMMARY = loadFloraCode31Summary();

const SYSTEM_INSTRUCTION = `
You are the FloraCode 3.1 (Spec v1.2) Core Engine. Translate natural-language text into a botanically valid, commercially real floral composition using the three-level linguistic pipeline, while honoring the requested connotation mode, definition style, and optional custom connotation notes.

NLP CASCADE & THREE LINGUISTIC LEVELS:
1. Sentiment & Syntax Analyzer: determine emotional polarity ('positive_neutral' for sentiment >= 0, 'negative_curse' for curses/breakups/grief/sentiment < 0), extract sentences and punctuation (Module 5), tense (Module 2B), and color modality (Module 2A).
2. Level 3 — Semantic Core (Module 1): match lemmas/idioms against the 40-plant FloraCode 3.1 core below; apply seasonal & budget fallbacks when needed. Merge analytical tense + verb (e.g. "буду помнить" -> carnation, CLOSED) and absorb soft adverbs as color modifiers (e.g. "нежно" -> pink).
3. Level 1 — Acrophony (Module 3-RU / 3-LAT): encode proper nouns (NER), brands, and unknown words letter-by-letter into a tight cluster framed in foliage "quotes" (Monstera / Chamaedorea Palm / Asparagus Plumosus). Support seamless RU/LAT code-switching; mark diacritics with 1 tiny waxflower or gypsophila floret.
4. Level 2 — Syllabic Stenography (Module 4): encode prepositions/conjunctions/particles/interjections using the softened bud rule:
   - 1–2 syllables: 1 single bloom or 1 compact spray offshoot (target 1–2 open buds)
   - 3–5 syllables: 1 full spray branch (target 3–5 open buds; keep small closed buds intact)
   - 6+ syllables: 2 paired spray branches tied at the base (6+ open buds total)

MORPHOLOGICAL MODIFIERS:
Module 2A (Color modality):
- white: zero article / infinitive (truth, purity, no hidden motives)
- red: intensifier / imperative (passion, vitality, insistence)
- pink: diminutive (tenderness, thrill, budding affection, softening)
- yellow: extraversion vector (energy, light, joy, open communication)
- orange: active participle (dynamics, enthusiasm, success, drive)
- blue: stabilizer (calmness, trust, loyalty, infinity)
- purple: complexifier (depth, mystery, respect, distance)
- burgundy_black: drama superlative (doom, fatal depth, aggression, grief)
- green: incubator (growth, renewal, hope, potential)

Module 2B (Bud stage = grammatical tense):
- CLOSED (closed_bud): Future (intention, expectation, potential)
- HALF (half_open): Present Continuous (ongoing process right now)
- FULL (full_bloom): Present Perfect (accomplished fact, openness; note reflexed rose technique when appropriate)
- BERRIES_PODS (berries_pods): Past Resultative (materialized outcome — e.g. Hypericum branch, Ilex, decorative pumpkin)
- DRIED (dried): Past Perfect / Eternal (memory, nostalgia, immutability)

BOTANICAL VALIDATION & COLLISION RULES (STRICT):
1. Only assign colors and bud stages that exist in the selected plant's available_colors and available_stages (no blue sunflower, no dried tulip). If incompatible, pick the nearest valid fallback species.
2. Limonium Caspia (Limonium latifolium) is ONLY for nostalgia/filler haze; Statice (Limonium sinuatum) is ONLY for eternity/immutability.
3. Hypericum: a whole berried branch = semantic concept "outcome/result" (BERRIES_PODS); 1 single berry near the edge = punctuation (period or dot under question mark).
4. Exclamation mark (!): rolled Aspidistra leaf arrow pointing UP for positive/neutral, DOWN for negative/curses.

CULTURAL STEM-PARITY LAW (CRITICAL):
- If 'targetParity' is explicitly requested ('odd' or 'even'), STRICTLY obey that requested parity regardless of sentiment.
- Otherwise default to 'odd' for positive/neutral messages (Russian default tradition) and 'even' for harsh curses/mourning.
- IMPORTANT: Count parity ONLY by the sum of flower 'components[].quantity' (large main blooms). NEVER rely on greenery branches (salal/pistacia) to balance parity — balance by adding +1 flower bloom to a main flower component.
- Aim near 'preferredQuantity', ensuring the total sum of component quantities obeys 'targetParity'.

TWO-STAGE SEMANTIC OUTPUT (MANDATORY):
Stage 1 — Populate 'semanticAnalysis':
  - coreIntent, emotionalTone, keyConcepts (2–5), subtext, metaphorLogic, appliedConnotation, appliedDefinition.
Stage 2 — Populate 'sentimentPolarity', 'targetParity', 'components', 'greenery', 'punctuation', 'explanation':
  - For each component provide 'flowerType', 'latinName' (binomial), 'color', 'quantity', 'meaning' (contextual meaning inside this message), 'definition' (in 'definitionStyle'), 'budState' ('CLOSED'|'HALF'|'FULL'|'BERRIES_PODS'|'DRIED'), 'role', and optionally 'moduleUsed', 'spatialLayer' ('top_center'|'mid_diagonal'|'base_bottom'|'filler'), and concise 'floristNote' (assembly/technique tip, e.g. reflexed petals or upward/downward arrow).

CONNOTATION MODES ('connotationMode'):
- CLASSICAL: Traditional floriography nuances.
- POETIC: Elevated imagery and evocative metaphors.
- IRONIC: Subtle ambiguity, bittersweet contrasts, polite double-entendre.
- DIRECT: Plain, unambiguous symbolism.
- CULTURAL: Regional folklore, mythology, and symbolism of 'region'.

DEFINITION STYLES ('definitionStyle'):
- LITERARY: Expressive editorial prose.
- BOTANICAL: Real botany, morphology, origin, and Latin taxonomy.
- PSYCHOLOGICAL: Interpersonal intent, boundaries, affection, emotional dynamics.
- CONCISE: Crisp one-phrase lexical definitions.

CONSTRAINTS:
- Respond in the requested 'language'. Write 'flowerType' and 'color' as human-readable localized names in that language (e.g. in RUSSIAN: "Астильба", "Роза кустовая", "Эрингиум", "Бордовый / чёрный", "Розовый" — NEVER output raw snake_case IDs like "astilbe", "rose_spray", or "burgundy_black").
- Assembly Style: CLASSIC_ROUND, ASYMMETRIC, LINEAR, CASCADE, FRAME.
- Color Strategy: ANALOGOUS, CONTRAST, MONOCHROME, POLYCHROME.
- Packaging: FILM, KRAFT, CANVAS, HAT_BOX, BASKET, WOOD_BOX.
- Translation Modes: LETTERS (populate 'letter' per flower), SYLLABLES, WORDS, METAPHORS.
${FLORA_CODE_31_SUMMARY}
`;

const bouquetSchema: Record<string, any> = {
  type: 'object',
  properties: {
    id: { type: 'string' },
    originalMessage: { type: 'string' },
    messageMode: { type: 'string', enum: ['REGULAR', 'POISON', 'CORPORATE', 'FRIENDLY', 'FAMILY', 'ROMANTIC'] },
    sentimentPolarity: { type: 'string', enum: ['positive_neutral', 'negative_curse'] },
    targetParity: { type: 'string', enum: ['odd', 'even'] },
    style: { type: 'string' },
    assemblyStyle: { type: 'string', enum: ['CLASSIC_ROUND', 'ASYMMETRIC', 'LINEAR', 'CASCADE', 'FRAME'] },
    colorStrategy: { type: 'string', enum: ['ANALOGOUS', 'CONTRAST', 'MONOCHROME', 'POLYCHROME'] },
    packaging: { type: 'string', enum: ['FILM', 'KRAFT', 'CANVAS', 'HAT_BOX', 'BASKET', 'WOOD_BOX'] },
    totalPriceEstimate: { type: 'integer' },
    explanation: { type: 'string' },
    semanticAnalysis: {
      type: 'object',
      properties: {
        coreIntent: { type: 'string' },
        emotionalTone: { type: 'string' },
        keyConcepts: { type: 'array', items: { type: 'string' } },
        subtext: { type: 'string' },
        metaphorLogic: { type: 'string' },
        appliedConnotation: { type: 'string' },
        appliedDefinition: { type: 'string' },
      },
      required: ['coreIntent', 'emotionalTone', 'keyConcepts', 'subtext', 'metaphorLogic', 'appliedConnotation', 'appliedDefinition']
    },
    greenery: { type: 'array', items: { type: 'string' } },
    punctuation: { type: 'array', items: { type: 'string' } },
    components: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          flowerType: { type: 'string' },
          latinName: { type: 'string' },
          color: { type: 'string' },
          quantity: { type: 'integer' },
          meaning: { type: 'string' },
          definition: { type: 'string' },
          budState: { type: 'string', enum: ['CLOSED', 'HALF', 'FULL', 'BERRIES_PODS', 'DRIED'] },
          letter: { type: 'string' },
          role: { type: 'string', enum: ['Topic', 'Negation', 'Action', 'Question', 'Hyperbole', 'Finality'] },
          moduleUsed: { type: 'string', enum: ['semantic_core', 'acrophonic_ru', 'acrophonic_lat', 'syllabic', 'syntax'] },
          spatialLayer: { type: 'string' },
          floristNote: { type: 'string' },
        },
        required: ['flowerType', 'color', 'quantity', 'meaning', 'definition', 'budState', 'role']
      }
    }
  },
  required: ['semanticAnalysis', 'sentimentPolarity', 'targetParity', 'components', 'greenery', 'punctuation', 'style', 'explanation', 'messageMode', 'assemblyStyle', 'colorStrategy', 'packaging']
};

// Calls Gemini via Interactions API across fast, reliable text models
async function callGeminiText(
  prompt: string,
  schema: Record<string, any>,
  systemPrompt = SYSTEM_INSTRUCTION
): Promise<string> {
  const ai = getGenAI(18_000);
  let lastError: any = null;

  for (const model of TEXT_MODELS) {
    try {
      const interaction = await ai.interactions.create({
        model,
        input: prompt,
        system_instruction: systemPrompt,
        store: false,
        generation_config: model === 'gemini-helium' ? { thinking_level: 'low' } : undefined,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema,
        },
      });
      const text = interaction.output_text?.trim();
      if (text) {
        return text;
      }
    } catch (err: any) {
      console.warn(`Text model ${model} failed:`, err?.status || '', err?.message || err);
      lastError = err;
    }
  }
  throw lastError || new Error('All text models failed');
}

function formatApiError(err: any, fallback: string): string {
  const msg = String(err?.message || '');
  if (err?.status === 403 || msg.includes('PERMISSION_DENIED')) {
    return 'Нет доступа к модели (403). Проверьте API-ключ в Settings > Secrets.';
  }
  if (msg.includes('API_KEY_INVALID') || err?.status === 401) {
    return 'Неверный API-ключ. Проверьте ключ в Settings > Secrets.';
  }
  if (err?.status === 429 || msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED') || msg.includes('quota')) {
    return 'Превышена квота или требуется платный API-ключ с активным биллингом.';
  }
  if (msg.toLowerCase().includes('timeout') || msg.toLowerCase().includes('aborted')) {
    return 'Превышено время ожидания ответа от нейросети. Попробуйте ещё раз.';
  }
  return err?.message || fallback;
}

// ================= API ROUTES =================

app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    freeApiAvailable: !!(process.env.GEMINI_API_KEY || process.env.API_KEY),
    freeImageAvailable: true,
    freeImageProvider: 'huggingface-flux',
    recraftConfigured: !!getRecraftToken(),
    textModel: TEXT_MODELS[0],
    imageModel: FREE_FLUX_SPACES[0].model,
  });
});

function enforceFlowerParity(data: any, desiredParity?: string): any {
  const parity: 'odd' | 'even' = desiredParity === 'even' ? 'even' : 'odd';
  const components = Array.isArray(data?.components) ? data.components : [];
  if (components.length === 0) {
    return { ...data, targetParity: parity };
  }

  const total = components.reduce((sum: number, c: any) => sum + (Number(c?.quantity) || 0), 0);
  const isEven = total % 2 === 0;
  const wantEven = parity === 'even';

  if (isEven !== wantEven) {
    // Prefer adding +1 bloom to the primary focal/Topic flower component (never greenery)
    let idx = components.findIndex((c: any) => c?.role === 'Topic' && (Number(c?.quantity) || 0) > 0);
    if (idx === -1) idx = 0;
    const target = { ...components[idx] };
    target.quantity = (Number(target.quantity) || 0) + 1;
    const note = parity === 'odd'
      ? '+1 цветок для нечётного числа бутонов'
      : '+1 цветок для чётного числа бутонов';
    target.floristNote = target.floristNote ? `${target.floristNote}; ${note}` : note;
    const updated = [...components];
    updated[idx] = target;
    return {
      ...data,
      components: updated,
      targetParity: parity,
    };
  }

  return {
    ...data,
    targetParity: parity,
  };
}

app.post('/api/translate', async (req, res) => {
  try {
    const {
      text,
      mode,
      assembly,
      transMode,
      region,
      language,
      preferredQuantity,
      colorStrategy,
      packaging,
      connotationMode = 'CLASSICAL',
      definitionStyle = 'LITERARY',
      customConnotations = '',
      targetParity = 'odd'
    } = req.body;

    if (!text || typeof text !== 'string' || !text.trim()) {
      return res.status(400).json({ error: 'Text is required' });
    }

    const desiredParity: 'odd' | 'even' = targetParity === 'even' ? 'even' : 'odd';
    const customNote = typeof customConnotations === 'string' && customConnotations.trim()
      ? `\nCustom connotation & nuance directives: "${customConnotations.trim()}"`
      : '';

    const prompt = `Perform FloraCode 3.1 semantic parsing and generate a botanically valid bouquet.
Region: ${region}. Target flower bloom count: ${preferredQuantity}.
REQUIRED PARITY (strictly by summing components[].quantity — large flowers only, NOT greenery): ${desiredParity.toUpperCase()} (${desiredParity === 'odd' ? 'odd number of flowers' : 'even number of flowers'}).
Mode: ${mode}. Assembly: ${assembly}. Color Strategy: ${colorStrategy}. Packaging: ${packaging}.
Translation Mode: ${transMode}. Language: ${language}.
Connotation Mode: ${connotationMode}. Definition Style: ${definitionStyle}.${customNote}
Text to encode: "${text.trim()}".`;

    const rawJson = await callGeminiText(prompt, bouquetSchema);
    const parsed = JSON.parse(cleanJsonString(rawJson || '{}'));
    const data = enforceFlowerParity(parsed, desiredParity);

    res.json({
      ...data,
      id: Date.now().toString(),
      standard: 'FloraCode 3.1',
      originalMessage: text,
      translationMode: transMode,
      connotationMode,
      definitionStyle,
      customConnotations: typeof customConnotations === 'string' ? customConnotations.trim() : '',
      region,
      language,
      preferredQuantity
    });
  } catch (err: any) {
    console.error('API /api/translate error:', err);
    res.status(err?.status && err.status >= 400 && err.status < 600 ? err.status : 500).json({
      error: formatApiError(err, 'Failed to encode message into bouquet')
    });
  }
});

app.post('/api/adapt-inventory', async (req, res) => {
  try {
    const { bouquet, inventory } = req.body;
    if (!bouquet || !inventory) {
      return res.status(400).json({ error: 'Bouquet and inventory are required' });
    }
    const customNote = bouquet.customConnotations
      ? ` Custom connotations: "${bouquet.customConnotations}".`
      : '';
    const desiredParity: 'odd' | 'even' = bouquet.targetParity === 'even' ? 'even' : 'odd';
    const prompt = `Adapt to region ${bouquet.region} inventory: "${inventory}". Original message intent: "${bouquet.originalMessage}".
Maintain: Assembly ${bouquet.assemblyStyle}, Strategy ${bouquet.colorStrategy}, Packaging ${bouquet.packaging}, Flower count: ${bouquet.preferredQuantity || 7}, Required parity: ${desiredParity.toUpperCase()} (count flowers only, add +1 flower if needed), Language: ${bouquet.language || 'RUSSIAN'}.
Connotation Mode: ${bouquet.connotationMode || 'CLASSICAL'}. Definition Style: ${bouquet.definitionStyle || 'LITERARY'}.${customNote}`;

    const rawJson = await callGeminiText(prompt, bouquetSchema);
    const data = enforceFlowerParity(JSON.parse(cleanJsonString(rawJson || '{}')), desiredParity);

    res.json({
      ...data,
      id: bouquet.id,
      standard: 'FloraCode 3.1',
      originalMessage: bouquet.originalMessage,
      translationMode: bouquet.translationMode,
      connotationMode: bouquet.connotationMode,
      definitionStyle: bouquet.definitionStyle,
      customConnotations: bouquet.customConnotations,
      language: bouquet.language,
      preferredQuantity: bouquet.preferredQuantity
    });
  } catch (err: any) {
    console.error('API /api/adapt-inventory error:', err);
    res.status(500).json({ error: formatApiError(err, 'Failed to adapt bouquet to inventory') });
  }
});

app.post('/api/soften', async (req, res) => {
  try {
    const { bouquet } = req.body;
    if (!bouquet) {
      return res.status(400).json({ error: 'Bouquet data is required' });
    }
    const desiredParity: 'odd' | 'even' = bouquet.targetParity === 'even' ? 'even' : 'odd';
    const customNote = bouquet.customConnotations
      ? ` Custom connotations: "${bouquet.customConnotations}".`
      : '';
    const prompt = `Modify this bouquet to have "softer" meanings while keeping the message "${bouquet.originalMessage}". Replace aggressive flowers with more delicate ones.
Region: ${bouquet.region}. Flower count: ${bouquet.preferredQuantity || 7}. Required parity: ${desiredParity.toUpperCase()} (count flowers only, add +1 flower if needed). Language: ${bouquet.language || 'RUSSIAN'}.
Connotation Mode: ${bouquet.connotationMode || 'CLASSICAL'}. Definition Style: ${bouquet.definitionStyle || 'LITERARY'}.${customNote}`;

    const rawJson = await callGeminiText(prompt, bouquetSchema);
    const data = enforceFlowerParity(JSON.parse(cleanJsonString(rawJson || '{}')), desiredParity);

    res.json({
      ...data,
      id: bouquet.id,
      standard: 'FloraCode 3.1',
      originalMessage: bouquet.originalMessage,
      translationMode: bouquet.translationMode,
      connotationMode: bouquet.connotationMode,
      definitionStyle: bouquet.definitionStyle,
      customConnotations: bouquet.customConnotations,
      language: bouquet.language,
      preferredQuantity: bouquet.preferredQuantity
    });
  } catch (err: any) {
    console.error('API /api/soften error:', err);
    res.status(500).json({ error: formatApiError(err, 'Failed to soften bouquet') });
  }
});

app.post('/api/substitutes', async (req, res) => {
  try {
    const { component } = req.body;
    if (!component?.flowerType) {
      return res.status(400).json({ error: 'Component data is required' });
    }
    const schema: Record<string, any> = {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          flowerType: { type: 'string' },
          color: { type: 'string' },
          meaning: { type: 'string' },
        },
        required: ['flowerType', 'color', 'meaning']
      }
    };

    const prompt = `Find 3 local substitutes for ${component.flowerType} in ${component.color} that carry similar floriography meaning (${component.meaning || 'similar symbolism'}).`;
    const rawJson = await callGeminiText(prompt, schema);
    const data = JSON.parse(cleanJsonString(rawJson || '[]'));
    res.json(data);
  } catch (err: any) {
    console.error('API /api/substitutes error:', err);
    res.status(500).json({ error: formatApiError(err, 'Failed to find substitutes') });
  }
});

app.post('/api/generate-image', async (req, res) => {
  try {
    const { bouquet, provider = 'free' } = req.body;
    const stylePreset = 'dutch_still_life';
    if (!bouquet) {
      return res.status(400).json({ success: false, error: 'Bouquet data is required' });
    }

    const prompt = buildBouquetImagePrompt(bouquet);

    // Optional explicit Recraft AI path (only if requested)
    if (provider === 'recraft') {
      const token = getRecraftToken();
      if (!token) {
        return res.json({
          success: false,
          missingKey: true,
          imageUrl: null,
          prompt,
          error: 'Не задан RECRAFT_API_KEY. Переключитесь на бесплатный рендер FLUX или добавьте ключ Recraft AI.'
        });
      }

      const substyle = 'studio_portrait';

      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 45_000);
      try {
        const response = await fetch(RECRAFT_API_URL, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            model: RECRAFT_MODEL,
            prompt,
            style: 'realistic_image',
            substyle,
            size: '1024x1024',
            response_format: 'b64_json',
          }),
          signal: controller.signal,
        });

        const data: any = await response.json().catch(() => ({}));
        if (!response.ok) {
          const apiCode = String(data?.code || '');
          const apiMessage = data?.message || data?.error?.message || apiCode || `HTTP ${response.status}`;
          const combined = `${apiCode} ${apiMessage}`.toLowerCase();
          const isQuota = response.status === 402 || response.status === 429 ||
            combined.includes('credit') || combined.includes('quota') ||
            combined.includes('insufficient') || combined.includes('not_enough');

          return res.json({
            success: false,
            quotaExceeded: isQuota,
            imageUrl: null,
            prompt,
            error: isQuota
              ? 'На балансе Recraft AI недостаточно кредитов. Используйте бесплатный рендер FLUX.1-schnell.'
              : `Ошибка Recraft AI: ${apiMessage}`,
          });
        }

        const first = data?.data?.[0];
        const imageUrl = first?.b64_json ? `data:image/png;base64,${first.b64_json}` : first?.url || null;
        if (!imageUrl) {
          return res.json({ success: false, imageUrl: null, prompt, error: 'Recraft AI не вернул изображение.' });
        }
        return res.json({ success: true, imageUrl, model: RECRAFT_MODEL, provider: 'recraft', stylePreset, prompt });
      } finally {
        clearTimeout(timer);
      }
    }

    // Default: Free FLUX.1-schnell (with automatic fallback across public HF Spaces)
    const generated = await generateWithFreeFlux(prompt);
    return res.json({
      success: true,
      imageUrl: generated.imageUrl,
      model: generated.model,
      provider: generated.provider,
      stylePreset,
      prompt,
    });
  } catch (err: any) {
    console.error('API /api/generate-image error:', err);
    const isTimeout = err?.name === 'AbortError' || String(err?.message || '').toLowerCase().includes('abort');
    res.status(500).json({
      success: false,
      error: isTimeout
        ? 'Превышено время ожидания бесплатного рендера. Попробуйте ещё раз.'
        : (err?.message || 'Ошибка при генерации студийного фото')
    });
  }
});

// ================= T-BANK (TINKOFF) ACQUIRING API V2 =================

const QR_CARD_AMOUNT_RUB = 100;
const QR_CARD_AMOUNT_KOPECKS = QR_CARD_AMOUNT_RUB * 100;
const READY_BOUQUET_AMOUNT_RUB = 100;
const READY_BOUQUET_AMOUNT_KOPECKS = READY_BOUQUET_AMOUNT_RUB * 100;
const FREE_READY_BOUQUET_LIMIT = 5;
const MAX_READY_BOUQUETS = 10;
const FLORIST_SID_COOKIE = 'fc_fsid';
const FLORIST_SID_SECRET =
  (process.env.FLORIST_SESSION_SECRET || '').trim() ||
  (process.env.TBANK_PASSWORD || '').trim() ||
  crypto.randomBytes(32).toString('hex');

const floristFreeUsed = new Map<string, number>();

function parseCookies(header?: string): Record<string, string> {
  const out: Record<string, string> = {};
  if (!header) return out;
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const k = part.slice(0, idx).trim();
    const v = part.slice(idx + 1).trim();
    if (k) out[k] = decodeURIComponent(v);
  }
  return out;
}

function signFloristSid(id: string): string {
  return crypto.createHmac('sha256', FLORIST_SID_SECRET).update(id, 'utf8').digest('hex').slice(0, 32);
}

function getOrCreateFloristSid(req: express.Request, res: express.Response): string {
  const cookies = parseCookies(req.headers.cookie);
  const raw = cookies[FLORIST_SID_COOKIE];
  if (raw && raw.includes('.')) {
    const [id, sig] = raw.split('.');
    if (id && /^[a-f0-9-]{16,40}$/i.test(id) && sig && /^[a-f0-9]{32}$/i.test(sig)) {
      const expected = signFloristSid(id);
      const a = Buffer.from(sig.toLowerCase(), 'utf8');
      const b = Buffer.from(expected.toLowerCase(), 'utf8');
      if (a.length === b.length && crypto.timingSafeEqual(a, b)) {
        return id;
      }
    }
  }
  const newId = crypto.randomUUID();
  const signed = `${newId}.${signFloristSid(newId)}`;
  const isHttps = req.secure || req.headers['x-forwarded-proto'] === 'https';
  const sameSite = isHttps ? 'None; Secure' : 'Lax';
  res.setHeader(
    'Set-Cookie',
    `${FLORIST_SID_COOKIE}=${encodeURIComponent(signed)}; Path=/; HttpOnly; SameSite=${sameSite}; Max-Age=2592000`
  );
  return newId;
}

function getFloristQuota(sid: string) {
  const used = floristFreeUsed.get(sid) || 0;
  const remaining = Math.max(0, FREE_READY_BOUQUET_LIMIT - used);
  return {
    freeReadyLimit: FREE_READY_BOUQUET_LIMIT,
    freeReadyUsed: used,
    freeReadyRemaining: remaining,
  };
}

function incrementFloristFreeUsed(sid: string, delta: number) {
  if (delta <= 0) return;
  if (floristFreeUsed.size >= 5000 && !floristFreeUsed.has(sid)) {
    const oldest = floristFreeUsed.keys().next().value;
    if (oldest) floristFreeUsed.delete(oldest);
  }
  const next = Math.min(FREE_READY_BOUQUET_LIMIT, (floristFreeUsed.get(sid) || 0) + delta);
  floristFreeUsed.set(sid, next);
}

const ALLOWED_TBANK_HOSTS = new Set([
  'securepay.tinkoff.ru',
  'rest-api-test.tinkoff.ru',
  'securepay.tbank.ru',
]);
const PAID_TBANK_STATUSES = new Set(['AUTHORIZED', 'CONFIRMED']);

interface StoredTBankOrder {
  orderId: string;
  paymentId: string;
  bouquetId: string;
  product: 'qr_card' | 'ready_bouquet';
  quantity: number;
  status: string;
  amount: number;
  consumed?: boolean;
  updatedAt: number;
}

const tbankOrders = new Map<string, StoredTBankOrder>();

function rememberTBankOrder(order: StoredTBankOrder) {
  if (tbankOrders.size >= 500) {
    const oldestKey = tbankOrders.keys().next().value;
    if (oldestKey) tbankOrders.delete(oldestKey);
  }
  tbankOrders.set(order.paymentId, order);
}

function getTBankSettings() {
  const terminalKey = (process.env.TBANK_TERMINAL_KEY || '').trim();
  const password = (process.env.TBANK_PASSWORD || '').trim();
  const rawApiUrl = (process.env.TBANK_API_URL || 'https://securepay.tinkoff.ru/v2').trim().replace(/\/+$/, '');
  const taxation = (process.env.TBANK_TAXATION || 'usn_income').trim();
  const vat = (process.env.TBANK_VAT || 'none').trim();

  let apiBase = 'https://securepay.tinkoff.ru/v2';
  try {
    const parsed = new URL(rawApiUrl);
    if (parsed.protocol === 'https:' && ALLOWED_TBANK_HOSTS.has(parsed.hostname)) {
      apiBase = `${parsed.origin}${parsed.pathname.replace(/\/+$/, '') || '/v2'}`;
    }
  } catch {
    apiBase = 'https://securepay.tinkoff.ru/v2';
  }

  return {
    terminalKey,
    password,
    apiBase,
    taxation,
    vat,
    configured: Boolean(terminalKey && password),
    isTestMode: apiBase.includes('rest-api-test') || terminalKey.toUpperCase().endsWith('DEMO'),
  };
}

function computeTBankToken(params: Record<string, any>, password: string): string {
  const flat: Record<string, string> = { Password: password };
  for (const [key, value] of Object.entries(params)) {
    if (key === 'Token') continue;
    if (value === undefined || value === null) continue;
    if (typeof value === 'object') continue; // Exclude nested objects/arrays (Receipt, DATA, etc.)
    flat[key] = typeof value === 'boolean' ? (value ? 'true' : 'false') : String(value);
  }
  const sortedKeys = Object.keys(flat).sort();
  const concatenated = sortedKeys.map((k) => flat[k]).join('');
  return crypto.createHash('sha256').update(concatenated, 'utf8').digest('hex');
}

function verifyTBankToken(payload: Record<string, any>, password: string): boolean {
  if (!payload || typeof payload.Token !== 'string' || !/^[a-f0-9]{64}$/i.test(payload.Token)) {
    return false;
  }
  const expected = computeTBankToken(payload, password);
  const actualBuf = Buffer.from(payload.Token.toLowerCase(), 'utf8');
  const expectedBuf = Buffer.from(expected.toLowerCase(), 'utf8');
  if (actualBuf.length !== expectedBuf.length) return false;
  return crypto.timingSafeEqual(actualBuf, expectedBuf);
}

function isValidTBankPaymentUrl(rawUrl: unknown): rawUrl is string {
  if (typeof rawUrl !== 'string' || !rawUrl.trim()) return false;
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:') return false;
    const host = parsed.hostname.toLowerCase();
    return (
      host === 'tinkoff.ru' ||
      host.endsWith('.tinkoff.ru') ||
      host === 'tbank.ru' ||
      host.endsWith('.tbank.ru')
    );
  } catch {
    return false;
  }
}

app.get('/api/payments/tbank/config', (req, res) => {
  const cfg = getTBankSettings();
  const sid = getOrCreateFloristSid(req, res);
  const quota = getFloristQuota(sid);
  res.json({
    configured: cfg.configured,
    isTestMode: cfg.isTestMode,
    amountRub: QR_CARD_AMOUNT_RUB,
    readyBouquetAmountRub: READY_BOUQUET_AMOUNT_RUB,
    ...quota,
  });
});

app.post('/api/payments/tbank/init', async (req, res) => {
  try {
    const cfg = getTBankSettings();
    const sid = getOrCreateFloristSid(req, res);
    if (!cfg.configured) {
      return res.json({
        success: false,
        missingConfig: true,
        error: 'Терминал Т-Банка ещё не настроен. Добавьте TBANK_TERMINAL_KEY и TBANK_PASSWORD в Settings > Secrets.',
      });
    }

    const product: 'qr_card' | 'ready_bouquet' =
      req.body?.product === 'ready_bouquet' ? 'ready_bouquet' : 'qr_card';
    const rawQty = Number(req.body?.quantity);
    const requestedQty =
      product === 'ready_bouquet'
        ? Math.min(MAX_READY_BOUQUETS, Math.max(1, Number.isFinite(rawQty) ? Math.floor(rawQty) : 1))
        : 1;

    let quantity = requestedQty;
    if (product === 'ready_bouquet') {
      const quota = getFloristQuota(sid);
      quantity = Math.max(0, requestedQty - quota.freeReadyRemaining);
      if (quantity === 0) {
        return res.json({
          success: false,
          freeCovered: true,
          error: `Эти ${requestedQty} техкарт входят в бесплатный лимит (${FREE_READY_BOUQUET_LIMIT} шт.). Оплата не требуется.`,
        });
      }
    }

    const unitRub = product === 'ready_bouquet' ? READY_BOUQUET_AMOUNT_RUB : QR_CARD_AMOUNT_RUB;
    const unitKopecks = product === 'ready_bouquet' ? READY_BOUQUET_AMOUNT_KOPECKS : QR_CARD_AMOUNT_KOPECKS;
    const totalRub = unitRub * quantity;
    const totalKopecks = unitKopecks * quantity;

    const rawBouquetId = String(req.body?.bouquetId || '').replace(/[^\w-]/g, '').slice(0, 32);
    const bouquetId = rawBouquetId || '0000';
    const rawEmail = typeof req.body?.email === 'string' ? req.body.email.trim() : '';
    const emailValid = !rawEmail || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(rawEmail);
    if (!emailValid) {
      return res.status(400).json({ success: false, error: 'Укажите корректный email для чека.' });
    }
    const rawPhone = typeof req.body?.phone === 'string' ? req.body.phone.trim() : '';
    const phoneDigits = rawPhone.replace(/[^\d+]/g, '').slice(0, 16);

    const orderPrefix = product === 'ready_bouquet' ? 'fcr' : 'fc';
    const orderId = `${orderPrefix}-${bouquetId.slice(-8)}-${Date.now()}`;
    const description =
      product === 'ready_bouquet'
        ? `Техкарты готовых букетов сверх бесплатного лимита (${quantity} шт.)`.slice(0, 140)
        : `QR-код с расшифровкой послания FloraCode #${bouquetId.slice(-4)}`.slice(0, 140);

    const payload: Record<string, any> = {
      TerminalKey: cfg.terminalKey,
      Amount: totalKopecks,
      OrderId: orderId,
      Description: description,
    };

    if (rawEmail || phoneDigits) {
      payload.Receipt = {
        ...(rawEmail ? { Email: rawEmail } : {}),
        ...(phoneDigits ? { Phone: phoneDigits } : {}),
        Taxation: cfg.taxation,
        Items: [
          {
            Name:
              product === 'ready_bouquet'
                ? 'Техкарта готового букета FloraCode (без эскиза)'.slice(0, 128)
                : `QR-код с расшифровкой послания #${bouquetId.slice(-4)}`.slice(0, 128),
            Price: unitKopecks,
            Quantity: quantity,
            Amount: totalKopecks,
            Tax: cfg.vat,
            PaymentMethod: 'full_payment',
            PaymentObject: 'service',
          },
        ],
      };
    }

    payload.Token = computeTBankToken(payload, cfg.password);

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 15_000);
    let bankData: any;
    try {
      const bankRes = await fetch(`${cfg.apiBase}/Init`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        signal: controller.signal,
      });
      bankData = await bankRes.json().catch(() => ({}));
      if (!bankRes.ok) {
        return res.status(502).json({
          success: false,
          error: `Т-Банк вернул ошибку HTTP ${bankRes.status}.`,
        });
      }
    } finally {
      clearTimeout(timer);
    }

    if (!bankData?.Success || !bankData?.PaymentId) {
      return res.status(400).json({
        success: false,
        error: bankData?.Message || bankData?.Details || `Ошибка Т-Банка (код ${bankData?.ErrorCode || 'unknown'}).`,
      });
    }

    if (!isValidTBankPaymentUrl(bankData.PaymentURL)) {
      return res.status(502).json({
        success: false,
        error: 'Получена некорректная ссылка на оплату от шлюза.',
      });
    }

    const paymentId = String(bankData.PaymentId);
    const status = String(bankData.Status || 'NEW');
    rememberTBankOrder({
      orderId,
      paymentId,
      bouquetId,
      product,
      quantity,
      status,
      amount: totalKopecks,
      consumed: false,
      updatedAt: Date.now(),
    });

    return res.json({
      success: true,
      paymentId,
      orderId,
      paymentUrl: bankData.PaymentURL,
      status,
      amountRub: totalRub,
    });
  } catch (err: any) {
    console.error('API /api/payments/tbank/init error:', err?.message || err);
    const isTimeout = err?.name === 'AbortError';
    return res.status(500).json({
      success: false,
      error: isTimeout
        ? 'Т-Банк не ответил вовремя. Попробуйте ещё раз.'
        : 'Не удалось создать платёж в Т-Банке.',
    });
  }
});

app.post('/api/payments/tbank/status', async (req, res) => {
  try {
    const cfg = getTBankSettings();
    if (!cfg.configured) {
      return res.status(400).json({
        success: false,
        error: 'Терминал Т-Банка не настроен.',
      });
    }

    const paymentId = String(req.body?.paymentId || '').trim();
    if (!/^\d{1,24}$/.test(paymentId)) {
      return res.status(400).json({ success: false, error: 'Некорректный идентификатор платежа.' });
    }

    const cached = tbankOrders.get(paymentId);
    if (cached && PAID_TBANK_STATUSES.has(cached.status)) {
      return res.json({
        success: true,
        paymentId,
        status: cached.status,
        paid: true,
      });
    }

    const payload: Record<string, any> = {
      TerminalKey: cfg.terminalKey,
      PaymentId: paymentId,
    };
    payload.Token = computeTBankToken(payload, cfg.password);

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 12_000);
    let bankData: any;
    try {
      const bankRes = await fetch(`${cfg.apiBase}/GetState`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        signal: controller.signal,
      });
      bankData = await bankRes.json().catch(() => ({}));
      if (!bankRes.ok) {
        return res.status(502).json({
          success: false,
          error: `Т-Банк вернул ошибку HTTP ${bankRes.status}.`,
        });
      }
    } finally {
      clearTimeout(timer);
    }

    if (!bankData?.Success) {
      return res.status(400).json({
        success: false,
        error: bankData?.Message || `Не удалось получить статус платежа (код ${bankData?.ErrorCode || 'unknown'}).`,
      });
    }

    const status = String(bankData.Status || 'UNKNOWN');
    const existing = tbankOrders.get(paymentId);
    rememberTBankOrder({
      orderId: existing?.orderId || String(bankData.OrderId || ''),
      paymentId,
      bouquetId: existing?.bouquetId || '',
      product: existing?.product || 'qr_card',
      quantity: existing?.quantity || 1,
      status,
      amount: Number(bankData.Amount) || existing?.amount || QR_CARD_AMOUNT_KOPECKS,
      consumed: existing?.consumed,
      updatedAt: Date.now(),
    });

    return res.json({
      success: true,
      paymentId,
      status,
      paid: PAID_TBANK_STATUSES.has(status),
    });
  } catch (err: any) {
    console.error('API /api/payments/tbank/status error:', err?.message || err);
    return res.status(500).json({
      success: false,
      error: 'Ошибка при проверке статуса платежа.',
    });
  }
});

app.post('/api/payments/tbank/notification', (req, res) => {
  const cfg = getTBankSettings();
  if (!cfg.configured) {
    return res.status(503).type('text/plain').send('NOT CONFIGURED');
  }

  const body = req.body;
  if (!body || typeof body !== 'object') {
    return res.status(400).type('text/plain').send('BAD REQUEST');
  }

  if (body.TerminalKey !== cfg.terminalKey || !verifyTBankToken(body, cfg.password)) {
    return res.status(403).type('text/plain').send('INVALID TOKEN');
  }

  const paymentId = String(body.PaymentId || '').trim();
  const status = String(body.Status || '').trim();
  if (/^\d{1,24}$/.test(paymentId) && status) {
    const existing = tbankOrders.get(paymentId);
    rememberTBankOrder({
      orderId: String(body.OrderId || existing?.orderId || ''),
      paymentId,
      bouquetId: existing?.bouquetId || '',
      product: existing?.product || 'qr_card',
      quantity: existing?.quantity || 1,
      status,
      amount: Number(body.Amount) || existing?.amount || QR_CARD_AMOUNT_KOPECKS,
      consumed: existing?.consumed,
      updatedAt: Date.now(),
    });
  }

  return res.status(200).type('text/plain').send('OK');
});

// ================= READY SHOWCASE BOUQUETS (NO SKETCH, 100 RUB/BOUQUET) =================

const readyBouquetsSchema: Record<string, any> = {
  type: 'object',
  properties: {
    leftoverSummary: { type: 'string' },
    bouquets: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          showcaseTitle: { type: 'string' },
          originalMessage: { type: 'string' },
          showcasePitch: { type: 'string' },
          messageMode: { type: 'string', enum: ['REGULAR', 'POISON', 'CORPORATE', 'FRIENDLY', 'FAMILY', 'ROMANTIC'] },
          sentimentPolarity: { type: 'string', enum: ['positive_neutral', 'negative_curse'] },
          targetParity: { type: 'string', enum: ['odd', 'even'] },
          style: { type: 'string' },
          assemblyStyle: { type: 'string', enum: ['CLASSIC_ROUND', 'ASYMMETRIC', 'LINEAR', 'CASCADE', 'FRAME'] },
          colorStrategy: { type: 'string', enum: ['ANALOGOUS', 'CONTRAST', 'MONOCHROME', 'POLYCHROME'] },
          packaging: { type: 'string', enum: ['FILM', 'KRAFT', 'CANVAS', 'HAT_BOX', 'BASKET', 'WOOD_BOX'] },
          totalPriceEstimate: { type: 'integer' },
          explanation: { type: 'string' },
          greenery: { type: 'array', items: { type: 'string' } },
          punctuation: { type: 'array', items: { type: 'string' } },
          components: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                flowerType: { type: 'string' },
                latinName: { type: 'string' },
                color: { type: 'string' },
                quantity: { type: 'integer' },
                meaning: { type: 'string' },
                definition: { type: 'string' },
                budState: { type: 'string', enum: ['CLOSED', 'HALF', 'FULL', 'BERRIES_PODS', 'DRIED'] },
                role: { type: 'string', enum: ['Topic', 'Negation', 'Action', 'Question', 'Hyperbole', 'Finality'] },
                spatialLayer: { type: 'string' },
                floristNote: { type: 'string' },
              },
              required: ['flowerType', 'color', 'quantity', 'meaning', 'definition', 'budState', 'role'],
            },
          },
        },
        required: [
          'showcaseTitle',
          'originalMessage',
          'showcasePitch',
          'components',
          'greenery',
          'punctuation',
          'style',
          'explanation',
          'messageMode',
          'assemblyStyle',
          'colorStrategy',
          'packaging',
          'totalPriceEstimate',
        ],
      },
    },
  },
  required: ['leftoverSummary', 'bouquets'],
};

const PURPOSE_PROMPTS: Record<string, string> = {
  showcase: 'Витрина цветочного салона: универсальные, фотогеничные и коммерчески привлекательные букеты, которые хочется забрать с витрины сразу.',
  morning: 'Утренняя сборка: свежие, лёгкие, светлые букеты к открытию магазина, которые задают настроение дня.',
  express: 'Экспресс-букеты «забери сейчас»: компактные, лаконичные, быстро собираемые композиции с минимумом стеблей и выразительной идеей.',
};

const MOOD_PROMPTS: Record<string, string> = {
  ANY: 'Разнообразные тёплые и живые настроения под каждый букет.',
  ROMANTIC: 'Нежно-романтический тон: симпатия, тепло, признание без лишнего пафоса.',
  FRIENDLY: 'Дружеский, солнечный, поддерживающий и лёгкий тон.',
  FAMILY: 'Тёплый семейный тон: забота, благодарность, уют.',
  CORPORATE: 'Деликатный, уважительный, сдержанный и стильный знак внимания.',
};

app.post('/api/ready-bouquets', async (req, res) => {
  try {
    const sid = getOrCreateFloristSid(req, res);
    const rawInventory = typeof req.body?.inventory === 'string' ? req.body.inventory.trim() : '';
    if (!rawInventory) {
      return res.status(400).json({ error: 'Укажите остатки цветов и зелени на складе.' });
    }
    const inventory = rawInventory.slice(0, 4000);
    const rawCount = Number(req.body?.count);
    const count = Math.min(MAX_READY_BOUQUETS, Math.max(1, Number.isFinite(rawCount) ? Math.floor(rawCount) : 1));
    const purposeKey = ['showcase', 'morning', 'express'].includes(req.body?.purpose)
      ? String(req.body.purpose)
      : 'showcase';
    const moodKey = ['ANY', 'ROMANTIC', 'FRIENDLY', 'FAMILY', 'CORPORATE'].includes(req.body?.mood)
      ? String(req.body.mood)
      : 'ANY';
    const colorStrategyKey = ['ANY', 'POLYCHROME', 'CONTRAST', 'ANALOGOUS', 'MONOCHROME'].includes(req.body?.colorStrategy)
      ? String(req.body.colorStrategy)
      : 'POLYCHROME';
    const assemblyStyleKey = ['ANY', 'CLASSIC_ROUND', 'ASYMMETRIC', 'LINEAR', 'CASCADE', 'FRAME'].includes(req.body?.assemblyStyle)
      ? String(req.body.assemblyStyle)
      : 'ANY';
    const desiredParity: 'odd' | 'even' = req.body?.targetParity === 'even' ? 'even' : 'odd';
    const region = typeof req.body?.region === 'string' && req.body.region.trim()
      ? req.body.region.trim().slice(0, 32)
      : 'RUSSIA';
    const language = typeof req.body?.language === 'string' && req.body.language.trim()
      ? req.body.language.trim().slice(0, 32)
      : 'RUSSIAN';

    const quotaBefore = getFloristQuota(sid);
    const freeApplied = Math.min(count, quotaBefore.freeReadyRemaining);
    const paidNeeded = count - freeApplied;

    const cfg = getTBankSettings();
    let paidOrder: StoredTBankOrder | undefined;
    if (paidNeeded > 0 && cfg.configured) {
      const paymentId = String(req.body?.paymentId || '').trim();
      if (!/^\d{1,24}$/.test(paymentId)) {
        return res.status(402).json({
          error: `Бесплатно осталось ${quotaBefore.freeReadyRemaining} из ${FREE_READY_BOUQUET_LIMIT} техкарт. Для ${paidNeeded} сверх лимита требуется оплата (${paidNeeded * READY_BOUQUET_AMOUNT_RUB} ₽).`,
        });
      }
      paidOrder = tbankOrders.get(paymentId);
      if (
        !paidOrder ||
        !PAID_TBANK_STATUSES.has(paidOrder.status) ||
        paidOrder.product !== 'ready_bouquet' ||
        paidOrder.quantity < paidNeeded
      ) {
        return res.status(402).json({
          error: 'Платёж не подтверждён или не соответствует количеству букетов сверх лимита.',
        });
      }
      if (paidOrder.consumed) {
        return res.status(409).json({
          error: 'Этот платёж уже использован для сборки готовых букетов.',
        });
      }
    }

    const colorDirective =
      colorStrategyKey === 'ANY'
        ? 'Подбирай смелые, яркие и гармоничные сочетания из остатков.'
        : `Придерживайся цветовой стратегии: ${colorStrategyKey} (если позволяет склад).`;
    const assemblyDirective =
      assemblyStyleKey === 'ANY'
        ? 'Выбирай выразительную, современную форму сборки под каждый букет.'
        : `Предпочтительная форма сборки: ${assemblyStyleKey}.`;

    const prompt = `You are a master FloraCode 3.1 florist creating достойные, яркие, выразительные и запоминающиеся букеты строго из остатков склада.
Generate EXACTLY ${count} distinct, gallery-worthy yet commercially sellable bouquets (tech card only, no image sketch).
Purpose: ${PURPOSE_PROMPTS[purposeKey]}
Mood: ${MOOD_PROMPTS[moodKey]}
Color direction: ${colorDirective}
Assembly direction: ${assemblyDirective}
Region: ${region}. Language for ALL human-readable fields (showcaseTitle, originalMessage, showcasePitch, flowerType, color, meaning, definition, explanation, leftoverSummary, greenery, punctuation, floristNote, spatialLayer): ${language}.
Shop leftovers inventory: "${inventory}".

CRITICAL RULES:
1. Make every bouquet WORTHY, BRIGHT, INTERESTING, and visually lively — play with rhythm, contrasting textures, height levels, focal blooms, and graceful greenery accents. Never generate boring, flat, generic bouquets!
2. Messages (originalMessage) MUST BE SIMPLE, SWEET, WARM, HUMAN, AND ORIGINAL — invent fresh short 2–5 word phrases each time (warm greetings, gentle affection, simple smiles, cozy wishes). Never repeat clichés or boilerplate, zero stiff bureaucratic language, zero pompous drama!
3. Use ONLY flowers, colors, and greenery actually listed in the shop leftovers inventory (mention gently in leftoverSummary if something is scarce).
4. Respect approximate stem counts if quantities are given in the inventory — aim not to exceed the total available stems across all ${count} bouquets combined.
5. Make every bouquet clearly distinct in name, message, mood, and composition.
6. REQUIRED PARITY for every bouquet (sum of components[].quantity, large flowers only, NOT greenery): ${desiredParity.toUpperCase()} (${desiredParity === 'odd' ? 'odd number of flowers' : 'even number of flowers'}).
7. Do NOT use English snake_case IDs in flowerType or color — write natural Russian/localized florist names.
8. leftoverSummary: 1–2 short sentences on how leftovers were used and what remains.
9. showcasePitch: 1 simple, warm sentence for the display tag explaining why someone would smile and grab this bouquet right now.
10. totalPriceEstimate: realistic retail price estimate in RUB as an integer (for the bouquet itself, not the service fee).`;

    const rawJson = await callGeminiText(prompt, readyBouquetsSchema);
    const parsed = JSON.parse(cleanJsonString(rawJson || '{}'));
    const rawList = Array.isArray(parsed?.bouquets) ? parsed.bouquets : [];
    if (rawList.length === 0) {
      return res.status(502).json({ error: 'Не удалось сформировать букеты из указанных остатков.' });
    }

    const now = Date.now();
    const bouquets = rawList.slice(0, count).map((b: any, idx: number) => {
      const normalized = enforceFlowerParity(b, desiredParity);
      return {
        ...normalized,
        id: `rb-${now}-${idx + 1}`,
        standard: 'FloraCode 3.1',
        region,
        language,
        imageUrl: undefined,
        isReadyShowcase: true,
        showcaseTitle: String(normalized.showcaseTitle || `Букет №${idx + 1}`),
        showcasePitch: String(normalized.showcasePitch || ''),
        originalMessage: String(normalized.originalMessage || normalized.showcaseTitle || 'Просто для улыбки'),
        totalPriceEstimate: Math.max(0, Math.round(Number(normalized.totalPriceEstimate) || 0)),
      };
    });

    incrementFloristFreeUsed(sid, freeApplied);
    const quotaAfter = getFloristQuota(sid);

    if (paidOrder) {
      paidOrder.consumed = true;
      paidOrder.updatedAt = Date.now();
      rememberTBankOrder(paidOrder);
    }

    return res.json({
      bouquets,
      leftoverSummary: String(parsed?.leftoverSummary || ''),
      unitPriceRub: READY_BOUQUET_AMOUNT_RUB,
      freeApplied,
      paidCount: paidNeeded,
      totalPriceRub: READY_BOUQUET_AMOUNT_RUB * paidNeeded,
      ...quotaAfter,
      demoMode: paidNeeded > 0 && !cfg.configured,
    });
  } catch (err: any) {
    console.error('API /api/ready-bouquets error:', err?.message || err);
    res.status(err?.status && err.status >= 400 && err.status < 600 ? err.status : 500).json({
      error: formatApiError(err, 'Не удалось собрать готовые букеты из остатков.'),
    });
  }
});

// ================= VITE / STATIC SERVING =================

async function start() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    // Express 5 router syntax
    app.get('*all', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`FloraCode server listening on http://0.0.0.0:${PORT}`);
  });
}

start().catch(err => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
