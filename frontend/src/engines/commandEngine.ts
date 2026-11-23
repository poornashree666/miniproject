import type { ParsedVoiceCommand, TrustedContact, VoiceIntent } from '../types.ts';

// Normalize Unicode Indic digits (Devanagari, Kannada, Tamil, Telugu, Malayalam, Bengali) to ASCII 0-9
const INDIC_DIGIT_RANGES: Array<[number, number]> = [
  [0x0966, 0x096f], // Devanagari (Hindi / Marathi)
  [0x09e6, 0x09ef], // Bengali
  [0x0be6, 0x0bef], // Tamil
  [0x0c66, 0x0c6f], // Telugu
  [0x0ce6, 0x0cef], // Kannada
  [0x0d66, 0x0d6f], // Malayalam
];

function normalizeDigits(input: string): string {
  let out = '';
  for (let i = 0; i < input.length; i += 1) {
    const code = input.charCodeAt(i);
    let mapped: string | null = null;
    for (const [start, end] of INDIC_DIGIT_RANGES) {
      if (code >= start && code <= end) {
        mapped = String(code - start);
        break;
      }
    }
    out += mapped ?? input[i];
  }
  return out;
}

// Normalize Indic virama/trailing zero-width joiners so inflected words match cleanly
function normalizeForMatch(text: string): string {
  return normalizeDigits(text)
    .toLowerCase()
    .replace(/\u200c|\u200d/g, '')
    .replace(/[\u094d\u09cd\u0bcd\u0c4d\u0ccd\u0d4d]/g, '');
}

const DIRECT_PHRASE_VALUES: Array<[string, number]> = [
  // Multi-word English & regional high-frequency amounts
  ['ten thousand', 10000],
  ['five thousand', 5000],
  ['three thousand', 3000],
  ['two thousand five hundred', 2500],
  ['two thousand', 2000],
  ['one thousand five hundred', 1500],
  ['fifteen hundred', 1500],
  ['twelve hundred', 1200],
  ['one thousand', 1000],
  ['five hundred', 500],
  ['three hundred', 300],
  ['two hundred fifty', 250],
  ['two hundred', 200],
  ['one hundred', 100],
  // Kannada
  ['ಹತ್ತು ಸಾವಿರ', 10000],
  ['ಐದು ಸಾವಿರ', 5000],
  ['ಎರಡು ಸಾವಿರದ ಐನೂರು', 2500],
  ['ಎರಡು ಸಾವಿರ', 2000],
  ['ಒಂದು ಸಾವಿರದ ಐನೂರು', 1500],
  ['ಒಂದು ಸಾವಿರ', 1000],
  ['ಸಾವಿರ', 1000],
  ['ಐನೂರು', 500],
  ['ಇನ್ನೂರು', 200],
  ['ನೂರು', 100],
  ['aidu saavira', 5000],
  ['eradu saavira', 2000],
  ['ondu saavira', 1000],
  ['saavira', 1000],
  ['ainooru', 500],
  ['nooru', 100],
  // Hindi & Marathi
  ['दस हजार', 10000],
  ['पांच हजार', 5000],
  ['पाँच हजार', 5000],
  ['पाच हजार', 5000],
  ['दो हजार पांच सौ', 2500],
  ['दो हजार', 2000],
  ['दोन हजार', 2000],
  ['एक हजार', 1000],
  ['पांच सौ', 500],
  ['पाँच सौ', 500],
  ['पाचशे', 500],
  ['दो सौ', 200],
  ['दोनशे', 200],
  ['हजार', 1000],
  ['हज़ार', 1000],
  ['सौ', 100],
  ['शंभर', 100],
  ['panch hazar', 5000],
  ['do hazar', 2000],
  ['ek hazar', 1000],
  ['hazar', 1000],
  ['panch sau', 500],
  ['paanch sau', 500],
  // Tamil
  ['ஐயாயிரம்', 5000],
  ['இரண்டாயிரம்', 2000],
  ['ஆயிரம்', 1000],
  ['ஐந்நூறு', 500],
  ['இருநூறு', 200],
  ['நூறு', 100],
  // Telugu
  ['ఐదు వేలు', 5000],
  ['రెండు వేలు', 2000],
  ['వెయ్యి', 1000],
  ['ఐదువందలు', 500],
  ['ఐదు వందలు', 500],
  ['రెండువందలు', 200],
  ['వంద', 100],
  ['నూరు', 100],
  // Malayalam
  ['അയ്യായിരം', 5000],
  ['രണ്ടായിരം', 2000],
  ['ആയിരം', 1000],
  ['അഞ്ഞൂറ്', 500],
  ['ഇരുന്നൂറ്', 200],
  ['നൂറ്', 100],
  // Bengali
  ['পাঁচ হাজার', 5000],
  ['দুই হাজার', 2000],
  ['হাজার', 1000],
  ['পাঁচশ', 500],
  ['দুই শত', 200],
  ['একশ', 100],
];

