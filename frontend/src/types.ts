export type LanguageCode = 'en' | 'kn' | 'hi' | 'ta' | 'te' | 'ml' | 'mr' | 'bn';

export type TextSizePreference = 'standard' | 'large' | 'xlarge';

export type SpeechSpeedPreference = 'slow' | 'normal';

export type AppView =
  | 'guide'
  | 'balance'
  | 'send'
  | 'bills'
  | 'history'
  | 'contacts'
  | 'settings';

export interface UserPreferences {
  language: LanguageCode;
  textSize: TextSizePreference;
  speechSpeed: SpeechSpeedPreference;
  autoSpeak: boolean;
  micConsentGranted: boolean;
}

export interface TrustedContact {
  id: string;
  name: string;
  relation: string;
  upiId: string;
  phoneLast4: string;
  aliases: string[];
  isBiller?: boolean;
  billerCategory?: 'electricity' | 'water' | 'mobile' | 'pharmacy';
}

export interface PrototypeTransaction {
  id: string;
  referenceId: string;
  type: 'sent' | 'bill' | 'added';
  recipientName: string;
  recipientUpiId: string;
  amount: number;
  note: string;
  status: 'Completed';
  createdAt: string;
}

export interface PublicUserProfile {
  id: string;
  fullName: string;
  email: string;
  phoneLast4: string;
  maskedAccount: string;
  bankName: string;
  balance: number;
  preferences: UserPreferences;
  contacts: TrustedContact[];
  transactions: PrototypeTransaction[];
  createdAt: string;
}

export type VoiceIntent =
  | 'SEND_MONEY'
  | 'CHECK_BALANCE'
  | 'VIEW_HISTORY'
  | 'PAY_BILL'
  | 'OPEN_CONTACTS'
  | 'OPEN_SETTINGS'
  | 'CONFIRM'
  | 'CANCEL'
  | 'REPEAT'
  | 'HELP'
  | 'UNCLEAR';

export interface ParsedVoiceCommand {
  intent: VoiceIntent;
  amount: number | null;
  matchedContact: TrustedContact | null;
  spokenRecipientHint: string | null;
  billCategory: 'electricity' | 'water' | 'mobile' | 'pharmacy' | null;
  confidenceNote: string;
  needsClarification: boolean;
}
