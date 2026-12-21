# FloraCode 3.1 — Language & Engine Specification (`v1.2`)

**Project:** `Flora-Code-New`  
**Standard:** FloraCode 3.1 (Spec v1.2 — `READY FOR DEV`)  
**Domain:** Computational Linguistics / NLP-to-Floristry Engine  

---

## 1. Overview & Objectives

**FloraCode 3.1** is a formalized linguo-botanical language and algorithmic specification designed to translate arbitrary natural-language text into commercially viable, "speaking" floral arrangements.

The system solves four core engineering and product problems:
1. **Deterministic Text-to-Botany Translation** incorporating semantics, grammatical tense, emotional tone, and punctuation.
2. **Zero-Failure Pipeline:** Any unknown word, proper noun, preposition, or slang term is reliably encoded via fallback layers (acrophony and syllabic stenography).
3. **Commercial & Botanical Validity:** Generates exact florist assembly specs based on real retail flower shop inventory, accounting for seasonality, budget tiers, natural color availability, and cultural stem-count rules.
4. **Multilingual Scalability:** Supports mixed-script text (`RU`/`LAT`), diacritics, and syntactic adaptation principles for analytic, agglutinative, and logographic (character-based) languages.

---

## 2. NLP Pipeline Architecture

### 2.1. Three Linguistic Layers
* **Layer 3 — Semantic (Metaphorical):** Core concepts and semantic frames (`Single Rose` = *I / Deep feeling*, `Tulip` = *Intention / Step*).
* **Layer 2 — Stenographic (Syllabic):** Function words, interjections, and rhythm; encoded via inflorescence morphology and open bud volume on spray stems.
* **Layer 1 — Acrophonic (Alphabetical):** Proper nouns (`NER`), brands, toponyms, and out-of-vocabulary words; encoded by the first letter of the plant's name (`RU` + `LAT`).

### 2.2. Token Processing Cascade

```text
[Input Text]
     │
     ▼
1. Sentiment & Syntax Analyzer
   ├── Polarity detection (sentiment >= 0 -> Odd stems; sentiment < 0 -> Even stems)
   ├── Sentence, clause, and punctuation tokenization (Module 5)
   └── Grammatical tense (Tense -> Module 2B) and modality (Tone -> Module 2A)
     │
     ▼
2. Token Router (per token)
   ├── [Is Punctuation?] ──────────► Module 5 (Foliage Punctuation)
   ├── [Is Proper Noun / NER?] ────► Module 3 (Acrophony RU/LAT + Foliage Brackets)
   ├── [Is Preposition/Particle?] ─► Module 4 (Syllabic Stenography)
   └── [Match in Semantic Core?]
          ├── YES ─────────────────► Module 1 (Semantic Core) + Seasonal/Budget Filter
          └── NO  ─────────────────► Fallback: Module 3 (Acrophony) or Module 4 (Syllabic)
     │
     ▼
3. Botanical Filter & Stem Balancer
   ├── Validate combination (Flower + Color + BudStage)
   └── Balance total stem count (Odd/Even Cultural Rule)
     │
     ▼
4. Output Generators
   ├── Florist Assembly Spec (Recipes, stem counts, assembly notes)
   ├── AI Image Prompt (Studio photography visualization)
   └── QR Decoder Payload (Recipient breakdown card)
```

---

## 3. Data Models (TypeScript Interfaces)