const ENGLISH_UNITS: Record<string, number> = {
  zero: 0,
  one: 1,
  two: 2,
  three: 3,
  four: 4,
  five: 5,
  six: 6,
  seven: 7,
  eight: 8,
  nine: 9,
  ten: 10,
  eleven: 11,
  twelve: 12,
  thirteen: 13,
  fourteen: 14,
  fifteen: 15,
  sixteen: 16,
  seventeen: 17,
  eighteen: 18,
  nineteen: 19,
  twenty: 20,
  thirty: 30,
  forty: 40,
  fifty: 50,
  sixty: 60,
  seventy: 70,
  eighty: 80,
  ninety: 90,
};

function parseCompoundEnglishNumber(text: string): number | null {
  const tokens = text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter(Boolean);

  let total = 0;
  let current = 0;
  let foundAny = false;

  for (const tok of tokens) {
    if (tok === 'and') continue;

    if (/^\d+$/.test(tok)) {
      if (foundAny && current > 0) {
        total += current;
        current = 0;
      }
      current += Number(tok);
      foundAny = true;
    } else if (tok in ENGLISH_UNITS) {
      current += ENGLISH_UNITS[tok];
      foundAny = true;
    } else if (tok === 'hundred') {
      current = (current === 0 ? 1 : current) * 100;
      foundAny = true;
    } else if (tok === 'thousand') {
      total += (current === 0 ? 1 : current) * 1000;
      current = 0;
      foundAny = true;
    } else if (tok === 'lakh' || tok === 'lac') {
      total += (current === 0 ? 1 : current) * 100000;
      current = 0;
      foundAny = true;
    } else if (foundAny) {
      // Stop accumulating once we leave the numeric phrase
      break;
    }
  }

  if (!foundAny) return null;
  const result = total + current;
  return result > 0 && result <= 100000 ? result : null;
}

export function extractAmount(rawText: string): number | null {
  const normalized = normalizeDigits(rawText).replace(/,/g, '').toLowerCase();

  // 1. Handle compact shorthand like "2k", "1.5k", "5k"
  const kMatch = normalized.match(/\b(\d+(?:\.\d{1,2})?)\s*k\b/);
  if (kMatch) {
    const val = Math.round(Number(kMatch[1]) * 1000);
    if (Number.isFinite(val) && val > 0 && val <= 100000) {
      return val;
    }
  }

  // 2. Handle hybrid digit + multiplier e.g. "2 thousand 500" or "2 thousand"
  const hybridMatch = normalized.match(/\b(\d{1,2})\s+thousand(?:\s+(?:and\s+)?(\d{1,3}))?\b/);
  if (hybridMatch) {
    const base = Number(hybridMatch[1]) * 1000 + (hybridMatch[2] ? Number(hybridMatch[2]) : 0);
    if (Number.isFinite(base) && base > 0 && base <= 100000) {
      return base;
    }
  }

  // 3. Direct numeric digits (with optional ₹ or Rs prefix)
  const digitMatch = normalized.match(/(?:₹|rs\.?\s*)?(\d{1,6})(?:\.\d{1,2})?\b/);
  if (digitMatch) {
    const num = Number(digitMatch[1]);
    if (Number.isFinite(num) && num > 0 && num <= 100000) {
      return num;
    }
  }

  // 4. Compound English number words (e.g. "two thousand five hundred", "seventy five")
  const compoundEn = parseCompoundEnglishNumber(normalized);
  if (compoundEn !== null) {
    return compoundEn;
  }

  // 5. Multilingual number phrases sorted longest-first
  for (const [phrase, value] of DIRECT_PHRASE_VALUES) {
    if (normalized.includes(phrase)) {
      return value;
    }
  }

  return null;
}

// Phonetic skeleton normalizer for Indian English & transliterated Indic speech-to-text
function phoneticSkeleton(word: string): string {
  return word
    .toLowerCase()
    .replace(/[^a-z]/g, '')
    .replace(/ph/g, 'f')
    .replace(/bh/g, 'b')
    .replace(/dh/g, 'd')
    .replace(/th/g, 't')
    .replace(/kh/g, 'k')
    .replace(/gh/g, 'g')
    .replace(/sh/g, 's')
    .replace(/ch/g, 'c')
    .replace(/ksh/g, 'ks')
    .replace(/x/g, 'ks')
    .replace(/w/g, 'v')
    .replace(/ee|ea|y/g, 'i')
    .replace(/oo/g, 'u')
    .replace(/(.)\1+/g, '$1');
}

