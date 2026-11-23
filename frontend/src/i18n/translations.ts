import type { LanguageCode } from '../types.ts';

export interface LanguageOption {
  code: LanguageCode;
  nativeLabel: string;
  englishName: string;
}

export const LANGUAGE_OPTIONS: LanguageOption[] = [
  { code: 'en', nativeLabel: 'English', englishName: 'English' },
  { code: 'kn', nativeLabel: 'ಕನ್ನಡ', englishName: 'Kannada' },
  { code: 'hi', nativeLabel: 'हिन्दी', englishName: 'Hindi' },
  { code: 'ta', nativeLabel: 'தமிழ்', englishName: 'Tamil' },
  { code: 'te', nativeLabel: 'తెలుగు', englishName: 'Telugu' },
  { code: 'ml', nativeLabel: 'മലയാളം', englishName: 'Malayalam' },
  { code: 'mr', nativeLabel: 'मराठी', englishName: 'Marathi' },
  { code: 'bn', nativeLabel: 'বাংলা', englishName: 'Bengali' },
];

export interface TranslationBundle {
  brandName: string;
  languageLabel: string;
  nav: {
    guide: string;
    balance: string;
    send: string;
    bills: string;
    history: string;
    contacts: string;
    settings: string;
    signOut: string;
  };
  welcomeGreeting: (name: string) => string;
  balanceLabel: string;
  prototypeAccountNote: string;
  hearBalance: string;
  voiceConsole: {
    title: string;
    subtitle: string;
    startSpeaking: string;
    listeningNow: string;
    tapToStop: string;
    replayVoice: string;
    stopVoice: string;
    typeCommandPlaceholder: string;
    runCommand: string;
    trySayingLabel: string;
    sampleCommands: Array<{ label: string; command: string }>;
    privacyNote: string;
    micUnsupported: string;
  };
  guidance: {
    defaultWelcome: string;
    balanceAnnounce: (amount: number) => string;
    askRecipient: string;
    askAmount: (name: string) => string;
    confirmPayment: (amount: number, name: string) => string;
    paymentCompleted: (amount: number, name: string, refId: string) => string;
    unclearCommand: string;
    cancelled: string;
    highAmountWarning: (amount: number) => string;
    insufficientFunds: (balance: number) => string;
  };
  actions: {
    sendMoney: string;
    sendMoneyDesc: string;
    checkBalance: string;
    checkBalanceDesc: string;
    payBills: string;
    payBillsDesc: string;
    viewHistory: string;
    viewHistoryDesc: string;
    trustedContacts: string;
    trustedContactsDesc: string;
  };
  sendFlow: {
    step1Title: string;
    step2Title: string;
    step3Title: string;
    step4Title: string;
    selectRecipientPrompt: string;
    enterAmountPrompt: string;
    confirmPrompt: string;
    confirmButton: string;
    cancelButton: string;
    backButton: string;
    nextButton: string;
    readAloud: string;
    sendAnother: string;
    goHome: string;
    safetyPinReminder: string;
  };
}