```typescript
export type Season = 'spring' | 'summer' | 'autumn' | 'winter';
export type PriceTier = 'budget' | 'standard' | 'premium';
export type ColorModifier =
  | 'white' | 'red' | 'pink' | 'yellow' | 'orange'
  | 'blue' | 'purple' | 'burgundy_black' | 'green';

export type BudStage =
  | 'closed_bud'    // Future tense / Intention
  | 'half_open'     // Present Continuous / Ongoing process
  | 'full_bloom'    // Present Perfect / Fact (incl. reflexed)
  | 'berries_pods'  // Past Resultative / Outcome
  | 'dried';        // Past Perfect / Eternity, memory

export type LinguisticRole =
  | 'subject' | 'predicate_vector' | 'object' | 'abstract_noun'
  | 'epithet' | 'adverb' | 'interjection' | 'background' | 'punctuation';

export interface FlowerEntity {
  id: string;
  name_ru: string;
  name_en: string;
  botanical_name: string;
  concepts_ru: string[];
  concepts_en: string[];
  linguistic_role: LinguisticRole;
  seasonality: Season[];
  price_tier: PriceTier[];
  available_colors: ColorModifier[];
  available_stages: BudStage[];
  stem_type: 'single' | 'spray' | 'foliage' | 'accessory';
  spatial_layer: 'top_center' | 'mid_diagonal' | 'base_bottom' | 'filler';
  fallback_ids: string[];
}

export interface TranslationRequest {
  text: string;
  season: Season;
  budget: PriceTier;
  target_language?: 'ru' | 'en' | 'auto';
  visual_prompt_lang?: 'ru' | 'en';
}

export interface ParsedTokenOutput {
  raw_token: string;
  module_used: 'semantic_core' | 'acrophonic_ru' | 'acrophonic_lat' | 'syllabic' | 'syntax';
  flower_id: string;
  flower_name: string;
  color?: ColorModifier;
  bud_stage?: BudStage;
  stem_count: number;
  spatial_layer: string;
  florist_note: string;
  decoder_explanation: string;
}

export interface TranslationResponse {
  request_id: string;
  sentiment_polarity: 'positive_neutral' | 'negative_curse';
  target_parity: 'odd' | 'even';
  total_stems: number;
  tokens: ParsedTokenOutput[];
  tech_card: {
    items: Array<{
      flower_id: string;
      name: string;
      color: string;
      stage: string;
      count: number;
      instruction: string;
    }>;
    assembly_order: string[];
  };
  ai_image_prompt: string;
  qr_decoder_payload: {
    original_text: string;
    summary: string;
    token_breakdown: Array<{ token: string; element: string; meaning: string }>;
  };
}
```

---

## 4. Module Specifications & Algorithms

### 4.1. Module 1: Semantic Core (40 Base Entities)

