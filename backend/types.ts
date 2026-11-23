export type LanguageCode = 'en' | 'kn' | 'hi' | 'ta' | 'te' | 'ml' | 'mr' | 'bn';

export type TextSizePreference = 'standard' | 'large' | 'xlarge';

export type SpeechSpeedPreference = 'slow' | 'normal';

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