// Unified Brahmic-script (Devanagari, Bengali, Tamil, Telugu, Kannada, Malayalam) to Latin transliterator
const BRAHMIC_BASES = [0x0900, 0x0980, 0x0b80, 0x0c00, 0x0c80, 0x0d00];
const BRAHMIC_INDEPENDENT_VOWELS: Record<number, string> = {
  0x05: 'a',
  0x06: 'a',
  0x07: 'i',
  0x08: 'i',
  0x09: 'u',
  0x0a: 'u',
  0x0e: 'e',
  0x0f: 'e',
  0x10: 'ai',
  0x12: 'o',
  0x13: 'o',
  0x14: 'au',
};
const BRAHMIC_CONSONANTS: Record<number, string> = {
  0x15: 'k',
  0x16: 'kh',
  0x17: 'g',
  0x18: 'gh',
  0x19: 'ng',
  0x1a: 'ch',
  0x1b: 'ch',
  0x1c: 'j',
  0x1d: 'jh',
  0x1e: 'nj',
  0x1f: 't',
  0x20: 'th',
  0x21: 'd',
  0x22: 'dh',
  0x23: 'n',
  0x24: 't',
  0x25: 'th',
  0x26: 'd',
  0x27: 'dh',
  0x28: 'n',
  0x29: 'n',
  0x2a: 'p',
  0x2b: 'ph',
  0x2c: 'b',
  0x2d: 'bh',
  0x2e: 'm',
  0x2f: 'y',
  0x30: 'r',
  0x31: 'r',
  0x32: 'l',
  0x33: 'l',
  0x34: 'l',
  0x35: 'v',
  0x36: 'sh',
  0x37: 'sh',
  0x38: 's',
  0x39: 'h',
};
const BRAHMIC_MATRAS: Record<number, string> = {
  0x3e: 'a',
  0x3f: 'i',
  0x40: 'i',
  0x41: 'u',
  0x42: 'u',
  0x46: 'e',
  0x47: 'e',
  0x48: 'ai',
  0x4a: 'o',
  0x4b: 'o',
  0x4c: 'au',
};

function transliterateBrahmicToLatin(input: string): string {
  let out = '';
  let i = 0;
  while (i < input.length) {
    const code = input.charCodeAt(i);
    const base = BRAHMIC_BASES.find((b) => code >= b && code < b + 0x80);
    if (base === undefined) {
      out += input[i];
      i += 1;
      continue;
    }

    const offset = code - base;
    if (offset in BRAHMIC_INDEPENDENT_VOWELS) {
      out += BRAHMIC_INDEPENDENT_VOWELS[offset];
      i += 1;
    } else if (offset in BRAHMIC_CONSONANTS) {
      out += BRAHMIC_CONSONANTS[offset];
      const nextCode = i + 1 < input.length ? input.charCodeAt(i + 1) : 0;
      const nextOffset = nextCode >= base && nextCode < base + 0x80 ? nextCode - base : -1;
      if (nextOffset === 0x4d) {
        // Virama suppresses inherent vowel
        i += 2;
      } else if (nextOffset in BRAHMIC_MATRAS) {
        out += BRAHMIC_MATRAS[nextOffset];
        i += 2;
      } else {
        out += 'a';
        i += 1;
      }
    } else if (offset === 0x02) {
      out += 'n';
      i += 1;
    } else if (offset === 0x03) {
      out += 'h';
      i += 1;
    } else if (offset in BRAHMIC_MATRAS) {
      out += BRAHMIC_MATRAS[offset];
      i += 1;
    } else {
      i += 1;
    }
  }
  return out;
}

function levenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;
  const dp: number[] = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i += 1) {
    let prev = dp[0];
    dp[0] = i;
    for (let j = 1; j <= n; j += 1) {
      const temp = dp[j];
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[j] = Math.min(dp[j] + 1, dp[j - 1] + 1, prev + cost);
      prev = temp;
    }
  }
  return dp[n];
}

const STOP_WORDS = new Set([
  // English verbs, prepositions, currency, fillers
  'send',
  'pay',
  'transfer',
  'give',
  'money',
  'rupees',
  'rupee',
  'please',
  'check',
  'balance',
  'bill',
  'history',
  'to',
  'for',
  'the',
  'my',
  'and',
  'rs',
  'only',
  'now',
  'from',
  'with',
  'friend',
  'someone',
  'person',
  'anyone',
  'account',
  'number',
  'today',
  'family',
  'confirm',
  'amount',
  'please',
  // Romanized Indian verbs/currency/pronouns/postpositions
  'rupaye',
  'rupiya',
  'rupai',
  'rupayi',
  'rupayalu',
  'rupa',
  'rupay',
  'taka',
  'paise',
  'kaluhisi',
  'kaluhisu',
  'kalisi',
  'pavatisi',
  'kodi',
  'kodu',
  'maadi',
  'bhejo',
  'bhejen',
  'bhejiye',
  'pathava',
  'pathao',
  'dao',
  'anuppu',
  'anuppungal',
  'pampu',
  'pampandi',
  'pampinchu',
  'ayakkuka',
  'ayaku',
  'avarige',
  'avare',
  'nanna',
  'nimage',
  'namage',
  'mera',
  'meri',
  'mere',
  'humko',
  'aapko',
  'yennoda',
  'naa',
  'ente',
  'majhe',
  'amar',
  // Number words (English + transliterated Indic)
  'hundred',
  'thousand',
  'lakh',
  'one',
  'two',
  'three',
  'four',
  'five',
  'six',
  'seven',
  'eight',
  'nine',
  'ten',
  'twenty',
  'thirty',
  'forty',
  'fifty',
  'sixty',
  'seventy',
  'eighty',
  'ninety',
  'ondu',
  'eradu',
  'mooru',
  'nalku',
  'aidu',
  'nooru',
  'ainooru',
  'saavira',
  'panch',
  'paanch',
  'hazar',
  'sau',
]);