export const TRANSLATIONS: Record<LanguageCode, TranslationBundle> = {
  en: {
    brandName: 'SwaraUPI',
    languageLabel: 'English',
    nav: {
      guide: 'Voice Guide',
      balance: 'Balance',
      send: 'Send Money',
      bills: 'Pay Bills',
      history: 'History',
      contacts: 'Contacts',
      settings: 'Settings',
      signOut: 'Sign Out',
    },
    welcomeGreeting: (name) => `Namaste, ${name}`,
    balanceLabel: 'Available Prototype Balance',
    prototypeAccountNote: 'Safe learning mode · No real bank money is moved',
    hearBalance: 'Hear Balance Aloud',
    voiceConsole: {
      title: 'Voice Guidance Assistant',
      subtitle: 'Tap the microphone and speak naturally, or choose an example below.',
      startSpeaking: 'Start Speaking',
      listeningNow: 'Listening in English...',
      tapToStop: 'Tap to Stop',
      replayVoice: 'Repeat Instruction',
      stopVoice: 'Stop Speaking',
      typeCommandPlaceholder: 'Or type a command, e.g. "Send 500 rupees to Ramesh"',
      runCommand: 'Guide Me',
      trySayingLabel: 'Try saying or tapping:',
      sampleCommands: [
        { label: 'Check my balance', command: 'Check my balance' },
        { label: 'Send ₹500 to Ramesh', command: 'Send 500 rupees to Ramesh' },
        { label: 'Pay electricity bill', command: 'Pay electricity bill' },
        { label: 'Show my history', command: 'Show transaction history' },
      ],
      privacyNote: 'Voice audio is never recorded or saved. No UPI PIN or OTP is ever asked.',
      micUnsupported:
        'Microphone recognition is unavailable in this browser. You can tap any action button or type a command below.',
    },
    guidance: {
      defaultWelcome:
        'Welcome to SwaraUPI. Tap Start Speaking and tell me what you would like to do, such as Check my balance, or Send 500 rupees to Ramesh.',
      balanceAnnounce: (amount) =>
        `Your current prototype balance is ${amount.toLocaleString('en-IN')} rupees.`,
      askRecipient:
        'Who would you like to send money to? Please choose a trusted contact or say their name aloud.',
      askAmount: (name) =>
        `You selected ${name}. How many rupees would you like to send?`,
      confirmPayment: (amount, name) =>
        `Please check carefully. You are about to send ${amount.toLocaleString('en-IN')} rupees to ${name}. Say Yes Confirm, or tap Confirm Payment.`,
      paymentCompleted: (amount, name, refId) =>
        `Payment complete. ${amount.toLocaleString('en-IN')} rupees sent to ${name} in safe prototype mode. Reference number is ${refId}.`,
      unclearCommand:
        'I did not catch that clearly. Could you please repeat? For example, say Send 500 rupees to Ramesh, or Check my balance.',
      cancelled: 'No problem. The payment has been safely cancelled. Nothing was sent.',
      highAmountWarning: (amount) =>
        `Safety notice: ${amount.toLocaleString('en-IN')} rupees is a large amount. Please confirm you know and trust this recipient.`,
      insufficientFunds: (balance) =>
        `Your prototype balance of ${balance.toLocaleString('en-IN')} rupees is lower than this amount. Please enter a smaller amount or add demo funds.`,
    },
    actions: {
      sendMoney: 'Send Money',
      sendMoneyDesc: 'Step-by-step guided transfer to family & trusted contacts',
      checkBalance: 'Check Balance',
      checkBalanceDesc: 'View and hear your current prototype account balance',
      payBills: 'Pay Bills',
      payBillsDesc: 'Electricity, water, mobile recharge, and pharmacy',
      viewHistory: 'Transaction History',
      viewHistoryDesc: 'Review past payments and listen to any receipt aloud',
      trustedContacts: 'Trusted Contacts',
      trustedContactsDesc: 'Manage saved family members and doctors safely',
    },
    sendFlow: {
      step1Title: '1. Choose Recipient',
      step2Title: '2. Enter Amount',
      step3Title: '3. Safety Confirmation',
      step4Title: '4. Receipt',
      selectRecipientPrompt: 'Tap a trusted contact below or speak their name.',
      enterAmountPrompt: 'Tap a quick amount or enter rupees clearly.',
      confirmPrompt: 'Listen and verify the recipient name and amount before confirming.',
      confirmButton: 'Confirm Prototype Payment',
      cancelButton: 'Cancel Safely',
      backButton: 'Go Back',
      nextButton: 'Continue',
      readAloud: 'Read Details Aloud',
      sendAnother: 'Make Another Transfer',
      goHome: 'Back to Voice Guide',
      safetyPinReminder:
        'Safety Reminder: In real UPI apps, never share or speak your UPI PIN or OTP aloud. Enter your PIN privately only on the official bank PIN screen.',
    },
  },
  kn: {
    brandName: 'SwaraUPI',
    languageLabel: 'ಕನ್ನಡ',
    nav: {
      guide: 'ಧ್ವನಿ ಮಾರ್ಗದರ್ಶಿ',
      balance: 'ಬ್ಯಾಲೆನ್ಸ್',
      send: 'ಹಣ ಕಳುಹಿಸಿ',
      bills: 'ಬಿಲ್ ಪಾವತಿ',
      history: 'ಇತಿಹಾಸ',
      contacts: 'ಸಂಪರ್ಕಗಳು',
      settings: 'ಸೆಟ್ಟಿಂಗ್‌ಗಳು',
      signOut: 'ಲಾಗ್ ಔಟ್',
    },
    welcomeGreeting: (name) => `ನಮಸ್ಕಾರ, ${name}`,
    balanceLabel: 'ಲಭ್ಯವಿರುವ ಡೆಮೊ ಬ್ಯಾಲೆನ್ಸ್',
    prototypeAccountNote: 'ಸುರಕ್ಷಿತ ಕಲಿಕಾ ವಿಧಾನ · ನಿಜವಾದ ಬ್ಯಾಂಕ್ ಹಣ ಕಡಿತವಾಗುವುದಿಲ್ಲ',
    hearBalance: 'ಬ್ಯಾಲೆನ್ಸ್ ಕೇಳಿ',
    voiceConsole: {
      title: 'ಧ್ವನಿ ಮಾರ್ಗದರ್ಶಿ ಸಹಾಯಕ',
      subtitle: 'ಮೈಕ್ರೊಫೋನ್ ಒತ್ತಿ ಸ್ಪಷ್ಟವಾಗಿ ಮಾತನಾಡಿ, ಅಥವಾ ಕೆಳಗಿನ ಉದಾಹರಣೆಯನ್ನು ಆಯ್ಕೆಮಾಡಿ.',
      startSpeaking: 'ಮಾತನಾಡಲು ಒತ್ತಿ',
      listeningNow: 'ಕನ್ನಡದಲ್ಲಿ ಆಲಿಸಲಾಗುತ್ತಿದೆ...',
      tapToStop: 'ನಿಲ್ಲಿಸಲು ಒತ್ತಿ',
      replayVoice: 'ಮತ್ತೆ ಕೇಳಿ',
      stopVoice: 'ಮಾತು ನಿಲ್ಲಿಸಿ',
      typeCommandPlaceholder: 'ಅಥವಾ ಟೈಪ್ ಮಾಡಿ: "ರಮೇಶ್‌ಗೆ 500 ರೂಪಾಯಿ ಕಳುಹಿಸಿ"',
      runCommand: 'ಮಾರ್ಗದರ್ಶನ ನೀಡಿ',
      trySayingLabel: 'ಹೀಗೆ ಹೇಳಿ ಅಥವಾ ಒತ್ತಿ ನೋಡಿ:',
      sampleCommands: [
        { label: 'ಬ್ಯಾಲೆನ್ಸ್ ಪರಿಶೀಲಿಸಿ', command: 'ಬ್ಯಾಲೆನ್ಸ್ ಪರಿಶೀಲಿಸಿ' },
        { label: 'ರಮೇಶ್‌ಗೆ ₹500 ಕಳುಹಿಸಿ', command: 'ರಮೇಶ್‌ಗೆ 500 ರೂಪಾಯಿ ಕಳುಹಿಸಿ' },
        { label: 'ವಿದ್ಯುತ್ ಬಿಲ್ ಪಾವತಿಸಿ', command: 'ವಿದ್ಯುತ್ ಬಿಲ್ ಪಾವತಿಸಿ' },
        { label: 'ವಹಿವಾಟು ಇತಿಹಾಸ ತೋರಿಸಿ', command: 'ವಹಿವಾಟು ಇತಿಹಾಸ ತೋರಿಸಿ' },
      ],
      privacyNote: 'ನಿಮ್ಮ ಧ್ವನಿ ಸಂಭಾಷಣೆಗಳನ್ನು ಉಳಿಸಲಾಗುವುದಿಲ್ಲ. UPI PIN ಅಥವಾ OTP ಕೇಳಲಾಗುವುದಿಲ್ಲ.',
      micUnsupported: 'ಈ ಬ್ರೌಸರ್‌ನಲ್ಲಿ ಮೈಕ್ರೊಫೋನ್ ಬೆಂಬಲವಿಲ್ಲ. ದಯವಿಟ್ಟು ಬಟನ್ ಒತ್ತಿ ಅಥವಾ ಟೈಪ್ ಮಾಡಿ.',
    },
    guidance: {
      defaultWelcome:
        'SwaraUPI ಗೆ ಸ್ವಾಗತ. ಮಾತನಾಡಲು ಒತ್ತಿ ಮತ್ತು ಬ್ಯಾಲೆನ್ಸ್ ಪರಿಶೀಲಿಸಿ ಅಥವಾ ರಮೇಶ್‌ಗೆ 500 ರೂಪಾಯಿ ಕಳುಹಿಸಿ ಎಂದು ಹೇಳಿ.',
      balanceAnnounce: (amount) =>
        `ನಿಮ್ಮ ಪ್ರಸ್ತುತ ಡೆಮೊ ಬ್ಯಾಲೆನ್ಸ್ ${amount.toLocaleString('en-IN')} ರೂಪಾಯಿಗಳು.`,
      askRecipient:
        'ನೀವು ಯಾರಿಗೆ ಹಣ ಕಳುಹಿಸಲು ಬಯಸುತ್ತೀರಿ? ದಯವಿಟ್ಟು ನಂಬಿಕಸ್ಥ ಸಂಪರ್ಕವನ್ನು ಆಯ್ಕೆಮಾಡಿ.',
      askAmount: (name) =>
        `ನೀವು ${name} ಅವರನ್ನು ಆಯ್ಕೆ ಮಾಡಿದ್ದೀರಿ. ಎಷ್ಟು ರೂಪಾಯಿಗಳನ್ನು ಕಳುಹಿಸಬೇಕು?`,
      confirmPayment: (amount, name) =>
        `ದಯವಿಟ್ಟು ಗಮನಿಸಿ. ನೀವು ${name} ಅವರಿಗೆ ${amount.toLocaleString('en-IN')} ರೂಪಾಯಿ ಕಳುಹಿಸುತ್ತಿದ್ದೀರಿ. ಖಚಿತಪಡಿಸಲು Confirm ಒತ್ತಿ.`,
      paymentCompleted: (amount, name, refId) =>
        `ಪಾವತಿ ಯಶಸ್ವಿಯಾಗಿದೆ. ${name} ಅವರಿಗೆ ${amount.toLocaleString('en-IN')} ರೂಪಾಯಿ ಕಳುಹಿಸಲಾಗಿದೆ. ರೆಫರೆನ್ಸ್ ಸಂಖ್ಯೆ ${refId}.`,
      unclearCommand:
        'ಕ್ಷಮಿಸಿ, ನನಗೆ ಸ್ಪಷ್ಟವಾಗಿ ಕೇಳಿಸಲಿಲ್ಲ. ದಯವಿಟ್ಟು ಮತ್ತೊಮ್ಮೆ ಹೇಳಿ. ಉದಾಹರಣೆಗೆ: ರಮೇಶ್‌ಗೆ 500 ರೂಪಾಯಿ ಕಳುಹಿಸಿ.',
      cancelled: 'ಸರಿ, ಪಾವತಿಯನ್ನು ಸುರಕ್ಷಿತವಾಗಿ ರದ್ದುಗೊಳಿಸಲಾಗಿದೆ. ಯಾವುದೇ ಹಣ ಕಳುಹಿಸಲಾಗಿಲ್ಲ.',
      highAmountWarning: (amount) =>
        `ಸುರಕ್ಷತಾ ಎಚ್ಚರಿಕೆ: ${amount.toLocaleString('en-IN')} ರೂಪಾಯಿ ದೊಡ್ಡ ಮೊತ್ತವಾಗಿದೆ. ಸ್ವೀಕರಿಸುವವರನ್ನು ಖಚಿತಪಡಿಸಿಕೊಳ್ಳಿ.`,
      insufficientFunds: (balance) =>
        `ನಿಮ್ಮ ಬ್ಯಾಲೆನ್ಸ್ ${balance.toLocaleString('en-IN')} ರೂಪಾಯಿಗಳು ಈ ಮೊತ್ತಕ್ಕಿಂತ ಕಡಿಮೆಯಿದೆ.`,
    },
    actions: {
      sendMoney: 'ಹಣ ಕಳುಹಿಸಿ',
      sendMoneyDesc: 'ಕುಟುಂಬದವರಿಗೆ ಹಂತ-ಹಂತವಾಗಿ ಸುರಕ್ಷಿತ ಹಣ ವರ್ಗಾವಣೆ',
      checkBalance: 'ಬ್ಯಾಲೆನ್ಸ್ ಪರಿಶೀಲಿಸಿ',
      checkBalanceDesc: 'ನಿಮ್ಮ ಖಾತೆಯ ಬ್ಯಾಲೆನ್ಸ್ ನೋಡಿ ಮತ್ತು ಕೇಳಿ',
      payBills: 'ಬಿಲ್ ಪಾವತಿ',
      payBillsDesc: 'ವಿದ್ಯುತ್, ನೀರು, ಮೊಬೈಲ್ ಮತ್ತು ಔಷಧಿ ಬಿಲ್‌ಗಳು',
      viewHistory: 'ವಹಿವಾಟು ಇತಿಹಾಸ',
      viewHistoryDesc: 'ಹಿಂದಿನ ಪಾವತಿಗಳನ್ನು ನೋಡಿ ಮತ್ತು ಧ್ವನಿಯಲ್ಲಿ ಕೇಳಿ',
      trustedContacts: 'ನಂಬಿಕಸ್ಥ ಸಂಪರ್ಕಗಳು',
      trustedContactsDesc: 'ಕುಟುಂಬದವರ ಮತ್ತು ವೈದ್ಯರ UPI ವಿವರಗಳನ್ನು ನಿರ್ವಹಿಸಿ',
    },
    sendFlow: {
      step1Title: '1. ಸ್ವೀಕರಿಸುವವರನ್ನು ಆಯ್ಕೆಮಾಡಿ',
      step2Title: '2. ಮೊತ್ತವನ್ನು ನಮೂದಿಸಿ',
      step3Title: '3. ಸುರಕ್ಷತಾ ದೃಢೀಕರಣ',
      step4Title: '4. ರಸೀದಿ',
      selectRecipientPrompt: 'ಕೆಳಗಿನ ನಂಬಿಕಸ್ಥ ಸಂಪರ್ಕವನ್ನು ಒತ್ತಿ ಅಥವಾ ಹೆಸರು ಹೇಳಿ.',
      enterAmountPrompt: 'ತ್ವರಿತ ಮೊತ್ತವನ್ನು ಒತ್ತಿ ಅಥವಾ ರೂಪಾಯಿಗಳನ್ನು ನಮೂದಿಸಿ.',
      confirmPrompt: 'ದೃಢೀಕರಿಸುವ ಮೊದಲು ಹೆಸರು ಮತ್ತು ಮೊತ್ತವನ್ನು ಎಚ್ಚರಿಕೆಯಿಂದ ಪರಿಶೀಲಿಸಿ.',
      confirmButton: 'ಪಾವತಿ ದೃಢೀಕರಿಸಿ',
      cancelButton: 'ಸುರಕ್ಷಿತವಾಗಿ ರದ್ದುಮಾಡಿ',
      backButton: 'ಹಿಂದಕ್ಕೆ',
      nextButton: 'ಮುಂದುವರಿಸಿ',
      readAloud: 'ವಿವರಗಳನ್ನು ಓದಿ',
      sendAnother: 'ಮತ್ತೊಂದು ಪಾವತಿ ಮಾಡಿ',
      goHome: 'ಮನೆಗೆ ಹಿಂತಿರುಗಿ',
      safetyPinReminder:
        'ಸುರಕ್ಷತಾ ಸಲಹೆ: ನಿಜವಾದ UPI ಆ್ಯಪ್‌ನಲ್ಲಿ ನಿಮ್ಮ UPI PIN ಅಥವಾ OTP ಅನ್ನು ಎಂದಿಗೂ ಯಾರಿಗೂ ಹೇಳಬೇಡಿ.',
    },
  },
  hi: {
    brandName: 'SwaraUPI',
    languageLabel: 'हिन्दी',
    nav: {
      guide: 'आवाज़ गाइड',
      balance: 'बैलेंस',
      send: 'पैसे भेजें',
      bills: 'बिल भुगतान',
      history: 'इतिहास',
      contacts: 'संपर्क',
      settings: 'सेटिंग्स',
      signOut: 'साइन आउट',
    },
    welcomeGreeting: (name) => `नमस्ते, ${name}`,
    balanceLabel: 'उपलब्ध डेमो बैलेंस',
    prototypeAccountNote: 'सुरक्षित अभ्यास मोड · असली बैंक पैसे नहीं कटेंगे',
    hearBalance: 'बैलेंस सुनें',
    voiceConsole: {
      title: 'आवाज़ मार्गदर्शन सहायक',
      subtitle: 'माइक दबाकर साफ़ बोलें, या नीचे दिए गए उदाहरण चुनें।',
      startSpeaking: 'बोलना शुरू करें',
      listeningNow: 'हिन्दी में सुन रहे हैं...',
      tapToStop: 'रोकने के लिए दबाएं',
      replayVoice: 'निर्देश फिर सुनें',
      stopVoice: 'बोलना बंद करें',
      typeCommandPlaceholder: 'या लिखें: "रमेश को 500 रुपये भेजें"',
      runCommand: 'मार्गदर्शन करें',
      trySayingLabel: 'बोलकर या दबाकर देखें:',
      sampleCommands: [
        { label: 'मेरा बैलेंस जांचें', command: 'मेरा बैलेंस जांचें' },
        { label: 'रमेश को ₹500 भेजें', command: 'रमेश को 500 रुपये भेजें' },
        { label: 'बिजली बिल भरें', command: 'बिजली बिल भरें' },
        { label: 'लेनदेन इतिहास दिखाएं', command: 'लेनदेन इतिहास दिखाएं' },
      ],
      privacyNote: 'आपकी आवाज़ की बातचीत कभी सेव नहीं होती। UPI PIN या OTP कभी नहीं पूछा जाता।',
      micUnsupported: 'इस ब्राउज़र में माइक उपलब्ध नहीं है। कृपया बटन दबाएं या नीचे लिखें।',
    },
    guidance: {
      defaultWelcome:
        'SwaraUPI में आपका स्वागत है। बोलना शुरू करें दबाएं और कहें: मेरा बैलेंस जांचें, या रमेश को 500 रुपये भेजें।',
      balanceAnnounce: (amount) =>
        `आपका वर्तमान डेमो बैलेंस ${amount.toLocaleString('en-IN')} रुपये है।`,
      askRecipient:
        'आप किसे पैसे भेजना चाहते हैं? कृपया विश्वसनीय संपर्क चुनें या नाम बोलें।',
      askAmount: (name) =>
        `आपने ${name} को चुना है। आप कितने रुपये भेजना चाहते हैं?`,
      confirmPayment: (amount, name) =>
        `कृपया ध्यान से जांचें। आप ${name} को ${amount.toLocaleString('en-IN')} रुपये भेजने वाले हैं। पुष्टि करने के लिए Confirm दबाएं।`,
      paymentCompleted: (amount, name, refId) =>
        `भुगतान सफल रहा। ${name} को ${amount.toLocaleString('en-IN')} रुपये भेजे गए। संदर्भ संख्या ${refId} है।`,
      unclearCommand:
        'माफ़ करें, मुझे साफ़ सुनाई नहीं दिया। कृपया फिर से बोलें। उदाहरण: रमेश को 500 रुपये भेजें।',
      cancelled: 'ठीक है, भुगतान सुरक्षित रूप से रद्द कर दिया गया है। कोई पैसा नहीं भेजा गया।',
      highAmountWarning: (amount) =>
        `सुरक्षा सूचना: ${amount.toLocaleString('en-IN')} रुपये एक बड़ी राशि है। कृपया प्राप्तकर्ता की जांच करें।`,
      insufficientFunds: (balance) =>
        `आपका बैलेंस ${balance.toLocaleString('en-IN')} रुपये इस राशि से कम है।`,
    },
    actions: {
      sendMoney: 'पैसे भेजें',
      sendMoneyDesc: 'परिवार और विश्वसनीय लोगों को आसान चरण-दर-चरण भुगतान',
      checkBalance: 'बैलेंस जांचें',
      checkBalanceDesc: 'अपना वर्तमान डेमो खाता बैलेंस देखें और सुनें',
      payBills: 'बिल भुगतान',
      payBillsDesc: 'बिजली, पानी, मोबाइल रिचार्ज और दवाई बिल',
      viewHistory: 'लेनदेन इतिहास',
      viewHistoryDesc: 'पिछले भुगतान देखें और रसीद आवाज़ में सुनें',
      trustedContacts: 'विश्वसनीय संपर्क',
      trustedContactsDesc: 'परिवार और डॉक्टर के UPI संपर्क सुरक्षित रखें',
    },
    sendFlow: {
      step1Title: '1. प्राप्तकर्ता चुनें',
      step2Title: '2. राशि दर्ज करें',
      step3Title: '3. सुरक्षा पुष्टि',
      step4Title: '4. रसीद',
      selectRecipientPrompt: 'नीचे दिए संपर्क को चुनें या उनका नाम बोलें।',
      enterAmountPrompt: 'राशि चुनें या रुपये टाइप करें।',
      confirmPrompt: 'पुष्टि से पहले प्राप्तकर्ता का नाम और राशि ध्यान से जांचें।',
      confirmButton: 'भुगतान की पुष्टि करें',
      cancelButton: 'सुरक्षित रद्द करें',
      backButton: 'पीछे जाएं',
      nextButton: 'आगे बढ़ें',
      readAloud: 'विवरण सुनें',
      sendAnother: 'एक और भुगतान करें',
      goHome: 'मुख्य गाइड पर जाएं',
      safetyPinReminder:
        'सुरक्षा सलाह: असली UPI ऐप में अपना UPI PIN या OTP कभी किसी को न बताएं।',
    },
  },
  ta: {
    brandName: 'SwaraUPI',
    languageLabel: 'தமிழ்',
    nav: {
      guide: 'குரல் வழிகாட்டி',
      balance: 'இருப்பு',
      send: 'பணம் அனுப்பு',
      bills: 'பில் செலுத்து',
      history: 'வரலாறு',
      contacts: 'தொடர்புகள்',
      settings: 'அமைப்புகள்',
      signOut: 'வெளியேறு',
    },
    welcomeGreeting: (name) => `வணக்கம், ${name}`,
    balanceLabel: 'கிடைக்கும் டெமோ இருப்பு',
    prototypeAccountNote: 'பாதுகாப்பான பயிற்சி முறை · உண்மையான பணம் மாற்றப்படாது',
    hearBalance: 'இருப்பைக் கேளுங்கள்',
    voiceConsole: {
      title: 'குரல் வழிகாட்டி உதவியாளர்',
      subtitle: 'மைக்கை அழுத்தித் தெளிவாகப் பேசுங்கள் அல்லது கீழே உள்ள உதாரணத்தைத் தட்டவும்.',
      startSpeaking: 'பேசத் தொடங்குங்கள்',
      listeningNow: 'தமிழில் கேட்கிறது...',
      tapToStop: 'நிறுத்தத் தட்டவும்',
      replayVoice: 'மீண்டும் கேளுங்கள்',
      stopVoice: 'பேச்சை நிறுத்து',
      typeCommandPlaceholder: 'அல்லது தட்டச்சு செய்க: "ரமேஷுக்கு 500 ரூபாய் அனுப்பு"',
      runCommand: 'வழிகாட்டு',
      trySayingLabel: 'சொல்லி அல்லது தட்டிப் பாருங்கள்:',
      sampleCommands: [
        { label: 'என் இருப்பைச் சரிபார்', command: 'என் இருப்பைச் சரிபார்' },
        { label: 'ரமேஷுக்கு ₹500 அனுப்பு', command: 'ரமேஷுக்கு 500 ரூபாய் அனுப்பு' },
        { label: 'மின்சார பில் செலுத்து', command: 'மின்சார பில் செலுத்து' },
        { label: 'பரிவர்த்தனை வரலாறு', command: 'பரிவர்த்தனை வரலாறு காட்டு' },
      ],
      privacyNote: 'உங்கள் குரல் உரையாடல்கள் சேமிக்கப்படாது. UPI PIN அல்லது OTP கேட்கப்படாது.',
      micUnsupported: 'இந்த உலாவியில் மைக் வசதி இல்லை. பொத்தானை அழுத்தவும் அல்லது தட்டச்சு செய்யவும்.',
    },
    guidance: {
      defaultWelcome:
        'SwaraUPI-க்கு வரவேற்கிறோம். பேசத் தொடங்குங்கள் என்பதைத் தட்டி, என் இருப்பைச் சரிபார் அல்லது ரமேஷுக்கு 500 ரூபாய் அனுப்பு என்று சொல்லுங்கள்.',
      balanceAnnounce: (amount) =>
        `உங்கள் தற்போதைய டெமோ இருப்பு ${amount.toLocaleString('en-IN')} ரூபாய்.`,
      askRecipient:
        'யாருக்குப் பணம் அனுப்ப விரும்புகிறீர்கள்? நம்பகமான தொடர்பைத் தேர்ந்தெடுக்கவும்.',
      askAmount: (name) =>
        `நீங்கள் ${name} அவர்களைத் தேர்ந்தெடுத்துள்ளீர்கள். எத்தனை ரூபாய் அனுப்ப வேண்டும்?`,
      confirmPayment: (amount, name) =>
        `கவனமாகச் சரிபார்க்கவும். ${name} அவர்களுக்கு ${amount.toLocaleString('en-IN')} ரூபாய் அனுப்ப உள்ளீர்கள். உறுதிப்படுத்த Confirm அழுத்தவும்.`,
      paymentCompleted: (amount, name, refId) =>
        `பணம் அனுப்பப்பட்டது. ${name} அவர்களுக்கு ${amount.toLocaleString('en-IN')} ரூபாய் அனுப்பப்பட்டது. குறிப்பு எண் ${refId}.`,
      unclearCommand:
        'மன்னிக்கவும், தெளிவாகக் கேட்கவில்லை. தயவுசெய்து மீண்டும் சொல்லவும்.',
      cancelled: 'பணம் அனுப்புதல் பாதுகாப்பாக ரத்து செய்யப்பட்டது.',
      highAmountWarning: (amount) =>
        `பாதுகாப்பு எச்சரிக்கை: ${amount.toLocaleString('en-IN')} ரூபாய் பெரிய தொகை. பெறுநரை உறுதிப்படுத்தவும்.`,
      insufficientFunds: (balance) =>
        `உங்கள் இருப்பு ${balance.toLocaleString('en-IN')} ரூபாய் இந்தத் தொகையை விடக் குறைவாக உள்ளது.`,
    },
    actions: {
      sendMoney: 'பணம் அனுப்பு',
      sendMoneyDesc: 'குடும்பத்தினர் மற்றும் நம்பகமானவர்களுக்கு எளிய வழிகாட்டல்',
      checkBalance: 'இருப்பைச் சரிபார்',
      checkBalanceDesc: 'உங்கள் கணக்கு இருப்பைப் பார்த்துக் கேளுங்கள்',
      payBills: 'பில் செலுத்து',
      payBillsDesc: 'மின்சாரம், தண்ணீர், மொபைல் மற்றும் மருந்தகம்',
      viewHistory: 'பரிவர்த்தனை வரலாறு',
      viewHistoryDesc: 'கடந்த கட்டணங்களைப் பார்த்துக் குரலில் கேளுங்கள்',
      trustedContacts: 'நம்பகமான தொடர்புகள்',
      trustedContactsDesc: 'குடும்ப உறுப்பினர்கள் மற்றும் மருத்துவர்களை நிர்வகிக்கவும்',
    },
    sendFlow: {
      step1Title: '1. பெறுநரைத் தேர்வு செய்க',
      step2Title: '2. தொகையை உள்ளிடவும்',
      step3Title: '3. பாதுகாப்பு உறுதிப்படுத்தல்',
      step4Title: '4. ரசீது',
      selectRecipientPrompt: 'கீழே உள்ள தொடர்பைத் தட்டவும் அல்லது பெயரைச் சொல்லவும்.',
      enterAmountPrompt: 'விரைவுத் தொகையைத் தட்டவும் அல்லது ரூபாயை உள்ளிடவும்.',
      confirmPrompt: 'உறுதிப்படுத்துவதற்கு முன் பெயரையும் தொகையையும் சரிபார்க்கவும்.',
      confirmButton: 'பணம் அனுப்புவதை உறுதி செய்',
      cancelButton: 'பாதுகாப்பாக ரத்து செய்',
      backButton: 'பின் செல்',
      nextButton: 'தொடர்',
      readAloud: 'விவரங்களைப் படி',
      sendAnother: 'மற்றொரு பணம் அனுப்பு',
      goHome: 'முகப்புக்குத் திரும்பு',
      safetyPinReminder:
        'பாதுகாப்பு அறிவுரை: உண்மையான UPI செயலிகளில் உங்கள் UPI PIN அல்லது OTP-ஐ யாரிடமும் பகிர வேண்டாம்.',
    },
  },
  te: {
    brandName: 'SwaraUPI',
    languageLabel: 'తెలుగు',
    nav: {
      guide: 'వాయిస్ గైడ్',
      balance: 'బ్యాలెన్స్',
      send: 'డబ్బు పంపండి',
      bills: 'బిల్లు చెల్లింపు',
      history: 'చరిత్ర',
      contacts: 'పరిచయాలు',
      settings: 'సెట్టింగ్‌లు',
      signOut: 'సైన్ అవుట్',
    },
    welcomeGreeting: (name) => `నమస్కారం, ${name}`,
    balanceLabel: 'అందుబాటులో ఉన్న డెమో బ్యాలెన్స్',
    prototypeAccountNote: 'సురక్షిత అభ్యాస మోడ్ · అసలు బ్యాంకు డబ్బు కట్ అవ్వదు',
    hearBalance: 'బ్యాలెన్స్ వినండి',
    voiceConsole: {
      title: 'వాయిస్ గైడెన్స్ సహాయకుడు',
      subtitle: 'మైక్ నొక్కి స్పష్టంగా మాట్లాడండి లేదా క్రింది ఉదాహరణను నొక్కండి.',
      startSpeaking: 'మాట్లాడటం ప్రారంభించండి',
      listeningNow: 'తెలుగులో వింటోంది...',
      tapToStop: 'ఆపడానికి నొక్కండి',
      replayVoice: 'మళ్ళీ వినండి',
      stopVoice: 'మాట ఆపండి',
      typeCommandPlaceholder: 'లేదా టైప్ చేయండి: "రమేష్‌కు 500 రూపాయలు పంపండి"',
      runCommand: 'గైడ్ చేయండి',
      trySayingLabel: 'ఇలా చెప్పి లేదా నొక్కి చూడండి:',
      sampleCommands: [
        { label: 'నా బ్యాలెన్స్ చూడండి', command: 'నా బ్యాలెన్స్ చూడండి' },
        { label: 'రమేష్‌కు ₹500 పంపండి', command: 'రమేష్‌కు 500 రూపాయలు పంపండి' },
        { label: 'విద్యుత్ బిల్లు కట్టండి', command: 'విద్యుత్ బిల్లు కట్టండి' },
        { label: 'లావాదేవీల చరిత్ర', command: 'లావాదేవీల చరిత్ర చూపించు' },
      ],
      privacyNote: 'మీ వాయిస్ సంభాషణలు ఎప్పుడూ సేవ్ చేయబడవు. UPI PIN లేదా OTP అడగబడదు.',
      micUnsupported: 'ఈ బ్రౌజర్‌లో మైక్ సదుపాయం లేదు. దయచేసి బటన్ నొక్కండి లేదా టైప్ చేయండి.',
    },
    guidance: {
      defaultWelcome:
        'SwaraUPI కి స్వాగతం. మాట్లాడటం ప్రారంభించండి నొక్కి, నా బ్యాలెన్స్ చూడండి లేదా రమేష్‌కు 500 రూపాయలు పంపండి అని చెప్పండి.',
      balanceAnnounce: (amount) =>
        `మీ ప్రస్తుత డెమో బ్యాలెన్స్ ${amount.toLocaleString('en-IN')} రూపాయలు.`,
      askRecipient: 'మీరు ఎవరికి డబ్బు పంపాలనుకుంటున్నారు? నమ్మకమైన పరిచయాన్ని ఎంచుకోండి.',
      askAmount: (name) => `మీరు ${name} గారిని ఎంచుకున్నారు. ఎన్ని రూపాయలు పంపాలి?`,
      confirmPayment: (amount, name) =>
        `దయచేసి సరిచూసుకోండి. ${name} గారికి ${amount.toLocaleString('en-IN')} రూపాయలు పంపుతున్నారు. నిర్ధారించడానికి Confirm నొక్కండి.`,
      paymentCompleted: (amount, name, refId) =>
        `చెల్లింపు పూర్తయింది. ${name} గారికి ${amount.toLocaleString('en-IN')} రూపాయలు పంపబడింది. రిఫరెన్స్ నంబర్ ${refId}.`,
      unclearCommand: 'క్షమించండి, నాకు స్పష్టంగా వినిపించలేదు. దయచేసి మళ్ళీ చెప్పండి.',
      cancelled: 'చెల్లింపు సురక్షితంగా రద్దు చేయబడింది.',
      highAmountWarning: (amount) =>
        `భద్రతా సూచన: ${amount.toLocaleString('en-IN')} రూపాయలు పెద్ద మొత్తం. దయచేసి గ్రహీతను నిర్ధారించుకోండి.`,
      insufficientFunds: (balance) =>
        `మీ బ్యాలెన్స్ ${balance.toLocaleString('en-IN')} రూపాయలు ఈ మొత్తం కంటే తక్కువగా ఉంది.`,
    },
    actions: {
      sendMoney: 'డబ్బు పంపండి',
      sendMoneyDesc: 'కుటుంబ సభ్యులకు దశలవారీగా సురక్షిత నగదు బదిలీ',
      checkBalance: 'బ్యాలెన్స్ చూడండి',
      checkBalanceDesc: 'మీ ఖాతా బ్యాలెన్స్ చూడండి మరియు వినండి',
      payBills: 'బిల్లు చెల్లింపు',
      payBillsDesc: 'విద్యుత్, నీరు, మొబైల్ రీఛార్జ్ మరియు మందులు',
      viewHistory: 'లావాదేవీల చరిత్ర',
      viewHistoryDesc: 'గత చెల్లింపులు చూడండి మరియు వాయిస్‌లో వినండి',
      trustedContacts: 'నమ్మకమైన పరిచయాలు',
      trustedContactsDesc: 'కుటుంబ సభ్యులు మరియు డాక్టర్ల వివరాలను భద్రపరచండి',
    },
    sendFlow: {
      step1Title: '1. గ్రహీతను ఎంచుకోండి',
      step2Title: '2. మొత్తాన్ని నమోదు చేయండి',
      step3Title: '3. భద్రతా నిర్ధారణ',
      step4Title: '4. రసీదు',
      selectRecipientPrompt: 'క్రింది పరిచయాన్ని నొక్కండి లేదా పేరు చెప్పండి.',
      enterAmountPrompt: 'మొత్తాన్ని నొక్కండి లేదా రూపాయలు టైప్ చేయండి.',
      confirmPrompt: 'నిర్ధారించే ముందు పేరు మరియు మొత్తాన్ని జాగ్రత్తగా తనిఖీ చేయండి.',
      confirmButton: 'చెల్లింపును నిర్ధారించండి',
      cancelButton: 'సురక్షితంగా రద్దు చేయండి',
      backButton: 'వెనక్కి',
      nextButton: 'కొనసాగండి',
      readAloud: 'వివరాలు వినండి',
      sendAnother: 'మరొక చెల్లింపు చేయండి',
      goHome: 'వాయిస్ గైడ్‌కు వెళ్ళండి',
      safetyPinReminder:
        'భద్రతా సలహా: అసలు UPI యాప్‌లో మీ UPI PIN లేదా OTP ని ఎవరికీ చెప్పకండి.',
    },
  },
  ml: {
    brandName: 'SwaraUPI',
    languageLabel: 'മലയാളം',
    nav: {
      guide: 'വോയ്സ് ഗൈഡ്',
      balance: 'ബാലൻസ്',
      send: 'പണം അയക്കുക',
      bills: 'ബിൽ പേയ്മെന്റ്',
      history: 'ചരിത്രം',
      contacts: 'കോൺടാക്റ്റുകൾ',
      settings: 'ക്രമീകരണങ്ങൾ',
      signOut: 'സൈൻ ഔട്ട്',
    },
    welcomeGreeting: (name) => `നമസ്കാരം, ${name}`,
    balanceLabel: 'ലഭ്യമായ ഡെമോ ബാലൻസ്',
    prototypeAccountNote: 'സുരക്ഷിത പഠന മോഡ് · യഥാർത്ഥ ബാങ്ക് പണം നഷ്ടപ്പെടില്ല',
    hearBalance: 'ബാലൻസ് കേൾക്കുക',
    voiceConsole: {
      title: 'വോയ്സ് ഗൈഡൻസ് സഹായി',
      subtitle: 'മൈക്ക് അമർത്തി വ്യക്തമായി സംസാരിക്കുക, അല്ലെങ്കിൽ താഴെയുള്ള ഉദാഹരണം തിരഞ്ഞെടുക്കുക.',
      startSpeaking: 'സംസാരിച്ചു തുടങ്ങുക',
      listeningNow: 'മലയാളത്തിൽ കേൾക്കുന്നു...',
      tapToStop: 'നിർത്താൻ അമർത്തുക',
      replayVoice: 'വീണ്ടും കേൾക്കുക',
      stopVoice: 'സംസാരം നിർത്തുക',
      typeCommandPlaceholder: 'അല്ലെങ്കിൽ ടൈപ്പ് ചെയ്യുക: "രമേശിന് 500 രൂപ അയക്കുക"',
      runCommand: 'വഴികാട്ടുക',
      trySayingLabel: 'ഇങ്ങനെ പറഞ്ഞു നോക്കൂ:',
      sampleCommands: [
        { label: 'ബാലൻസ് പരിശോധിക്കുക', command: 'ബാലൻസ് പരിശോധിക്കുക' },
        { label: 'രമേശിന് ₹500 അയക്കുക', command: 'രമേശിന് 500 രൂപ അയക്കുക' },
        { label: 'വൈദ്യുതി ബിൽ അടയ്ക്കുക', command: 'വൈദ്യുതി ബിൽ അടയ്ക്കുക' },
        { label: 'ഇടപാട് ചരിത്രം', command: 'ഇടപാട് ചരിത്രം കാണിക്കുക' },
      ],
      privacyNote: 'നിങ്ങളുടെ ശബ്ദ സംഭാഷണങ്ങൾ ഒരിക്കലും സേവ് ചെയ്യില്ല. UPI PIN അല്ലെങ്കിൽ OTP ചോദിക്കില്ല.',
      micUnsupported: 'ഈ ബ്രൗസറിൽ മൈക്ക് ലഭ്യമല്ല. ദയവായി ബട്ടൺ അമർത്തുക അല്ലെങ്കിൽ ടൈപ്പ് ചെയ്യുക.',
    },
    guidance: {
      defaultWelcome:
        'SwaraUPI-ലേക്ക് സ്വാഗതം. സംസാരിച്ചു തുടങ്ങുക അമർത്തി ബാലൻസ് പരിശോധിക്കുക അല്ലെങ്കിൽ രമേശിന് 500 രൂപ അയക്കുക എന്ന് പറയുക.',
      balanceAnnounce: (amount) =>
        `നിങ്ങളുടെ നിലവിലെ ഡെമോ ബാലൻസ് ${amount.toLocaleString('en-IN')} രൂപയാണ്.`,
      askRecipient: 'ആർക്കാണ് പണം അയക്കേണ്ടത്? വിശ്വസ്തനായ ആളെ തിരഞ്ഞെടുക്കുക.',
      askAmount: (name) => `നിങ്ങൾ ${name}-നെ തിരഞ്ഞെടുത്തു. എത്ര രൂപ അയക്കണം?`,
      confirmPayment: (amount, name) =>
        `ദയവായി പരിശോധിക്കുക. ${name}-ന് ${amount.toLocaleString('en-IN')} രൂപ അയക്കാൻ പോകുന്നു. ഉറപ്പാക്കാൻ Confirm അമർത്തുക.`,
      paymentCompleted: (amount, name, refId) =>
        `പേയ്മെന്റ് പൂർത്തിയായി. ${name}-ന് ${amount.toLocaleString('en-IN')} രൂപ അയച്ചു. റഫറൻസ് നമ്പർ ${refId}.`,
      unclearCommand: 'ക്ഷമിക്കണം, വ്യക്തമായി കേട്ടില്ല. ദയവായി വീണ്ടും പറയുക.',
      cancelled: 'പേയ്മെന്റ് സുരക്ഷിതമായി റദ്ദാക്കി.',
      highAmountWarning: (amount) =>
        `സുരക്ഷാ മുന്നറിയിപ്പ്: ${amount.toLocaleString('en-IN')} രൂപ വലിയ തുകയാണ്. സ്വീകർത്താവിനെ ഉറപ്പാക്കുക.`,
      insufficientFunds: (balance) =>
        `നിങ്ങളുടെ ബാലൻസ് ${balance.toLocaleString('en-IN')} രൂപ ഈ തുകയേക്കാൾ കുറവാണ്.`,
    },
    actions: {
      sendMoney: 'പണം അയക്കുക',
      sendMoneyDesc: 'കുടുംബാംഗങ്ങൾക്ക് ഘട്ടം ഘട്ടമായി സുരക്ഷിത പണം കൈമാറ്റം',
      checkBalance: 'ബാലൻസ് പരിശോധിക്കുക',
      checkBalanceDesc: 'അക്കൗണ്ട് ബാലൻസ് കാണുകയും കേൾക്കുകയും ചെയ്യുക',
      payBills: 'ബിൽ പേയ്മെന്റ്',
      payBillsDesc: 'വൈദ്യുതി, വെള്ളം, മൊബൈൽ റീചാർജ്, മെഡിക്കൽ',
      viewHistory: 'ഇടപാട് ചരിത്രം',
      viewHistoryDesc: 'മുൻകാല പേയ്മെന്റുകൾ കാണുകയും ശബ്ദത്തിൽ കേൾക്കുകയും ചെയ്യുക',
      trustedContacts: 'വിശ്വസ്ത കോൺടാക്റ്റുകൾ',
      trustedContactsDesc: 'കുടുംബാംഗങ്ങളുടെയും ഡോക്ടർമാരുടെയും വിവരങ്ങൾ സൂക്ഷിക്കുക',
    },
    sendFlow: {
      step1Title: '1. സ്വീകർത്താവിനെ തിരഞ്ഞെടുക്കുക',
      step2Title: '2. തുക നൽകുക',
      step3Title: '3. സുരക്ഷാ സ്ഥിരീകരണം',
      step4Title: '4. രസീത്',
      selectRecipientPrompt: 'താഴെയുള്ള കോൺടാക്റ്റിൽ അമർത്തുക അല്ലെങ്കിൽ പേര് പറയുക.',
      enterAmountPrompt: 'തുക തിരഞ്ഞെടുക്കുക അല്ലെങ്കിൽ രൂപ നൽകുക.',
      confirmPrompt: 'സ്ഥിരീകരിക്കുന്നതിന് മുമ്പ് പേരും തുകയും ശ്രദ്ധാപൂർവ്വം പരിശോധിക്കുക.',
      confirmButton: 'പേയ്മെന്റ് ഉറപ്പാക്കുക',
      cancelButton: 'സുരക്ഷിതമായി റദ്ദാക്കുക',
      backButton: 'തിരികെ',
      nextButton: 'തുടരുക',
      readAloud: 'വിവരങ്ങൾ കേൾക്കുക',
      sendAnother: 'മറ്റൊരു പണം അയക്കുക',
      goHome: 'ഹോമിലേക്ക് മടങ്ങുക',
      safetyPinReminder:
        'സുരക്ഷാ നിർദ്ദേശം: യഥാർത്ഥ UPI ആപ്പുകളിൽ നിങ്ങളുടെ UPI PIN അല്ലെങ്കിൽ OTP ആരോടും പങ്കിടരുത്.',
    },
  },
  mr: {
    brandName: 'SwaraUPI',
    languageLabel: 'मराठी',
    nav: {
      guide: 'आवाज गाइड',
      balance: 'शिल्लक',
      send: 'पैसे पाठवा',
      bills: 'बिल भरा',
      history: 'इतिहास',
      contacts: 'संपर्क',
      settings: 'सेटिंग्ज',
      signOut: 'साइन आउट',
    },
    welcomeGreeting: (name) => `नमस्कार, ${name}`,
    balanceLabel: 'उपलब्ध डेमो शिल्लक',
    prototypeAccountNote: 'सुरक्षित सराव मोड · खरे बँक पैसे कमी होणार नाहीत',
    hearBalance: 'शिल्लक ऐका',
    voiceConsole: {
      title: 'आवाज मार्गदर्शन सहाय्यक',
      subtitle: 'माइक दाबून स्पष्ट बोला, किंवा खालील उदाहरण निवडा.',
      startSpeaking: 'बोलणे सुरू करा',
      listeningNow: 'मराठीत ऐकत आहे...',
      tapToStop: 'थांबवण्यासाठी दाबा',
      replayVoice: 'पुन्हा ऐका',
      stopVoice: 'बोलणे थांबवा',
      typeCommandPlaceholder: 'किंवा टाइप करा: "रमेशला 500 रुपये पाठवा"',
      runCommand: 'मार्गदर्शन करा',
      trySayingLabel: 'बोलून किंवा दाबून पहा:',
      sampleCommands: [
        { label: 'माझी शिल्लक तपासा', command: 'माझी शिल्लक तपासा' },
        { label: 'रमेशला ₹500 पाठवा', command: 'रमेशला 500 रुपये पाठवा' },
        { label: 'वीज बिल भरा', command: 'वीज बिल भरा' },
        { label: 'व्यवहाराचा इतिहास', command: 'व्यवहाराचा इतिहास दाखवा' },
      ],
      privacyNote: 'तुमचे संभाषण कधीही सेव्ह होत नाही. UPI PIN किंवा OTP कधीही विचारला जात नाही.',
      micUnsupported: 'या ब्राउझरमध्ये माइक उपलब्ध नाही. कृपया बटण दाबा किंवा टाइप करा.',
    },
    guidance: {
      defaultWelcome:
        'SwaraUPI मध्ये स्वागत आहे. बोलणे सुरू करा दाबा आणि म्हणा: माझी शिल्लक तपासा, किंवा रमेशला 500 रुपये पाठवा.',
      balanceAnnounce: (amount) =>
        `तुमची सध्याची डेमो शिल्लक ${amount.toLocaleString('en-IN')} रुपये आहे.`,
      askRecipient: 'तुम्हाला कोणाला पैसे पाठवायचे आहेत? कृपया विश्वासू संपर्क निवडा.',
      askAmount: (name) => `तुम्ही ${name} यांना निवडले आहे. किती रुपये पाठवायचे आहेत?`,
      confirmPayment: (amount, name) =>
        `कृपया नीट तपासा. तुम्ही ${name} यांना ${amount.toLocaleString('en-IN')} रुपये पाठवत आहात. पुष्टी करण्यासाठी Confirm दाबा.`,
      paymentCompleted: (amount, name, refId) =>
        `पेमेंट यशस्वी झाले. ${name} यांना ${amount.toLocaleString('en-IN')} रुपये पाठवले. संदर्भ क्रमांक ${refId}.`,
      unclearCommand: 'क्षमस्व, मला स्पष्ट ऐकू आले नाही. कृपया पुन्हा बोला.',
      cancelled: 'पेमेंट सुरक्षितपणे रद्द केले आहे.',
      highAmountWarning: (amount) =>
        `सुरक्षा सूचना: ${amount.toLocaleString('en-IN')} रुपये मोठी रक्कम आहे. कृपया खात्री करा.`,
      insufficientFunds: (balance) =>
        `तुमची शिल्लक ${balance.toLocaleString('en-IN')} रुपये या रकमेपेक्षा कमी आहे.`,
    },
    actions: {
      sendMoney: 'पैसे पाठवा',
      sendMoneyDesc: 'कुटुंबातील सदस्यांना सोप्या टप्प्याटप्प्याने पैसे पाठवा',
      checkBalance: 'शिल्लक तपासा',
      checkBalanceDesc: 'तुमची खात्याची शिल्लक पहा आणि ऐका',
      payBills: 'बिल भरा',
      payBillsDesc: 'वीज, पाणी, मोबाईल रिचार्ज आणि औषधे',
      viewHistory: 'व्यवहाराचा इतिहास',
      viewHistoryDesc: 'मागील व्यवहार पहा आणि आवाजात ऐका',
      trustedContacts: 'विश्वासू संपर्क',
      trustedContactsDesc: 'कुटुंब आणि डॉक्टरांचे UPI संपर्क सुरक्षित ठेवा',
    },
    sendFlow: {
      step1Title: '1. प्राप्तकर्ता निवडा',
      step2Title: '2. रक्कम भरा',
      step3Title: '3. सुरक्षा पुष्टी',
      step4Title: '4. पावती',
      selectRecipientPrompt: 'खालील संपर्क दाबा किंवा नाव बोला.',
      enterAmountPrompt: 'रक्कम निवडा किंवा रुपये टाइप करा.',
      confirmPrompt: 'पुष्टी करण्यापूर्वी नाव आणि रक्कम काळजीपूर्वक तपासा.',
      confirmButton: 'पेमेंटची पुष्टी करा',
      cancelButton: 'सुरक्षित रद्द करा',
      backButton: 'मागे जा',
      nextButton: 'पुढे चला',
      readAloud: 'तपशील ऐका',
      sendAnother: 'आणखी पैसे पाठवा',
      goHome: 'मुख्य गाइडवर जा',
      safetyPinReminder:
        'सुरक्षा सल्ला: खऱ्या UPI अ‍ॅपमध्ये तुमचा UPI PIN किंवा OTP कोणालाही सांगू नका.',
    },
  },
  bn: {
    brandName: 'SwaraUPI',
    languageLabel: 'বাংলা',
    nav: {
      guide: 'ভয়েস গাইড',
      balance: 'ব্যালেন্স',
      send: 'টাকা পাঠান',
      bills: 'বিল পেমেন্ট',
      history: 'ইতিহাস',
      contacts: 'পরিচিতি',
      settings: 'সেটিংস',
      signOut: 'সাইন আউট',
    },
    welcomeGreeting: (name) => `নমস্কার, ${name}`,
    balanceLabel: 'উপলব্ধ ডেমো ব্যালেন্স',
    prototypeAccountNote: 'নিরাপদ অনুশীলন মোড · আসল ব্যাংকের টাকা কাটবে না',
    hearBalance: 'ব্যালেন্স শুনুন',
    voiceConsole: {
      title: 'ভয়েস গাইডেন্স সহায়ক',
      subtitle: 'মাইক্রোফোন টিপে পরিষ্কার করে বলুন অথবা নিচের উদাহরণটি বেছে নিন।',
      startSpeaking: 'কথা বলা শুরু করুন',
      listeningNow: 'বাংলায় শুনছি...',
      tapToStop: 'থামাতে চাপুন',
      replayVoice: 'আবার শুনুন',
      stopVoice: 'কথা থামান',
      typeCommandPlaceholder: 'অথবা লিখুন: "রমেশকে 500 টাকা পাঠান"',
      runCommand: 'গাইড করুন',
      trySayingLabel: 'বলে বা টিপে দেখুন:',
      sampleCommands: [
        { label: 'আমার ব্যালেন্স দেখুন', command: 'আমার ব্যালেন্স দেখুন' },
        { label: 'রমেশকে ₹500 পাঠান', command: 'রমেশকে 500 টাকা পাঠান' },
        { label: 'বিদ্যুৎ বিল দিন', command: 'বিদ্যুৎ বিল দিন' },
        { label: 'লেনদেনের ইতিহাস', command: 'লেনদেনের ইতিহাস দেখান' },
      ],
      privacyNote: 'আপনার কথোপকথন কখনো সংরক্ষণ করা হয় না। UPI PIN বা OTP কখনো চাওয়া হয় না।',
      micUnsupported: 'এই ব্রাউজারে মাইক উপলব্ধ নয়। অনুগ্রহ করে বাটন চাপুন বা লিখুন।',
    },
    guidance: {
      defaultWelcome:
        'SwaraUPI-তে স্বাগতম। কথা বলা শুরু করুন টিপে বলুন: আমার ব্যালেন্স দেখুন, অথবা রমেশকে 500 টাকা পাঠান।',
      balanceAnnounce: (amount) =>
        `আপনার বর্তমান ডেমো ব্যালেন্স ${amount.toLocaleString('en-IN')} টাকা।`,
      askRecipient: 'আপনি কাকে টাকা পাঠাতে চান? অনুগ্রহ করে বিশ্বস্ত পরিচিতি বেছে নিন।',
      askAmount: (name) => `আপনি ${name}-কে বেছে নিয়েছেন। কত টাকা পাঠাতে চান?`,
      confirmPayment: (amount, name) =>
        `অনুগ্রহ করে যাচাই করুন। ${name}-কে ${amount.toLocaleString('en-IN')} টাকা পাঠানো হচ্ছে। নিশ্চিত করতে Confirm টিপুন।`,
      paymentCompleted: (amount, name, refId) =>
        `পেমেন্ট সম্পন্ন হয়েছে। ${name}-কে ${amount.toLocaleString('en-IN')} টাকা পাঠানো হয়েছে। রেফারেন্স নম্বর ${refId}।`,
      unclearCommand: 'দুঃখিত, পরিষ্কার শুনতে পাইনি। অনুগ্রহ করে আবার বলুন।',
      cancelled: 'পেমেন্ট নিরাপদে বাতিল করা হয়েছে।',
      highAmountWarning: (amount) =>
        `নিরাপত্তা সতর্কতা: ${amount.toLocaleString('en-IN')} টাকা একটি বড় পরিমাণ। প্রাপককে নিশ্চিত করুন।`,
      insufficientFunds: (balance) =>
        `আপনার ব্যালেন্স ${balance.toLocaleString('en-IN')} টাকা এই পরিমাণের চেয়ে কম।`,
    },
    actions: {
      sendMoney: 'টাকা পাঠান',
      sendMoneyDesc: 'পরিবার ও বিশ্বস্ত মানুষের কাছে ধাপে ধাপে নিরাপদ লেনদেন',
      checkBalance: 'ব্যালেন্স দেখুন',
      checkBalanceDesc: 'আপনার অ্যাকাউন্ট ব্যালেন্স দেখুন এবং শুনুন',
      payBills: 'বিল পেমেন্ট',
      payBillsDesc: 'বিদ্যুৎ, জল, মোবাইল রিচার্জ এবং ওষুধের বিল',
      viewHistory: 'লেনদেনের ইতিহাস',
      viewHistoryDesc: 'আগের পেমেন্ট দেখুন এবং ভয়েসে শুনুন',
      trustedContacts: 'বিশ্বস্ত পরিচিতি',
      trustedContactsDesc: 'পরিবার ও ডাক্তারের UPI পরিচিতি সংরক্ষণ করুন',
    },
    sendFlow: {
      step1Title: '1. প্রাপক বেছে নিন',
      step2Title: '2. পরিমাণ লিখুন',
      step3Title: '3. নিরাপত্তা নিশ্চিতকরণ',
      step4Title: '4. রসিদ',
      selectRecipientPrompt: 'নিচের পরিচিতি চাপুন অথবা নাম বলুন।',
      enterAmountPrompt: 'পরিমাণ বেছে নিন অথবা টাকা লিখুন।',
      confirmPrompt: 'নিশ্চিত করার আগে নাম এবং টাকার পরিমাণ ভালোভাবে দেখে নিন।',
      confirmButton: 'পেমেন্ট নিশ্চিত করুন',
      cancelButton: 'নিরাপদে বাতিল করুন',
      backButton: 'পিছনে যান',
      nextButton: 'এগিয়ে যান',
      readAloud: 'বিবরণ শুনুন',
      sendAnother: 'আরেকটি পেমেন্ট করুন',
      goHome: 'মূল গাইডে ফিরুন',
      safetyPinReminder:
        'নিরাপত্তা পরামর্শ: আসল UPI অ্যাপে আপনার UPI PIN বা OTP কখনো কাউকে বলবেন না।',
    },
  },
};
