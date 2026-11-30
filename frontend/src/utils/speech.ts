import { buildDirectPayee, parseVoiceCommand } from '../engines/commandEngine.ts';
import { speakGuidance, stopSpeaking } from '../engines/speechEngine.ts';
import type { LanguageCode, TrustedContact } from '../types.ts';

export interface VoiceSettings {
  voice: boolean;
  large: boolean;
  contrast: boolean;
  language: string;
}

export interface LanguageOption {
  label: string;
  code: LanguageCode;
  locale: string;
}

export const LANGUAGE_OPTIONS: LanguageOption[] = [
  { label: 'English', code: 'en', locale: 'en-IN' },
  { label: 'ಕನ್ನಡ', code: 'kn', locale: 'kn-IN' },
  { label: 'हिंदी', code: 'hi', locale: 'hi-IN' },
  { label: 'தமிழ்', code: 'ta', locale: 'ta-IN' },
  { label: 'తెలుగు', code: 'te', locale: 'te-IN' },
  { label: 'മലയാളം', code: 'ml', locale: 'ml-IN' },
  { label: 'मराठी', code: 'mr', locale: 'mr-IN' },
  { label: 'বাংলা', code: 'bn', locale: 'bn-IN' },
];

export function resolveLanguageOption(languageLabel: string): LanguageOption {
  const normalized = String(languageLabel || '').trim().toLowerCase();
  return (
    LANGUAGE_OPTIONS.find(
      (opt) =>
        opt.label.toLowerCase() === normalized ||
        opt.code === normalized ||
        opt.locale.toLowerCase() === normalized
    ) || LANGUAGE_OPTIONS[0]
  );
}

export function getLocaleForLanguage(languageLabel: string): string {
  return resolveLanguageOption(languageLabel).locale;
}

export const money = (n: number | string | null | undefined): string =>
  '₹' + Number(n || 0).toLocaleString('en-IN');

export { stopSpeaking };

export function speakText(
  text: string,
  settings?: Partial<VoiceSettings> | null,
  force = false
): void {
  if ((!force && !settings?.voice) || !text.trim()) {
    return;
  }
  const langCode = resolveLanguageOption(settings?.language || 'English').code;
  speakGuidance(text, langCode, 'normal');
}

export function speakTextWithCallback(
  text: string,
  settings: Partial<VoiceSettings> | null | undefined,
  onDone: () => void
): () => void {
  let finished = false;
  const finish = () => {
    if (finished) return;
    finished = true;
    clearTimeout(safetyTimer);
    onDone();
  };

  if (!settings?.voice || !text.trim()) {
    onDone();
    return () => {
      finished = true;
    };
  }

  // Safety fallback in case browser speechSynthesis never fires onend
  const safetyTimer = setTimeout(finish, 7000);
  const langCode = resolveLanguageOption(settings.language || 'English').code;
  speakGuidance(text, langCode, 'normal', finish);

  return () => {
    finished = true;
    clearTimeout(safetyTimer);
  };
}

export function interpretConfirmationAlternatives(
  alternatives: string[],
  contacts: TrustedContact[] = []
): 'CONFIRM' | 'CANCEL' | null {
  for (const raw of alternatives) {
    const clean = raw.trim();
    if (!clean) continue;
    const parsed = parseVoiceCommand(clean, contacts);
    if (parsed.intent === 'CONFIRM') return 'CONFIRM';
    if (parsed.intent === 'CANCEL') return 'CANCEL';

    const lower = clean.toLowerCase();
    if (
      /\b(yes|yeah|yep|confirm|confirmed|conform|conferm|okay|ok|proceed|pay|send|done|haan|han|haa|ha|theek|thik|houdhu|houdu)\b/.test(
        lower
      ) ||
      /(ಹೌದು|ಸರಿ|ಖಚಿತ|ದೃಢೀಕರಿಸಿ|ಕನ್ಫರ್ಮ್|ಪಾವತಿ ಮಾಡಿ|ಹಾಂ|ಠೀಕ್|ಯೆಸ್|ಓಕೆ|ಓಕೇ|हाँ|जी|कन्फर्म|कंफर्म|पुष्टि|ठीक|हौदु|ஆம்|அவுனு|അതെ|হ্যাঁ)/.test(
        lower
      )
    ) {
      return 'CONFIRM';
    }
    if (
      /\b(no|nope|cancel|stop|back|nahi|nahin|dont|don't|beda|illa)\b/.test(lower) ||
      /(ಇಲ್ಲ|ಬೇಡ|ರದ್ದು|ವಾಪಸ್|ನಹೀಂ|ನಹಿ|ಕ್ಯಾನ್ಸಲ್|नहीं|मत|रद्द|बेड|இல்லை|వద్దు|വേണ്ട|না)/.test(
        lower
      )
    ) {
      return 'CANCEL';
    }
  }
  return null;
}

export interface BrowserSpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((ev: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  abort: () => void;
}

export function getSpeechRecognition(): (new () => BrowserSpeechRecognitionLike) | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    SpeechRecognition?: new () => BrowserSpeechRecognitionLike;
    webkitSpeechRecognition?: new () => BrowserSpeechRecognitionLike;
  };
  return win.SpeechRecognition || win.webkitSpeechRecognition || null;
}