const INDIC_STOP_WORDS = new Set([
  'ರೂಪಾಯಿ',
  'ರೂಪಾಯಿಗಳು',
  'ಕಳುಹಿಸಿ',
  'ಕಳುಹಿಸು',
  'ಪಾವತಿಸಿ',
  'ಕೊಡಿ',
  'ಮಾಡಿ',
  'ಅವರಿಗೆ',
  'ನನ್ನ',
  'ನಿಮಗೆ',
  'ನಮಗೆ',
  'ಹಣ',
  'ಬ್ಯಾಲೆನ್ಸ್',
  'रुपये',
  'रुपया',
  'रुपए',
  'पैसे',
  'भेजें',
  'भेजो',
  'भेजिए',
  'दीजिए',
  'करें',
  'मेरा',
  'को',
  'के',
  'लिए',
  'पाठवा',
  'माझे',
  'ரூபாய்',
  'அனுப்பு',
  'அனுப்புங்கள்',
  'பணம்',
  'రూపాయలు',
  'పంపు',
  'పంపండి',
  'చెల్లించు',
  'డబ్బు',
  'രൂപ',
  'അയക്കുക',
  'അയക്കൂ',
  'പണം',
  'টাকা',
  'পাঠান',
  'দাও',
]);

const INDIC_CASE_SUFFIXES = [
  'ಅವರಿಗೆ',
  'ಯವರಿಗೆ',
  'ನಿಗೆ',
  'ರಿಗೆ',
  'ಕ್ಕೆ',
  'ಗೆ',
  'गారికి',
  'గారికి',
  'வுக்கு',
  'க்கு',
  'യ്ക്ക്',
  'ിന്',
  'ന്',
  'ला',
  'को',
  'के',
  'की',
  'का',
  'কে',
  'కి',
  'కు',
];

function stripIndicCaseSuffix(word: string): string {
  const clean = word.replace(/\u200c|\u200d/g, '');
  for (const suffix of INDIC_CASE_SUFFIXES) {
    if (clean.length >= suffix.length + 2 && clean.endsWith(suffix)) {
      return clean.slice(0, clean.length - suffix.length);
    }
  }
  return clean;
}

const RELATION_ALIASES = new Set([
  'son',
  'daughter',
  'brother',
  'sister',
  'doctor',
  'clinic',
  'grocery',
  'milk',
  'dairy',
  'electricity',
  'water',
  'power',
  'current',
  'ಮಗ',
  'ಮಗಳು',
  'ಅಣ್ಣ',
  'ವೈದ್ಯರು',
  'ಹಾಲು',
  'बेटा',
  'बेटी',
  'डॉक्टर',
  'दूध',
  'மகன்',
  'மகள்',
  'மருத்துவர்',
  'பால்',
  'కొడుకు',
  'కూతురు',
  'డాక్టర్',
  'పాలు',
  'മകൻ',
  'മകൾ',
  'ഡോക്ടർ',
  'പാൽ',
  'मुलगा',
  'मुलगी',
  'ছেলে',
  'মেয়ে',
  'ডাক্তার',
  'দুধ',
]);

function consonantSkeleton(latinWord: string): string {
  const skel = phoneticSkeleton(latinWord);
  // Keep first character + consonants only so vowel/aspirate drift matches without crossing distinct consonants
  if (!skel) return '';
  return skel[0] + skel.slice(1).replace(/[aeiou]/g, '');
}

