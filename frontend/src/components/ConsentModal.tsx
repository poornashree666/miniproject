import { Mic, ShieldAlert, ShieldCheck, X } from 'lucide-react';
import type { LanguageCode } from '../types.ts';

interface ConsentModalProps {
  isOpen: boolean;
  language: LanguageCode;
  onAccept: () => void;
  onDecline: () => void;
}

const CONSENT_COPY: Record<
  LanguageCode,
  {
    title: string;
    subtitle: string;
    bullet1: string;
    bullet2: string;
    bullet3: string;
    allowBtn: string;
    declineBtn: string;
  }
> = {
  en: {
    title: 'Allow Microphone for Voice Guidance?',
    subtitle:
      'Before listening, SwaraUPI asks your permission. Your privacy is always protected:',
    bullet1:
      'Your voice is only used right now to detect payment instructions like amounts and contact names.',
    bullet2:
      'Personal conversations and audio recordings are NEVER saved or sent to third-party advertisers.',
    bullet3: 'SwaraUPI will NEVER ask you to speak your UPI PIN, OTP, or bank password.',
    allowBtn: 'Yes, Allow Voice Microphone',
    declineBtn: 'No, Use Touch Buttons Only',
  },
  kn: {
    title: 'ಧ್ವನಿ ಮಾರ್ಗದರ್ಶನಕ್ಕಾಗಿ ಮೈಕ್ರೊಫೋನ್ ಅನುಮತಿ ನೀಡುವುದೇ?',
    subtitle: 'ಆಲಿಸುವ ಮೊದಲು SwaraUPI ನಿಮ್ಮ ಅನುಮತಿಯನ್ನು ಕೇಳುತ್ತದೆ:',
    bullet1:
      'ಪಾವತಿ ಮೊತ್ತ ಮತ್ತು ಸಂಪರ್ಕದ ಹೆಸರನ್ನು ಅರ್ಥಮಾಡಿಕೊಳ್ಳಲು ಮಾತ್ರ ನಿಮ್ಮ ಧ್ವನಿಯನ್ನು ಬಳಸಲಾಗುತ್ತದೆ.',
    bullet2:
      'ವೈಯಕ್ತಿಕ ಸಂಭಾಷಣೆಗಳು ಅಥವಾ ಆಡಿಯೋ ರೆಕಾರ್ಡಿಂಗ್‌ಗಳನ್ನು ಎಂದಿಗೂ ಉಳಿಸಲಾಗುವುದಿಲ್ಲ.',
    bullet3: 'SwaraUPI ನಿಮ್ಮ UPI PIN ಅಥವಾ OTP ಅನ್ನು ಎಂದಿಗೂ ಕೇಳುವುದಿಲ್ಲ.',
    allowBtn: 'ಹೌದು, ಮೈಕ್ರೊಫೋನ್ ಅನುಮತಿಸಿ',
    declineBtn: 'ಬೇಡ, ಟಚ್ ಬಟನ್ ಮಾತ್ರ ಬಳಸಿ',
  },
  hi: {
    title: 'आवाज़ मार्गदर्शन के लिए माइक्रोफ़ोन की अनुमति दें?',
    subtitle: 'सुनने से पहले SwaraUPI आपकी अनुमति मांगता है:',
    bullet1:
      'आपकी आवाज़ का उपयोग केवल राशि और संपर्क नाम समझने के लिए तुरंत किया जाता है।',
    bullet2: 'व्यक्तिगत बातचीत या ऑडियो रिकॉर्डिंग कभी भी सेव नहीं की जाती।',
    bullet3: 'SwaraUPI आपसे कभी भी UPI PIN या OTP बोलने को नहीं कहेगा।',
    allowBtn: 'हाँ, माइक की अनुमति दें',
    declineBtn: 'नहीं, केवल टच बटन उपयोग करें',
  },
  ta: {
    title: 'குரல் வழிகாட்டுதலுக்கு மைக்ரோஃபோன் அனுமதி வழங்கலாமா?',
    subtitle: 'கேட்பதற்கு முன் SwaraUPI உங்கள் அனுமதியைக் கேட்கிறது:',
    bullet1: 'தொகை மற்றும் தொடர்பு பெயரை அறிய மட்டுமே உங்கள் குரல் பயன்படுத்தப்படும்.',
    bullet2: 'தனிப்பட்ட உரையாடல்கள் அல்லது ஒலிப்பதிவுகள் ஒருபோதும் சேமிக்கப்படாது.',
    bullet3: 'SwaraUPI உங்கள் UPI PIN அல்லது OTP-ஐ ஒருபோதும் கேட்காது.',
    allowBtn: 'ஆம், மைக்கை அனுமதி',
    declineBtn: 'வேண்டாம், பொத்தான்களை மட்டும் பயன்படுத்து',
  },
  te: {
    title: 'వాయిస్ గైడెన్స్ కోసం మైక్రోఫోన్ అనుమతి ఇవ్వాలా?',
    subtitle: 'వినడానికి ముందు SwaraUPI మీ అనుమతి కోరుతుంది:',
    bullet1: 'మొత్తం మరియు పరిచయం పేరు గుర్తించడానికి మాత్రమే మీ వాయిస్ ఉపయోగించబడుతుంది.',
    bullet2: 'వ్యక్తిగత సంభాషణలు లేదా ఆడియో రికార్డింగ్‌లు ఎప్పుడూ సేవ్ చేయబడవు.',
    bullet3: 'SwaraUPI మీ UPI PIN లేదా OTP ని ఎప్పుడూ అడగదు.',
    allowBtn: 'అవును, మైక్ అనుమతించు',
    declineBtn: 'వద్దు, టచ్ బటన్లు మాత్రమే వాడు',
  },
  ml: {
    title: 'വോയ്സ് ഗൈഡൻസിനായി മൈക്രോഫോൺ അനുവദിക്കട്ടെ?',
    subtitle: 'കേൾക്കുന്നതിന് മുമ്പ് SwaraUPI നിങ്ങളുടെ അനുമതി ചോദിക്കുന്നു:',
    bullet1: 'തുകയും കോൺടാക്റ്റ് പേരും തിരിച്ചറിയാൻ മാത്രമാണ് നിങ്ങളുടെ ശബ്ദം ഉപയോഗിക്കുന്നത്.',
    bullet2: 'വ്യക്തിഗത സംഭാഷണങ്ങളോ ഓഡിയോയോ ഒരിക്കലും സേവ് ചെയ്യില്ല.',
    bullet3: 'SwaraUPI നിങ്ങളുടെ UPI PIN അല്ലെങ്കിൽ OTP ഒരിക്കലും ചോദിക്കില്ല.',
    allowBtn: 'അതെ, മൈക്ക് അനുവദിക്കുക',
    declineBtn: 'വേണ്ട, ടച്ച് ബട്ടണുകൾ മാത്രം ഉപയോഗിക്കുക',
  },
  mr: {
    title: 'आवाज मार्गदर्शनासाठी मायक्रोफोनची परवानगी द्यायची का?',
    subtitle: 'ऐकण्यापूर्वी SwaraUPI तुमची परवानगी विचारते:',
    bullet1: 'फक्त रक्कम आणि संपर्क नाव समजण्यासाठी तुमच्या आवाजाचा वापर केला जातो.',
    bullet2: 'वैयक्तिक संभाषणे किंवा ऑडिओ रेकॉर्डिंग कधीही सेव्ह केले जात नाहीत.',
    bullet3: 'SwaraUPI तुमचा UPI PIN किंवा OTP कधीही विचारणार नाही.',
    allowBtn: 'होय, माइक परवानगी द्या',
    declineBtn: 'नाही, फक्त टच बटणे वापरा',
  },
  bn: {
    title: 'ভয়েস গাইডেন্সের জন্য মাইক্রোফোনের অনুমতি দেবেন?',
    subtitle: 'শোনার আগে SwaraUPI আপনার অনুমতি চাইছে:',
    bullet1: 'শুধুমাত্র টাকার পরিমাণ এবং নাম বুঝতে আপনার কণ্ঠস্বর ব্যবহার করা হয়।',
    bullet2: 'ব্যক্তিগত কথোপকথন বা অডিও রেকর্ডিং কখনো সংরক্ষণ করা হয় না।',
    bullet3: 'SwaraUPI কখনো আপনার UPI PIN বা OTP চাইবে না।',
    allowBtn: 'হ্যাঁ, মাইক অনুমতি দিন',
    declineBtn: 'না, শুধু টাচ বাটন ব্যবহার করুন',
  },
};