#### All-Season Foundation (`spring`, `summer`, `autumn`, `winter`)
| ID | Plant (EN) | Botanical Name | Concepts (Frames) | Role / Layer | Tier |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `rose_single` | Single-headed Rose | *Rosa* | I, me, personality, ego, deep feeling, love, heart | `subject` / `top_center` | `standard`, `premium` |
| `rose_spray` | Spray Rose | *Rosa* (spray) | We, us, joy, communication, affection, together | `object` / `base_bottom` | `standard` |
| `alstroemeria` | Alstroemeria | *Alstroemeria* | You, connection, friendship, meeting, bond | `object` / `base_bottom` | `budget`, `standard` |
| `eustoma` | Eustoma (Lisianthus) | *Eustoma grandiflorum* | Sincerity, vulnerability, openness, tenderness | `abstract_noun` / `top_center` | `standard` |
| `carnation` | Carnation (Dianthus) | *Dianthus caryophyllus* | Resilience, respect, loyalty, memory, honor | `object` / `base_bottom` | `budget` |
| `gerbera_germini` | Gerbera Germini | *Gerbera* | Directness, optimism, clarity, fact, frankness | `subject` / `top_center` | `standard` |
| `chrysanthemum_santini` | Chrysanthemum Santini | *Chrysanthemum* | Everyday life, stability, routine, calm | `background` / `base_bottom` | `budget` |
| `gypsophila` | Gypsophila (Baby's Breath) | *Gypsophila* | Dream, air, lightness, illusion, mist, cloud | `background` / `filler` | `budget` |
| `limonium_caspia` | Limonium Caspia | *Limonium latifolium* | Nostalgia, filling the void, haze, longing | `adverb` / `filler` | `budget` |
| `statice` | Statice | *Limonium sinuatum* | Eternity, forever, immutability, frozen time | `adverb` / `base_bottom` | `budget` |
| `hypericum_branch` | Hypericum (branch) | *Hypericum* | Outcome, fruits of labor, result, decision | `object` / `base_bottom` | `standard` |
| `calla` | Calla Lily | *Zantedeschia* | Strictness, elegance; in dark shades: fate, doom, hell | `subject` / `mid_diagonal` | `premium` |
| `astilbe` | Astilbe | *Astilbe* | Thrill, tactility, goosebumps, excitement, shiver | `adverb` / `mid_diagonal` | `standard` |

> **Collision Resolution Rules:**
> 1. **Limonium vs. Statice:** `limonium_caspia` (airy mist) is reserved exclusively for *nostalgia/background*; `statice` (*Limonium sinuatum*, dense papery clusters) is reserved exclusively for *eternity/immutability*.
> 2. **Hypericum (Meaning vs. Punctuation):** A full berried branch represents the semantic concept *Outcome/Result*; 1 isolated berry at the edge or beneath a steelgrass arch represents punctuation (`.` or the dot of `?`).

#### Seasonal Vocabulary
| Season | ID | Plant | Concepts (Frames) | Role / Layer | Tier |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `spring` | `tulip` | Tulip | Intention, future, step forward, awakening, spring | `predicate_vector` / `mid_diagonal` | `budget`, `standard` |
| `spring` | `ranunculus` | Ranunculus | Charm, inner depth, allure, complexity | `epithet` / `top_center` | `premium` |
| `spring` | `anemone` | Anemone | Transience, wind, impulse, flash | `adverb` / `mid_diagonal` | `standard` |
| `spring` | `freesia` | Freesia | Trust, pure intentions, faith | `abstract_noun` / `base_bottom` | `standard` |
| `spring` | `iris` | Iris | Wisdom, important message, news, tidings | `object` / `mid_diagonal` | `budget`, `standard` |
| `spring` | `narcissus` | Daffodil (Narcissus) | Attention, focus, self-love, gaze | `interjection` / `top_center` | `budget` |
| `spring` | `hyacinth` | Hyacinth | Playfulness, memory trigger, scent, flirt | `adverb` / `base_bottom` | `standard` |
| `spring` | `forsythia` | Forsythia | Harbinger, start, first news, beginning | `predicate_vector` / `mid_diagonal` | `standard` |
| `spring` | `fritillaria` | Fritillaria | Majesty, hidden mystery, crown | `subject` / `top_center` | `premium` |
| `summer` | `peony` | Peony | Luxury, overwhelming feeling, grandeur, wealth | `subject` / `top_center` | `premium` |
| `summer` | `hydrangea` | Hydrangea | Gratitude, thank you, full heart, abundance | `subject` / `top_center` | `premium` |
| `summer` | `delphinium` | Delphinium | Aspiration, achievement, waiting, reaching up | `predicate_vector` / `mid_diagonal` | `premium` |
| `summer` | `chamomile` | Chamomile (Matricaria) | Simplicity, truth, naturalness, innocence | `abstract_noun` / `base_bottom` | `budget` |
| `summer` | `eryngium` | Eryngium (Sea Holly) | Sharpness, protection, boundaries, pain, torment | `epithet` / `mid_diagonal` | `standard` |
| `summer` (+all) | `solidago` | Solidago (Goldenrod) | Support, success, gold reserve, help | `background` / `filler` | `budget` |
| `summer`, `autumn` | `dahlia` | Dahlia | Dignity, complex nature, grandeur | `subject` / `top_center` | `standard`, `premium` |
| `summer`, `autumn` | `celosia` | Celosia | Flame, fire, intensity, burn, heat | `predicate_vector` / `mid_diagonal` | `standard` |
| `autumn` | `sunflower` | Sunflower | Warmth, sun, center of attention, devotion | `subject` / `top_center` | `standard` |
| `autumn` | `chrysanthemum_single` | Single-headed Chrysanthemum | Longevity, health, mature wisdom, always | `subject` / `top_center` | `standard` |
| `autumn` | `gladiolus` | Gladiolus | Strength of character, overcoming, arrow, sword | `predicate_vector` / `mid_diagonal` | `standard` |
| `autumn` | `aster` | Aster | Patience, understated elegance, grace | `abstract_noun` / `base_bottom` | `budget` |
| `autumn` | `pumpkin_mini` | Decorative Pumpkin | Coziness, prosperity, harvest, abundance | `object` / `base_bottom` | `standard` |
| `winter` | `orchid` | Orchid | Exclusivity, rarity, perfection, ideal | `epithet` / `top_center` | `premium` |
| `winter` | `hippeastrum` | Hippeastrum (Amaryllis) | Pride, bold statement, triumph, victory | `interjection` / `top_center` | `premium` |
| `winter` | `ilex` | Ilex (Winterberry) | Miracle, spark, celebration, magic | `epithet` / `mid_diagonal` | `standard`, `premium` |
| `winter` | `nobilis` | Nobilis Fir | Home, protection, permanence, support, family | `background` / `base_bottom` | `budget`, `standard` |
| `winter` | `nerine` | Nerine | Grace in cold, endurance, delicate strength | `epithet` / `mid_diagonal` | `standard` |

---

### 4.2. Module 2: Morphological Modifiers

#### Module 2A: Color Modifiers (Emotional Modality / Affixes)
| Color Code | Linguistic Function | Semantic Shift |
| :--- | :--- | :--- |
| `white` | Zero article / Infinitive | Truth, purity, absence of hidden motives |
| `red` | Intensifier / Imperative | Passion, vitality, urgency, insistence |
| `pink` | Diminutive | Tenderness, thrill, budding affection, softening |
| `yellow` | Extraversion vector | Energy, light, joy, open communication |
| `orange` | Active participle | Dynamics, enthusiasm, success, drive |
| `blue` | Stabilizer | Calmness, trust, loyalty, infinity |
| `purple` | Complexifier | Depth, mystery, respect, distance |
| `burgundy_black` | Drama superlative | Fate, fatal depth, aggression, grief |
| `green` | Incubator | Growth, renewal, hope, potential |

#### Module 2B: Bud Stage (Grammar of Tense & Aspect)
1. `closed_bud` $\rightarrow$ **Future:** intention, anticipation, latent potential (*"will", "plan to"*).
2. `half_open` $\rightarrow$ **Present Continuous:** ongoing action/feeling in the present.
3. `full_bloom` (incl. *reflexed* rose) $\rightarrow$ **Present Perfect:** accomplished fact, culmination, total openness.
4. `berries_pods` $\rightarrow$ **Past Resultative:** materialized outcome of action.
5. `dried` $\rightarrow$ **Past Perfect / Eternal:** memory, nostalgia, immutability.

> **Botanical Filter:** Before finalizing `(flower_id, color, bud_stage)`, the engine checks `color in flower.available_colors` and `bud_stage in flower.available_stages`. If botanically invalid (e.g., a blue sunflower or dried tulip), the engine resolves to the closest valid color/stage or substitutes a semantic synonym from `fallback_ids`.

---

### 4.3. Module 3: Acrophonic Level (Letter-by-Letter Translation)

Words routed to `acrophonic_ru` or `acrophonic_lat` are grouped into a tight cluster and wrapped in foliage "quotation marks" (Monstera or Chamaedorea palm leaves). Mixed-script texts automatically code-switch per word.

#### Module 3-RU: Cyrillic (All 33 Letters)
* **А**: Anemone *(Alstroemeria / Aster)*
* **Б**: Bouvardia *(Brassica / Beargrass)*
* **В**: Veronica *(Vaccinium)*
* **Г**: Carnation / Gvozdika *(Gerbera / Gypsophila)*
* **Д**: Delphinium *(Dianthus)*
* **Е**: Blackberry branch / Ezhevika *(Spruce / Nobilis)*
* **Ё**: Spruce / Nobilis *(Rubus + 2 small berries)*
* **Ж**: Genista *(Yellow Rose by color)*
* **З**: Zantedeschia *(Solidago / Goldenrod)*
* **И**: Iris *(Ilex)*
* **Й**: Ilex, short stem *(short-cut Iris)*
* **К**: Calla *(Campanula / Craspedia)*
* **Л**: Lisianthus *(Lilium / Limonium)*
* **М**: Matthiola *(Matricaria)*
* **Н**: Narcissus *(Nerine)*
* **О**: Orchid *(Ozothamnus)*
* **П**: Peony *(Protea / Sunflower)*
* **Р**: Rose *(Ranunculus / Ruscus)*
* **С**: Statice *(Solidago / Santini)*
* **Т**: Tulip *(Trachelium)*
* **У**: Ornamental Dill / Ammi *(Russian: Ukrop)*
* **Ф**: Freesia *(Forsythia / Pistacia)*
* **Х**: Chrysanthemum *(Chamelaucium)*
* **Ц**: Celosia *(Cineraria)*
* **Ч**: Eryngium / Thistle *(Dark Calla)*
* **Ш**: Rosehip branch / Shipovnik
* **Щ**: Amaranthus / Shchiritsa
* **Ъ**: Equisetum short segment *(hard separator inside cluster)*
* **Ы**: Snowberry / Symphoricarpos *(matte dark Iris)*
* **Ь**: Asparagus Plumosus small plume *(woven beside the preceding flower as softening)*
* **Э**: Eustoma *(Eucalyptus / Eryngium)*
* **Ю**: Juno Iris *(Yucca leaf)*
* **Я**: Hypericum berries branch *(Orchis / Orchid)*

#### Module 3-LAT: Latin (All 26 Letters A–Z + Diacritics)
Built on international botanical nomenclature to maximize overlap with standard wholesale inventory:
* **A**: `Anemone` *(Alstroemeria / Aster)*
* **B**: `Bouvardia` *(Brassica / Beargrass)*
* **C**: `Chrysanthemum` *(Carnation / Celosia / Calla)*
* **D**: `Delphinium` *(Dianthus / Dahlia)*
* **E**: `Eustoma` *(Eryngium / Eucalyptus)*
* **F**: `Freesia` *(Forsythia / Fritillaria)*
* **G**: `Gypsophila` *(Gerbera / Gladiolus / Genista)*
* **H**: `Hydrangea` *(Hypericum / Hyacinthus / Hippeastrum)*
* **I**: `Iris` *(Ilex)*
* **J**: `Juncus` *(Juniperus / Jasminum)*
* **K**: `Kangaroo Paw (Anigozanthos)` *(Kniphofia / Kentia)*
* **L**: `Lisianthus` *(Lilium / Limonium)*
* **M**: `Matthiola` *(Matricaria / Monstera)*
* **N**: `Narcissus` *(Nerine / Nobilis)*
* **O**: `Orchid` *(Ornithogalum / Ozothamnus)*
* **P**: `Paeonia` *(Protea / Pistacia / Pittosporum)*
* **Q**: `Queen Anne's Lace (Ammi majus)` *(Quercus)*
* **R**: `Rosa` *(Ranunculus / Ruscus / Rubus)*
* **S**: `Statice` *(Solidago / Salal / Santini)*
* **T**: `Tulipa` *(Trachelium / Thistle)*
* **U**: `Uniola (Chasmanthium)` *(Umbrella Sedge / Cyperus)*
* **V**: `Veronica` *(Viburnum)*
* **W**: `Waxflower (Chamelaucium)` *(Willow / Salix)*
* **X**: `Xerophyllum (Beargrass)` *(Xeranthemum)* — looped tightly inside the letter cluster
* **Y**: `Yarrow (Achillea)` *(Yucca)*
* **Z**: `Zantedeschia` *(Zinnia)*

> **Diacritics Rule (`é, ü, ñ, ç, ơ`, etc.):** Select the base `A–Z` flower and place 1 tiny waxflower or gypsophila floret directly beside it as an accent marker.

---

### 4.4. Module 4: Syllabic Stenography (Softened Bud-Count Rule)

1. **Phonetic Mapping:**
   * Isolated vowels: round single bloom (1 carnation, 1 gerbera, 1 Santini bloom).
   * Voiced/hard consonants: rigid vertical (`gladiolus`, `delphinium`, `eryngium`).
   * Voiceless/soft consonants: fluffy vertical (`matthiola`, `astilbe`, `amaranthus`).
   * Hard syllable $\rightarrow$ `chrysanthemum_santini` (spray stem).
   * Soft/melodic syllable $\rightarrow$ `rose_spray` (spray stem).
   * Hissing/muffled syllable $\rightarrow$ `carnation_spray`.

2. **Softened Bud-Count Tiers (Preserving Natural Habitus & Zero Waste):**
   * **1–2 syllables:** 1 single bloom OR 1 compact spray offshoot (`1–2 open buds`).
   * **3–5 syllables:** 1 full spray branch (`target: 3–5 open buds`; small closed green buds are **not** stripped so natural volume and vase life remain intact).
   * **6+ syllables:** 2 spray branches paired together at the base with tape or a beargrass loop as a hyphenation mark (`6+ open buds total`).

---

### 4.5. Module 5: Spatial Syntax, Punctuation & Global Adaptation

#### Foliage Punctuation
| Symbol | Element (ID) | Assembly Instruction |
| :--- | :--- | :--- |
| `Space` | `pistacia` (Pistacia) | Airy separation between semantic blocks |
| `.` | `salal` (Salal leaf) *or* `1 hypericum berry` | Place at the outer edge to mark sentence completion |
| `,` | `beargrass` (Beargrass) | 1 graceful loop between elements |
| `—` | `equisetum` *or* `ruscus_italian` | Straight graphic line placed diagonally or horizontally |
| `...` | `eucalyptus_parvifolia` *or* `ruscus_israeli` | Trailing branch extending beyond the bouquet contour |
| `?` | `steelgrass` + `1 Santini button / berry` | Arched steelgrass with a green button/berry at the base (or fiddlehead fern) |
| `!` | `aspidistra` (rolled arrow) | Pointing **UP** (`sentiment >= 0`), pointing **DOWN** (`sentiment < 0`) |
| `« »` / `( )` | `monstera` / `chamaedorea` / `asparagus_plumosus` | Frame name clusters or parenthetical phrases from both sides |
| `Paragraph` | `Eucalyptus` cultivar switch | Switch background cultivar (e.g., *Populus* to *Cinerea*) |

#### Spatial Layers & Language-Family Scalability
* **Analytic / Base SVO Syntax:** Subject $\rightarrow$ `top_center`; Predicate/Vector $\rightarrow$ `mid_diagonal`; Object $\rightarrow$ `base_bottom`.
* **Logographic Languages (`ZH`, `JA`):** Central focal flower represents the semantic **radical**; bent linear greens (`beargrass`, `steelgrass`, `aspidistra`) physically trace the character's phonetic/stroke layout.
* **Agglutinative Languages (`TR`, `JA`, `KO`):** Small suffix blooms are taped along the stem of the base root flower at varying heights to denote case, direction, or tense.

---

## 5. Output Standards

### 5.1. Cultural Stem-Parity Balancing
```python
def balance_stems(items: list, sentiment: float) -> list:
    total = sum(item.count for item in items if item.counts_toward_parity)
    target_is_even = sentiment < 0  # Even count reserved strictly for curses, grief, or harsh negatives
    if (total % 2 == 0) != target_is_even:
        items.append(neutral_foliage_spacer(id="salal", count=1))
    return items
```

### 5.2. AI Visualization Prompt Template
> `Professional studio photography of a [mood_adjectives] floral arrangement. Recipe: [exact_stem_counts_and_flower_descriptions], [foliage_punctuation_instructions]. Soft romantic studio lighting, infinite neutral [tone_background] background, macro details, hyperrealistic, 8k, depth of field. --ar 4:5`

### 5.3. Sample API Response (`POST /api/v1/translate`)

Request: `{"text": "For Alex. Open heart!", "season": "summer", "budget": "standard"}`

```json
{
  "request_id": "fc-31-9042",
  "sentiment_polarity": "positive_neutral",
  "target_parity": "odd",
  "total_stems": 13,
  "tokens": [
    {
      "raw_token": "For",
      "module_used": "syllabic",
      "flower_id": "rose_spray",
      "flower_name": "Pink Spray Rose",
      "stem_count": 1,
      "spatial_layer": "base_bottom",
      "florist_note": "1 compact spray rose offshoot (target: 1–2 open buds).",
      "decoder_explanation": "Preposition 'For' (1 soft syllable) is encoded as a delicate spray rosebud."
    },
    {
      "raw_token": "Alex",
      "module_used": "acrophonic_lat",
      "flower_id": "cluster_alex",
      "flower_name": "Cluster: Anemone + Lisianthus + Eustoma + Xerophyllum",
      "stem_count": 4,
      "spatial_layer": "base_bottom",
      "florist_note": "Group 1 Anemone, 1 Lisianthus, 1 Eustoma, and 1 tight Beargrass loop into a compact cluster; frame with Chamaedorea palm leaves.",
      "decoder_explanation": "The name 'Alex' is spelled via international Latin acrophony (A-L-E-X)."
    },
    {
      "raw_token": ".",
      "module_used": "syntax",
      "flower_id": "salal",
      "flower_name": "Salal Leaf",
      "stem_count": 1,
      "spatial_layer": "filler",
      "florist_note": "Place 1 salal leaf as a sentence divider.",
      "decoder_explanation": "Salal leaf marks the end of the first clause (period)."
    },
    {
      "raw_token": "Open",
      "module_used": "semantic_core",
      "flower_id": "eustoma",
      "flower_name": "White Eustoma (full bloom)",
      "color": "white",
      "bud_stage": "full_bloom",
      "stem_count": 5,
      "spatial_layer": "top_center",
      "florist_note": "Ring of 5 fully bloomed white eustoma stems around the focal center.",
      "decoder_explanation": "Fully open white eustoma signifies pure sincerity and openness in the present."
    },
    {
      "raw_token": "heart",
      "module_used": "semantic_core",
      "flower_id": "rose_single",
      "flower_name": "Red Single Rose (reflexed)",
      "color": "red",
      "bud_stage": "full_bloom",
      "stem_count": 1,
      "spatial_layer": "top_center",
      "florist_note": "1 large red rose in the dead center with reflexed petals.",
      "decoder_explanation": "A reflexed red rose represents an exposed, open heart and deep feeling."
    },
    {
      "raw_token": "!",
      "module_used": "syntax",
      "flower_id": "aspidistra",
      "flower_name": "Aspidistra Leaf",
      "stem_count": 1,
      "spatial_layer": "mid_diagonal",
      "florist_note": "Roll 1 aspidistra leaf into a tight arrow pointing straight up.",
      "decoder_explanation": "Upward aspidistra arrow denotes an exclamation mark and strong affirmation."
    }
  ],
  "ai_image_prompt": "Professional studio photography of a romantic structural bouquet. Center: 1 massive reflexed red rose surrounded by 5 stems of blooming white eustoma. Base: 1 small pink spray rose, a tight cluster of 1 anemone, 1 eustoma, and 1 looped beargrass blade framed by palm leaves, plus 1 salal leaf. On the side, 1 green aspidistra leaf rolled into a sharp arrow pointing up. Soft romantic studio lighting, infinite neutral light grey background, 8k, photorealistic. --ar 4:5"
}
```