function tokenizeNormalizedWords(rawText: string): {
  words: string[];
  stemmed: string[];
} {
  const normalized = normalizeForMatch(rawText);
  const words = normalized.split(/[\s,.;!?'"()₹/:-]+/).filter(Boolean);
  const stemmed = words.map(stripIndicCaseSuffix);
  return { words, stemmed };
}

function matchContact(rawText: string, contacts: TrustedContact[]): TrustedContact | null {
  const text = normalizeForMatch(rawText);
  const { words, stemmed } = tokenizeNormalizedWords(rawText);

  // Pass 1A: Exact phoneLast4, multi-word full name, whole-word name parts, or non-relation aliases across ALL contacts
  for (const contact of contacts) {
    if (
      contact.phoneLast4 &&
      contact.phoneLast4 !== '0000' &&
      words.includes(contact.phoneLast4)
    ) {
      return contact;
    }

    const full = normalizeForMatch(contact.name);
    const parts = full.split(/\s+/).filter((p) => p.length >= 3 && p !== 'dr');
    if (parts.length >= 2 && text.includes(full)) {
      return contact;
    }
    if (
      parts.some(
        (part) => words.includes(part) || stemmed.includes(part)
      )
    ) {
      return contact;
    }

    const matchedNameAlias = contact.aliases.some((alias) => {
      const normAlias = normalizeForMatch(alias);
      if (normAlias.length < 2 || RELATION_ALIASES.has(normAlias)) return false;
      return words.includes(normAlias) || stemmed.includes(normAlias);
    });
    if (matchedNameAlias) {
      return contact;
    }
  }

  // Pass 1B: Relation aliases (strictly whole-word so 'ಮಗ' never matches 'ಮಗಳು' or 'ನಿಮಗೆ', and 'son' never matches 'person')
  for (const contact of contacts) {
    const matchedRelation = contact.aliases.some((alias) => {
      const normAlias = normalizeForMatch(alias);
      if (!RELATION_ALIASES.has(normAlias)) return false;
      return words.includes(normAlias) || stemmed.includes(normAlias);
    });
    if (matchedRelation) {
      return contact;
    }
  }

  // Pass 2: Transliterated + consonant-skeleton exact match (handles Kavita/Kavitha, Laxmi/Lakshmi, Rameesh/Ramesh, and all Indic scripts without confusing Rajesh/Mahesh/Priya with Ramesh)
  const strippedRaw = rawText
    .split(/\s+/)
    .map(stripIndicCaseSuffix)
    .join(' ');
  const latinizedText = transliterateBrahmicToLatin(strippedRaw);
  const spokenWords = latinizedText
    .toLowerCase()
    .replace(/[^a-z\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 3 && !STOP_WORDS.has(w));

  if (spokenWords.length === 0) return null;

  for (const contact of contacts) {
    const candidateTokens = [
      ...contact.name.toLowerCase().replace(/[^a-z\s]/g, ' ').split(/\s+/),
      ...contact.aliases
        .filter((a) => /^[a-z\s]+$/i.test(a) && !RELATION_ALIASES.has(a.toLowerCase()))
        .flatMap((a) => a.toLowerCase().split(/\s+/)),
    ].filter((t) => t.length >= 4 && !STOP_WORDS.has(t));

    for (const spoken of spokenWords) {
      const spokenSkel = phoneticSkeleton(spoken);
      const spokenCons = consonantSkeleton(spoken);
      if (spokenSkel.length < 3) continue;

      for (const target of candidateTokens) {
        const targetSkel = phoneticSkeleton(target);
        const targetCons = consonantSkeleton(target);
        if (targetSkel.length < 3) continue;

        if (spokenSkel === targetSkel) {
          return contact;
        }
        // Consonant skeleton equality matches vowel/aspirate spelling drift (Kavita/Kavitha, Rameesh/Ramesh, Laxmi/Lakshmi, Nandani/Nandini)
        // Require >=3 consonants AND same initial letter so short/unrelated words never collide
        if (
          targetCons.length >= 3 &&
          spokenCons.length >= 3 &&
          spokenCons === targetCons
        ) {
          return contact;
        }
      }
    }
  }

  return null;
}

function detectBillCategory(rawText: string): 'electricity' | 'water' | 'mobile' | 'pharmacy' | null {
  const t = rawText.toLowerCase();
  if (
    /(electric|power|bescom|bestcom|current|light|ವಿದ್ಯುತ್|ಕರೆಂಟ್|बिजली|वीज|மின்சாரம்|కరెంట్|విద్యుత్|വൈദ്യുതി|বিদ্যুৎ)/.test(
      t
    )
  )
    return 'electricity';
  if (/(water|bwssb|ನೀರು|पानी|पाणी|தண்ணீர்|నీరు|വെള്ളം|জল)/.test(t)) return 'water';
  if (/(mobile|phone|recharge|prepaid|ಮೊಬೈಲ್|रीचार्ज|मोबाइल|மொபைல்|రీఛార్జ్|മൊബൈൽ|মোবাইল)/.test(t))
    return 'mobile';
  if (/(pharmacy|medicine|medical|chemist|apollo|ಔಷಧ|दवाई|औषध|மருந்து|మందులు|മരുന്ന്|ওষুধ)/.test(t))
    return 'pharmacy';
  return null;
}

function extractDirectIdentifier(rawText: string): {
  identifier: string;
  strippedText: string;
} | null {
  const upiMatch = rawText.match(/\b([a-z0-9._-]{2,}@[a-z0-9]{2,})\b/i);
  if (upiMatch) {
    return {
      identifier: upiMatch[1].toLowerCase(),
      strippedText: rawText.replace(upiMatch[0], ' '),
    };
  }

  const mobileMatch = rawText.match(/(?:\+91[\s-]?)?([6-9]\d{4}[\s-]?\d{5})\b/);
  if (mobileMatch) {
    const digits = mobileMatch[1].replace(/\D/g, '');
    if (digits.length === 10) {
      return {
        identifier: digits,
        strippedText: rawText.replace(mobileMatch[0], ' '),
      };
    }
  }

  return null;
}

function toTitleCase(text: string): string {
  return text
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
}

export function buildDirectPayee(rawInput: string, optionalName?: string): TrustedContact | null {
  const trimmed = rawInput.trim();
  if (!trimmed) return null;

  const normalizedDigits = normalizeDigits(trimmed);
  const customName = optionalName?.trim();

  // Case 1: Explicit UPI ID (e.g. rohan.sharma@okaxis)
  if (/^[a-z0-9._-]{2,}@[a-z0-9]{2,}$/i.test(trimmed)) {
    const upiId = trimmed.toLowerCase();
    const handle = upiId.split('@')[0].replace(/[._-]+/g, ' ');
    const displayName = customName || toTitleCase(handle) || upiId;
    return {
      id: `direct-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: displayName,
      relation: 'Direct UPI Payee',
      upiId,
      phoneLast4: '0000',
      aliases: [],
    };
  }

  // Case 2: 10-digit Indian mobile number (with optional +91 / spaces / dashes)
  const digitsOnly = normalizedDigits.replace(/\D/g, '');
  const mobile10 =
    digitsOnly.length === 12 && digitsOnly.startsWith('91')
      ? digitsOnly.slice(2)
      : digitsOnly;
  if (/^[6-9]\d{9}$/.test(mobile10)) {
    return {
      id: `direct-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: customName || `Mobile ${mobile10}`,
      relation: 'Mobile Number Payee',
      upiId: `${mobile10}@upi`,
      phoneLast4: mobile10.slice(-4),
      aliases: [],
    };
  }

  // Case 3: Any arbitrary person / shop name
  const cleanedName = trimmed.replace(/[^\p{L}\p{N}\s.'-]/gu, ' ').replace(/\s+/g, ' ').trim();
  if (cleanedName.length < 2) return null;
  const latinSlug = transliterateBrahmicToLatin(cleanedName)
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '')
    .slice(0, 18);
  const handleSlug = latinSlug || 'payee';

  return {
    id: `direct-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    name: customName || toTitleCase(cleanedName),
    relation: 'One-Time Payee',
    upiId: `${handleSlug}@okswara`,
    phoneLast4: '0000',
    aliases: [],
  };
}

function extractSpokenRecipientHint(textForAmount: string): string | null {
  // 1. English "to|for <Name>"
  const toMatch = textForAmount.match(/(?:to|for)\s+([a-zA-Z\u0900-\u0DFF.\s]{2,30})/i);
  if (toMatch && toMatch[1]) {
    const candidate = toMatch[1]
      .replace(/\b(rupees|rupee|rs|only|please|now)\b/gi, '')
      .replace(/\s+/g, ' ')
      .trim();
    if (candidate.length >= 2 && !STOP_WORDS.has(candidate.toLowerCase())) {
      return candidate;
    }
  }

  // 2. Indic attached/spaced dative postposition anywhere in the phrase
  const tokens = textForAmount
    .replace(/\u200c|\u200d/g, '')
    .split(/[\s,.;!?'"()₹/-]+/)
    .filter(Boolean);

  for (let i = 0; i < tokens.length; i += 1) {
    const tok = tokens[i];
    if (/^\d+(?:\.\d+)?$/.test(tok)) continue;
    const lowerTok = tok.toLowerCase();
    if (STOP_WORDS.has(lowerTok) || INDIC_STOP_WORDS.has(tok)) continue;

    // Attached dative suffix (e.g. ಪ್ರಿಯಾಗೆ, प्रियाला, பிரியாவுக்கு, ప్రియాకి, സുരേഷിന്, প্রিয়াকে)
    const stripped = stripIndicCaseSuffix(tok);
    if (stripped !== tok && stripped.length >= 2 && !INDIC_STOP_WORDS.has(stripped)) {
      return stripped;
    }

    // Spaced dative postposition right after a name (e.g. ಪ್ರಿಯಾ ಅವರಿಗೆ, प्रिया को, ప్రియా కు, রাহুল কে)
    const next = tokens[i + 1];
    if (
      next &&
      /^(ಅವರಿಗೆ|ಗೆ|को|কে|க்கு|కి|కు|గారికి|യ്ക്ക്|ന്|ला)$/.test(next) &&
      tok.length >= 2
    ) {
      return tok;
    }
  }

  // 3. Fallback: pick first clean non-stopword, non-numeric word if sentence clearly contains a send verb/amount
  for (const tok of tokens) {
    if (/^\d+(?:\.\d+)?[a-z]?$/i.test(tok)) continue;
    const stripped = stripIndicCaseSuffix(tok);
    const lowerStripped = stripped.toLowerCase();
    if (
      stripped.length >= 2 &&
      !STOP_WORDS.has(lowerStripped) &&
      !INDIC_STOP_WORDS.has(stripped) &&
      !/^(to|for|rs|k)$/i.test(stripped)
    ) {
      const latinCheck = transliterateBrahmicToLatin(stripped).toLowerCase();
      if (!STOP_WORDS.has(latinCheck)) {
        return stripped;
      }
    }
  }

  return null;
}

export function parseVoiceCommand(
  transcript: string,
  contacts: TrustedContact[]
): ParsedVoiceCommand {
  const cleaned = normalizeDigits(transcript).trim();
  const lower = cleaned.toLowerCase();

  if (!cleaned) {
    return {
      intent: 'UNCLEAR',
      amount: null,
      matchedContact: null,
      spokenRecipientHint: null,
      billCategory: null,
      confidenceNote: 'Empty command',
      needsClarification: true,
    };
  }

  // 1. Explicit Confirmation / Cancel / Repeat / Help intents across all 8 languages + spoken English
  // Note: Use (?=$|[\s.,!?]) instead of \b because \b does not match Indic Unicode word characters
  if (
    /^(yes|confirm|ok|okay|proceed|pay now|go ahead|haudu|sari|haan|theek|aam|avunu|athe|hoy|ha|ಹೌದು|ಖಚಿತ|ಸರಿ|हाँ|पुष्टि|ठीक|होय|ஆம்|உறுதி|అవును|నిర్ధారించు|അതെ|ഉറപ്പാക്കുക|হ্যাঁ|নিশ্চিত)(?=$|[\s.,!?])/.test(
      lower
    ) ||
    /(yes confirm|confirm payment|confirm transfer|confirm and pay|please confirm|i confirm|ಹೌದು ಕಳುಹಿಸಿ|हाँ भेजें|ஆம் அனுப்பு|అవును పంపు)/.test(
      lower
    )
  ) {
    return {
      intent: 'CONFIRM',
      amount: null,
      matchedContact: null,
      spokenRecipientHint: null,
      billCategory: null,
      confidenceNote: 'Explicit voice confirmation',
      needsClarification: false,
    };
  }

  if (
    /^(no|stop|cancel|abort|beda|nahi|vendam|vaddu|venda)(?=$|[\s.,!?])/.test(lower) ||
    /(cancel payment|cancel transfer|stop payment|don't send|do not send|go back|abort)/.test(
      lower
    ) ||
    /(ರದ್ದು|ಬೇಡ|ನಿಲ್ಲಿಸಿ|रद्द|नहीं|बंद|नाही|ரத்து|வேண்டாம்|రద్దు|వద్దు|റദ്ദാക്കുക|വേണ്ട|বাতিল|না(?=$|[\s.,!?]))/.test(
      lower
    )
  ) {
    return {
      intent: 'CANCEL',
      amount: null,
      matchedContact: null,
      spokenRecipientHint: null,
      billCategory: null,
      confidenceNote: 'Voice cancellation',
      needsClarification: false,
    };
  }

  if (
    /\b(repeat|again|pardon|say again|read aloud|matte)\b/.test(lower) ||
    /(ಮತ್ತೆ ಹೇಳಿ|ಪುನಃ|फिर से|दोबारा|पुन्हा|மீண்டும்|మళ్ళీ|വീണ്ടും|আবার)/.test(lower)
  ) {
    return {
      intent: 'REPEAT',
      amount: null,
      matchedContact: null,
      spokenRecipientHint: null,
      billCategory: null,
      confidenceNote: 'Repeat guidance requested',
      needsClarification: false,
    };
  }

  if (
    /\b(help|guide|how to|sahaya|madad)\b/.test(lower) ||
    /(ಸಹಾಯ|ಮಾರ್ಗದರ್ಶನ|मदद|सहायता|உதவி|సహాయం|സഹായം|সাহায্য)/.test(lower)
  ) {
    return {
      intent: 'HELP',
      amount: null,
      matchedContact: null,
      spokenRecipientHint: null,
      billCategory: null,
      confidenceNote: 'Help guidance requested',
      needsClarification: false,
    };
  }

  // 2. Balance Check across 8 languages
  if (
    /(balance|balence|how much money|check account|khata|khate|byalens|ಬ್ಯಾಲೆನ್ಸ್|ಖಾತೆ|ಹಣ ಎಷ್ಟಿದೆ|बैलेंस|खाते|कितने पैसे|शिल्लक|இருப்பு|பேலன்ஸ்|బ్యాలెన్స్|ఖాతా|ബാലൻസ്|ব্যালেন্স|অ্যাকাউন্ট)/.test(
      lower
    )
  ) {
    return {
      intent: 'CHECK_BALANCE',
      amount: null,
      matchedContact: null,
      spokenRecipientHint: null,
      billCategory: null,
      confidenceNote: 'Balance inquiry detected',
      needsClarification: false,
    };
  }

  // 3. Transaction History / Passbook across 8 languages
  if (
    /(history|transactions|transaction|passbook|past payment|recent|statement|itihasa|ಇತಿಹಾಸ|ವಹಿವಾಟು|इतिहास|लेनदेन|व्यवहार|வரலாறு|பரிவர்த்தனை|చరిత్ర|లావాదేవీ|ചരിത്രം|ഇടപാട്|ইতিহাস|লেনদেন)/.test(
      lower
    )
  ) {
    return {
      intent: 'VIEW_HISTORY',
      amount: null,
      matchedContact: null,
      spokenRecipientHint: null,
      billCategory: null,
      confidenceNote: 'Transaction history inquiry detected',
      needsClarification: false,
    };
  }

  // 4. Contacts & Settings
  if (
    /(contacts|family members|recipients|trusted list|ಸಂಪರ್ಕ|संपर्क|தொடர்பு|సంప్రదింపు|ബന്ധങ്ങൾ|পরিচিতি)/.test(
      lower
    )
  ) {
    return {
      intent: 'OPEN_CONTACTS',
      amount: null,
      matchedContact: null,
      spokenRecipientHint: null,
      billCategory: null,
      confidenceNote: 'Trusted contacts requested',
      needsClarification: false,
    };
  }

  if (
    /(settings|language|privacy|font|text size|ಸೆಟ್ಟಿಂಗ್|ಭಾಷೆ|सेटिंग|भाषा|அமைப்பு|மொழி|సెట్టింగ్|భాష|ക്രമീകരണം|সেটিংস|ভাষা)/.test(
      lower
    )
  ) {
    return {
      intent: 'OPEN_SETTINGS',
      amount: null,
      matchedContact: null,
      spokenRecipientHint: null,
      billCategory: null,
      confidenceNote: 'Settings requested',
      needsClarification: false,
    };
  }

  // 5. Extract direct UPI ID / 10-digit mobile first so phone digits aren't misread as amounts
  const directId = extractDirectIdentifier(cleaned);
  const textForAmount = directId ? directId.strippedText : cleaned;

  const billCategory = detectBillCategory(lower);
  const amount = extractAmount(textForAmount);
  const matchedByUpi = directId
    ? contacts.find((c) => c.upiId.toLowerCase() === directId.identifier) ?? null
    : null;
  const matchedContact = matchedByUpi ?? matchContact(cleaned, contacts);

  if (
    /(bill|recharge|ಬಿಲ್|बिल|रीचार्ज|பில்|బిల్లు|ബിൽ|বিল)/.test(lower) ||
    billCategory
  ) {
    return {
      intent: 'PAY_BILL',
      amount,
      matchedContact,
      spokenRecipientHint: null,
      billCategory,
      confidenceNote: 'Bill payment intent detected',
      needsClarification: false,
    };
  }

  // 6. Send Money (includes trusted contacts AND any new person / UPI ID / mobile number)
  const hasSendKeyword =
    /(send|pay|transfer|give|rupees|rupee|rs|₹|kaluhisi|kalisi|haku|kodu|bhejo|bhejiye|pathava|anuppu|pampu|ayakkuka|pathao|ಕಳುಹಿಸಿ|ಕಳುಹಿಸು|ಪಾವತಿಸಿ|ರೂಪಾಯಿ|भेजें|भेजो|रुपये|पाठवा|அனுப்பு|பணம்|ரூபாய்|పంపు|చెల్లించు|రూపాయలు|അയക്കുക|രൂപ|পাঠান|টাকা)/.test(
      lower
    );

  if (hasSendKeyword || matchedContact || directId || amount !== null) {
    let spokenHint: string | null = directId && !matchedContact ? directId.identifier : null;

    if (!matchedContact && !spokenHint) {
      spokenHint = extractSpokenRecipientHint(textForAmount);
    }

    const intent: VoiceIntent = 'SEND_MONEY';
    return {
      intent,
      amount,
      matchedContact,
      spokenRecipientHint: spokenHint,
      billCategory: null,
      confidenceNote: 'Payment transfer intent detected',
      needsClarification: false,
    };
  }

  return {
    intent: 'UNCLEAR',
    amount: null,
    matchedContact: null,
    spokenRecipientHint: null,
    billCategory: null,
    confidenceNote: 'Command did not match known UPI guidance intents',
    needsClarification: true,
  };
}