export function ConsentModal({ isOpen, language, onAccept, onDecline }: ConsentModalProps) {
  if (!isOpen) return null;

  const copy = CONSENT_COPY[language];

  return (
    <div
      className="fixed inset-0 z-50 bg-[#061A17]/65 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="mic-consent-title"
    >
      <div className="bg-white border border-[#E2E8E5] rounded-2xl max-w-xl w-full p-6 sm:p-8 shadow-xl space-y-6">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center shrink-0">
              <Mic className="w-6 h-6 text-[#0D7A5F]" />
            </div>
            <h2 id="mic-consent-title" className="text-2xl font-bold text-[#0B2B26]">
              {copy.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onDecline}
            aria-label="Close permission dialog"
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-[#4A5D58] hover:bg-[#F2F6F4] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <p className="text-lg text-[#4A5D58]">{copy.subtitle}</p>

        <ul className="space-y-3 text-base text-[#0B2B26]">
          <li className="flex items-start gap-3">
            <ShieldCheck className="w-5 h-5 text-[#0D7A5F] shrink-0 mt-1" />
            <span>{copy.bullet1}</span>
          </li>
          <li className="flex items-start gap-3">
            <ShieldCheck className="w-5 h-5 text-[#0D7A5F] shrink-0 mt-1" />
            <span>{copy.bullet2}</span>
          </li>
          <li className="flex items-start gap-3">
            <ShieldAlert className="w-5 h-5 text-amber-700 shrink-0 mt-1" />
            <span className="font-semibold text-[#0B2B26]">{copy.bullet3}</span>
          </li>
        </ul>

        <div className="flex flex-col sm:flex-row gap-3 pt-2">
          <button
            type="button"
            onClick={onAccept}
            className="flex-1 min-h-[54px] px-5 py-3 rounded-xl bg-[#0D7A5F] hover:bg-[#0A624C] text-white font-bold text-base cursor-pointer"
          >
            {copy.allowBtn}
          </button>
          <button
            type="button"
            onClick={onDecline}
            className="flex-1 min-h-[54px] px-5 py-3 rounded-xl bg-[#F6F8F7] hover:bg-[#EBF1EE] border border-[#DDE5E1] text-[#0B2B26] font-semibold text-base cursor-pointer"
          >
            {copy.declineBtn}
          </button>
        </div>
      </div>
    </div>
  );
}