export interface ParsedUiCommand {
  intent?: 'PAY' | 'CHECK_BALANCE' | 'VIEW_HISTORY';
  name?: string;
  upi?: string;
  amount?: number;
  error?: string;
}

export function pickBestVoiceTranscript(
  alternatives: string[],
  contacts: TrustedContact[] = []
): string {
  const cleanAlts = alternatives.map((a) => a.trim()).filter(Boolean);
  if (cleanAlts.length === 0) return '';
  if (cleanAlts.length === 1) return cleanAlts[0];

  let best = cleanAlts[0];
  let bestScore = -1;

  for (let idx = 0; idx < cleanAlts.length; idx += 1) {
    const alt = cleanAlts[idx];
    const parsed = parseVoiceCommand(alt, contacts);
    let score = 0;
    if (parsed.intent !== 'UNCLEAR') score += 3;
    if (parsed.amount && parsed.amount > 0) score += 2;
    if (parsed.matchedContact || parsed.spokenRecipientHint) score += 3;
    if (idx === 0) score += 1;
    if (score > bestScore) {
      bestScore = score;
      best = alt;
    }
  }
  return best;
}

export function parsePaymentCommand(
  raw: string,
  contacts: TrustedContact[] = []
): ParsedUiCommand {
  const text = String(raw || '').trim();
  if (!text) {
    return { error: 'Say or type a recipient and amount first.' };
  }

  const parsed = parseVoiceCommand(text, contacts);

  if (parsed.intent === 'CHECK_BALANCE') {
    return { intent: 'CHECK_BALANCE' };
  }
  if (parsed.intent === 'VIEW_HISTORY') {
    return { intent: 'VIEW_HISTORY' };
  }

  if (parsed.intent === 'SEND_MONEY' || parsed.intent === 'PAY_BILL') {
    const amount = parsed.amount ?? 0;
    if (!amount || amount < 1 || amount > 100000) {
      return { error: 'Please include a valid amount up to ₹1,00,000.' };
    }

    if (parsed.matchedContact) {
      return {
        intent: 'PAY',
        name: parsed.matchedContact.name,
        upi: parsed.matchedContact.upiId,
        amount,
      };
    }

    if (parsed.spokenRecipientHint) {
      const direct = buildDirectPayee(parsed.spokenRecipientHint);
      if (direct) {
        return {
          intent: 'PAY',
          name: direct.name,
          upi: direct.upiId,
          amount,
        };
      }
    }

    return { error: 'Please say or type who you want to pay (e.g., "Send 500 to Ramesh").' };
  }

  // Fallback simple pattern for short commands like "500 Ramesh"
  const amountMatch =
    text.match(/(?:₹\s*|rs\.?\s*|rupees?\s*)(\d[\d,]*(?:\.\d{1,2})?)/i) ||
    text.match(/\b(\d[\d,]*(?:\.\d{1,2})?)\b/);
  const amount = amountMatch ? Number(amountMatch[1].replace(/,/g, '')) : 0;
  const cleanedName = text
    .replace(/send|pay|transfer|money|to|rupees?|rs\.?|₹|[\d,]+(?:\.\d+)?/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (!amount || amount < 1 || amount > 100000) {
    return { error: 'Please include a valid amount up to ₹1,00,000.' };
  }
  if (cleanedName.length < 2) {
    return { error: 'Please include a recipient name (e.g., "Send 500 to Ramesh").' };
  }

  const direct = buildDirectPayee(cleanedName);
  return {
    intent: 'PAY',
    name: direct?.name || cleanedName[0].toUpperCase() + cleanedName.slice(1),
    upi: direct?.upiId || 'demo@upi',
    amount,
  };
}
