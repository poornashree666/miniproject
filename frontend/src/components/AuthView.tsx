import React, { useState } from 'react';
import {
  ArrowRight,
  Eye,
  EyeOff,
  Lock,
  Mic,
  ShieldCheck,
  UserCheck,
  Volume2,
} from 'lucide-react';
import { loginDemoElder, loginUser, signupUser } from '../api/client.ts';
import elderVoiceGuidanceImg from '../assets/images/elder_voice_guidance_1795186363337.jpg';
import { speakGuidance } from '../engines/speechEngine.ts';
import { LANGUAGE_OPTIONS } from '../i18n/translations.ts';
import type { LanguageCode, PublicUserProfile } from '../types.ts';

interface AuthViewProps {
  onAuthenticated: (user: PublicUserProfile) => void;
}

const AUTH_COPY: Record<
  LanguageCode,
  {
    headline: string;
    subhead: string;
    signInTab: string;
    signUpTab: string;
    demoButton: string;
    fullNameLabel: string;
    emailLabel: string;
    phoneLabel: string;
    passwordLabel: string;
    signInSubmit: string;
    signUpSubmit: string;
    privacyTitle: string;
    privacyDesc: string;
    listenIntro: string;
    introAudio: string;
  }
> = {
  en: {
    headline: 'Speak naturally to make safe UPI payments.',
    subhead:
      'Step-by-step spoken guidance, large readable buttons, and double confirmation before every transfer. Designed specifically for senior citizens.',
    signInTab: 'Sign In',
    signUpTab: 'Create Account',
    demoButton: 'Try Demo Elder Account (Mahantesh Rao)',
    fullNameLabel: 'Full Name',
    emailLabel: 'Email Address',
    phoneLabel: 'Last 4 Digits of Mobile Number',
    passwordLabel: 'Login Password (min. 6 characters)',
    signInSubmit: 'Sign In to SwaraUPI',
    signUpSubmit: 'Create Safe Prototype Account',
    privacyTitle: 'Privacy & Safety Guarantee',
    privacyDesc:
      'Profile and history are encrypted with AES-256-GCM. SwaraUPI is a guidance prototype and never asks for or stores UPI PINs, OTPs, or voice conversations.',
    listenIntro: 'Listen to Welcome Guide',
    introAudio:
      'Welcome to SwaraUPI, your voice-first UPI guide. You can sign in, create a free practice account, or tap Try Demo Elder Account to begin.',
  },
  kn: {
    headline: 'ಸುರಕ್ಷಿತ UPI ಪಾವತಿಗಳಿಗಾಗಿ ಸುಲಭವಾಗಿ ಮಾತನಾಡಿ.',
    subhead:
      'ಹಂತ-ಹಂತದ ಧ್ವನಿ ಮಾರ್ಗದರ್ಶನ, ದೊಡ್ಡ ಬಟನ್‌ಗಳು ಮತ್ತು ಪ್ರತಿ ಪಾವತಿಗೂ ಮುನ್ನ ದ್ವಿಗುಣ ದೃಢೀಕರಣ. ಹಿರಿಯ ನಾಗರಿಕರಿಗಾಗಿ ವಿಶೇಷವಾಗಿ ವಿನ್ಯಾಸಗೊಳಿಸಲಾಗಿದೆ.',
    signInTab: 'ಲಾಗಿನ್ ಮಾಡಿ',
    signUpTab: 'ಹೊಸ ಖಾತೆ ತೆರೆಯಿರಿ',
    demoButton: 'ಡೆಮೊ ಹಿರಿಯರ ಖಾತೆ ಪ್ರಯತ್ನಿಸಿ (ಮಹಂತೇಶ್ ರಾವ್)',
    fullNameLabel: 'ಪೂರ್ಣ ಹೆಸರು',
    emailLabel: 'ಇಮೇಲ್ ವಿಳಾಸ',
    phoneLabel: 'ಮೊಬೈಲ್ ಸಂಖ್ಯೆಯ ಕೊನೆಯ 4 ಅಂಕೆಗಳು',
    passwordLabel: 'ಲಾಗಿನ್ ಪಾಸ್‌ವರ್ಡ್ (ಕನಿಷ್ಠ 6 ಅಕ್ಷರಗಳು)',
    signInSubmit: 'SwaraUPI ಗೆ ಲಾಗಿನ್ ಆಗಿ',
    signUpSubmit: 'ಸುರಕ್ಷಿತ ಡೆಮೊ ಖಾತೆ ರಚಿಸಿ',
    privacyTitle: 'ಗೌಪ್ಯತೆ ಮತ್ತು ಸುರಕ್ಷತಾ ಭರವಸೆ',
    privacyDesc:
      'ಪ್ರೊಫೈಲ್ ಮತ್ತು ಇತಿಹಾಸವನ್ನು AES-256-GCM ಮೂಲಕ ಎನ್‌ಕ್ರಿಪ್ಟ್ ಮಾಡಲಾಗಿದೆ. SwaraUPI ಎಂದಿಗೂ UPI PIN, OTP ಅಥವಾ ಧ್ವನಿ ಸಂಭಾಷಣೆಗಳನ್ನು ಸಂಗ್ರಹಿಸುವುದಿಲ್ಲ.',
    listenIntro: 'ಸ್ವಾಗತ ಮಾರ್ಗದರ್ಶಿ ಕೇಳಿ',
    introAudio:
      'SwaraUPI ಗೆ ಸ್ವಾಗತ. ನೀವು ಲಾಗಿನ್ ಆಗಬಹುದು, ಹೊಸ ಖಾತೆ ತೆರೆಯಬಹುದು, ಅಥವಾ ತಕ್ಷಣ ಪರೀಕ್ಷಿಸಲು ಡೆಮೊ ಹಿರಿಯರ ಖಾತೆಯನ್ನು ಒತ್ತಬಹುದು.',
  },
  hi: {
    headline: 'सुरक्षित UPI भुगतान के लिए आसानी से बोलकर निर्देश दें।',
    subhead:
      'हर कदम पर आवाज़ द्वारा मार्गदर्शन, बड़े साफ़ बटन, और भुगतान से पहले दोहरी पुष्टि। वरिष्ठ नागरिकों के लिए विशेष रूप से तैयार।',
    signInTab: 'साइन इन',
    signUpTab: 'नया खाता बनाएं',
    demoButton: 'डेमो वरिष्ठ खाता आज़माएं (महंतेश राव)',
    fullNameLabel: 'पूरा नाम',
    emailLabel: 'ईमेल पता',
    phoneLabel: 'मोबाइल नंबर के अंतिम 4 अंक',
    passwordLabel: 'लॉगिन पासवर्ड (कम से कम 6 अक्षर)',
    signInSubmit: 'SwaraUPI में साइन इन करें',
    signUpSubmit: 'सुरक्षित डेमो खाता बनाएं',
    privacyTitle: 'गोपनीयता और सुरक्षा गारंटी',
    privacyDesc:
      'प्रोफ़ाइल और इतिहास AES-256-GCM द्वारा एन्क्रिप्टेड हैं। SwaraUPI कभी भी UPI PIN, OTP या आपकी बातचीत सेव नहीं करता।',
    listenIntro: 'स्वागत गाइड सुनें',
    introAudio:
      'SwaraUPI में आपका स्वागत है। आप साइन इन कर सकते हैं, नया खाता बना सकते हैं, या तुरंत अभ्यास करने के लिए डेमो खाता चुन सकते हैं।',
  },
  ta: {
    headline: 'பாதுகாப்பான UPI கட்டணங்களுக்கு இயல்பாகப் பேசுங்கள்.',
    subhead:
      'படிப்படியான குரல் வழிகாட்டுதல், பெரிய எழுத்து பொத்தான்கள் மற்றும் ஒவ்வொரு பரிமாற்றத்திற்கும் முன் இரட்டை உறுதிப்படுத்தல்.',
    signInTab: 'உள்நுழைக',
    signUpTab: 'கணக்கு உருவாக்கு',
    demoButton: 'டெமோ கணக்கை முயற்சிக்கவும் (Mahantesh Rao)',
    fullNameLabel: 'முழுப் பெயர்',
    emailLabel: 'மின்னஞ்சல் முகவரி',
    phoneLabel: 'மொபைல் எண்ணின் கடைசி 4 இலக்கங்கள்',
    passwordLabel: 'கடவுச்சொல் (குறைந்தது 6 எழுத்துகள்)',
    signInSubmit: 'SwaraUPI-ல் உள்நுழைக',
    signUpSubmit: 'பாதுகாப்பான டெமோ கணக்கை உருவாக்கு',
    privacyTitle: 'தனியுரிமை மற்றும் பாதுகாப்பு உத்தரவாதம்',
    privacyDesc:
      'தகவல்கள் AES-256-GCM மூலம் குறியாக்கம் செய்யப்பட்டுள்ளன. UPI PIN, OTP அல்லது குரல் உரையாடல்கள் சேமிக்கப்படாது.',
    listenIntro: 'வரவேற்பு வழிகாட்டியைக் கேளுங்கள்',
    introAudio:
      'SwaraUPI-க்கு வரவேற்கிறோம். நீங்கள் உள்நுழையலாம் அல்லது டெமோ கணக்கை முயற்சிக்கலாம்.',
  },
  te: {
    headline: 'సురక్షితమైన UPI చెల్లింపుల కోసం సహజంగా మాట్లాడండి.',
    subhead:
      'దశలవారీ వాయిస్ గైడెన్స్, పెద్ద బటన్లు మరియు ప్రతి చెల్లింపుకు ముందు రెట్టింపు నిర్ధారణ.',
    signInTab: 'సైన్ ఇన్',
    signUpTab: 'ఖాతా సృష్టించండి',
    demoButton: 'డెమో ఖాతాను ప్రయత్నించండి (Mahantesh Rao)',
    fullNameLabel: 'పూర్తి పేరు',
    emailLabel: 'ఇమెయిల్ చిరునామా',
    phoneLabel: 'మొబైల్ నంబర్ చివరి 4 అంకెలు',
    passwordLabel: 'లాగిన్ పాస్‌వర్డ్ (కనీసం 6 అక్షరాలు)',
    signInSubmit: 'SwaraUPI లో సైన్ ఇన్ చేయండి',
    signUpSubmit: 'సురక్షిత డెమో ఖాతా సృష్టించండి',
    privacyTitle: 'గోప్యత & భద్రత హామీ',
    privacyDesc:
      'ప్రొఫైల్ AES-256-GCM తో ఎన్‌క్రిప్ట్ చేయబడింది. UPI PIN, OTP లేదా వాయిస్ సంభాషణలు సేవ్ చేయబడవు.',
    listenIntro: 'స్వాగత గైడ్ వినండి',
    introAudio:
      'SwaraUPI కి స్వాగతం. మీరు సైన్ ఇన్ చేయవచ్చు లేదా డెమో ఖాతాను ప్రయత్నించవచ్చు.',
  },
  ml: {
    headline: 'സുരക്ഷിതമായ UPI പേയ്മെന്റുകൾക്കായി സ്വാഭാവികമായി സംസാരിക്കുക.',
    subhead:
      'ഘട്ടം ഘട്ടമായുള്ള ശബ്ദ നിർദ്ദേശങ്ങൾ, വലിയ ബട്ടണുകൾ, ഓരോ പേയ്മെന്റിനും മുമ്പ് ഇരട്ട സ്ഥിരീകരണം.',
    signInTab: 'സൈൻ ഇൻ',
    signUpTab: 'അക്കൗണ്ട് തുടങ്ങുക',
    demoButton: 'ഡെമോ അക്കൗണ്ട് പരീക്ഷിക്കുക (Mahantesh Rao)',
    fullNameLabel: 'പൂർണ്ണ നാമം',
    emailLabel: 'ഇമെയിൽ വിലാസം',
    phoneLabel: 'മൊബൈൽ നമ്പറിന്റെ അവസാന 4 അക്കങ്ങൾ',
    passwordLabel: 'ലോഗിൻ പാസ്‌വേഡ് (കുറഞ്ഞത് 6 അക്ഷരങ്ങൾ)',
    signInSubmit: 'SwaraUPI-ലേക്ക് സൈൻ ഇൻ ചെയ്യുക',
    signUpSubmit: 'സുരക്ഷിത ഡെമോ അക്കൗണ്ട് സൃഷ്ടിക്കുക',
    privacyTitle: 'സ്വകാര്യതയും സുരക്ഷാ ഉറപ്പും',
    privacyDesc:
      'വിവരങ്ങൾ AES-256-GCM ഉപയോഗിച്ച് എൻക്രിപ്റ്റ് ചെയ്തിരിക്കുന്നു. UPI PIN, OTP, ശബ്ദ സംഭാഷണങ്ങൾ എന്നിവ സേവ് ചെയ്യില്ല.',
    listenIntro: 'സ്വാഗത ഗൈഡ് കേൾക്കുക',
    introAudio:
      'SwaraUPI-ലേക്ക് സ്വാഗതം. നിങ്ങൾക്ക് സൈൻ ഇൻ ചെയ്യാം അല്ലെങ്കിൽ ഡെമോ അക്കൗണ്ട് തിരഞ്ഞെടുക്കാം.',
  },
  mr: {
    headline: 'सुरक्षित UPI पेमेंटसाठी सहजपणे बोलून सूचना द्या.',
    subhead:
      'टप्प्याटप्प्याने आवाजाद्वारे मार्गदर्शन, मोठी बटणे आणि प्रत्येक व्यवहारापूर्वी दुहेरी सुरक्षा पुष्टी.',
    signInTab: 'साइन इन',
    signUpTab: 'नवीन खाते तयार करा',
    demoButton: 'डेमो खाते वापरून पहा (Mahantesh Rao)',
    fullNameLabel: 'पूर्ण नाव',
    emailLabel: 'ईमेल पत्ता',
    phoneLabel: 'मोबाईल नंबरचे शेवटचे 4 अंक',
    passwordLabel: 'लॉगिन पासवर्ड (किमान 6 अक्षरे)',
    signInSubmit: 'SwaraUPI मध्ये साइन इन करा',
    signUpSubmit: 'सुरक्षित डेमो खाते तयार करा',
    privacyTitle: 'गोपनीयता आणि सुरक्षा हमी',
    privacyDesc:
      'माहिती AES-256-GCM ने एन्क्रिप्ट केलेली आहे. UPI PIN, OTP किंवा संभाषणे कधीही सेव्ह होत नाहीत.',
    listenIntro: 'स्वागत गाइड ऐका',
    introAudio:
      'SwaraUPI मध्ये स्वागत आहे. तुम्ही साइन इन करू शकता किंवा डेमो खाते निवडू शकता.',
  },
  bn: {
    headline: 'নিরাপদ UPI পেমেন্টের জন্য স্বাভাবিকভাবে কথা বলুন।',
    subhead:
      'ধাপে ধাপে ভয়েস গাইডেন্স, বড় স্পষ্ট বাটন এবং প্রতিটি লেনদেনের আগে দ্বিগুণ নিশ্চিতকরণ।',
    signInTab: 'সাইন ইন',
    signUpTab: 'অ্যাকাউন্ট তৈরি করুন',
    demoButton: 'ডেমো অ্যাকাউন্ট চেষ্টা করুন (Mahantesh Rao)',
    fullNameLabel: 'পুরো নাম',
    emailLabel: 'ইমেল ঠিকানা',
    phoneLabel: 'মোবাইল নম্বরের শেষ ৪টি সংখ্যা',
    passwordLabel: 'লগইন পাসওয়ার্ড (কমপক্ষে ৬ অক্ষর)',
    signInSubmit: 'SwaraUPI-তে সাইন ইন করুন',
    signUpSubmit: 'নিরাপদ ডেমো অ্যাকাউন্ট খুলুন',
    privacyTitle: 'গোপনীয়তা ও নিরাপত্তা গ্যারান্টি',
    privacyDesc:
      'তথ্য AES-256-GCM দ্বারা এনক্রিপ্টেড। UPI PIN, OTP বা কথোপকথন কখনো সংরক্ষণ করা হয় না।',
    listenIntro: 'স্বাগতম গাইড শুনুন',
    introAudio:
      'SwaraUPI-তে স্বাগতম। আপনি সাইন ইন করতে পারেন অথবা ডেমো অ্যাকাউন্ট দিয়ে শুরু করতে পারেন।',
  },
};

export function AuthView({ onAuthenticated }: AuthViewProps) {
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [language, setLanguage] = useState<LanguageCode>('en');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phoneLast4, setPhoneLast4] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [imgFailed, setImgFailed] = useState(false);
  const errorBoxRef = React.useRef<HTMLDivElement | null>(null);

  const copy = AUTH_COPY[language];

  function showFormError(message: string) {
    setError(message);
    requestAnimationFrame(() => {
      errorBoxRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    });
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    const trimmedName = fullName.trim();
    const trimmedEmail = email.trim().toLowerCase();
    const trimmedPhone = phoneLast4.replace(/\D/g, '').slice(-4);

    if (mode === 'signup' && trimmedName.length < 2) {
      showFormError('Please enter your full name (at least 2 letters).');
      return;
    }

    if (!trimmedEmail || !trimmedEmail.includes('@') || trimmedEmail.length < 5) {
      showFormError('Please enter a valid email address (example: name@gmail.com).');
      return;
    }

    if (password.length < 6) {
      showFormError('Please enter a password with at least 6 characters.');
      return;
    }

    setLoading(true);
    try {
      if (mode === 'login') {
        const user = await loginUser(trimmedEmail, password);
        onAuthenticated(user);
      } else {
        const user = await signupUser({
          fullName: trimmedName,
          email: trimmedEmail,
          password,
          phoneLast4: trimmedPhone || '3092',
          language,
        });
        onAuthenticated(user);
      }
    } catch (err) {
      showFormError(err instanceof Error ? err.message : 'Unable to authenticate.');
    } finally {
      setLoading(false);
    }
  }

  async function handleDemoLogin() {
    setError(null);
    setLoading(true);
    try {
      const user = await loginDemoElder();
      onAuthenticated(user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not open demo account.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#F6F8F7] text-[#0B2B26] flex flex-col">
      {/* Clean 3-Zone Top Bar */}
      <header className="w-full border-b border-[#E2E8E5] bg-white">
        <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          <div className="text-xl font-extrabold tracking-tight text-[#0B2B26] font-display whitespace-nowrap shrink-0">
            SwaraUPI
          </div>

          <div className="hidden md:flex items-center gap-2 text-sm text-[#4A5D58] whitespace-nowrap">
            <span>Voice-First UPI Guide</span>
            <span aria-hidden="true">·</span>
            <span>8 Indian Languages</span>
            <span aria-hidden="true">·</span>
            <span>AES-256-GCM Vault</span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <label htmlFor="auth-language-select" className="sr-only">
              Select Language
            </label>
            <select
              id="auth-language-select"
              value={language}
              onChange={(e) => setLanguage(e.target.value as LanguageCode)}
              className="min-h-[44px] px-3.5 py-2 rounded-xl border border-[#DDE5E1] bg-[#F6F8F7] text-sm sm:text-base font-semibold text-[#0B2B26] cursor-pointer"
            >
              {LANGUAGE_OPTIONS.map((opt) => (
                <option key={opt.code} value={opt.code}>
                  {opt.nativeLabel} ({opt.englishName})
                </option>
              ))}
            </select>
          </div>
        </div>
      </header>

      {/* Main Split Content */}
      <main className="flex-1 max-w-[1400px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 lg:py-12 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
        {/* Left Editorial Panel */}
        <section className="lg:col-span-7 flex flex-col justify-between gap-6">
          <div className="space-y-4">
            <p className="text-sm font-semibold text-[#0D7A5F] tracking-wide">
              UPI Voice Assistant · Senior Banking Practice
            </p>
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold text-[#0B2B26] leading-tight text-balance">
              {copy.headline}
            </h1>
            <p className="text-lg text-[#4A5D58] leading-relaxed max-w-2xl">
              {copy.subhead}
            </p>
            <div className="pt-2">
              <button
                type="button"
                onClick={() => speakGuidance(copy.introAudio, language, 'slow')}
                className="inline-flex items-center gap-3 min-h-[48px] px-5 py-3 rounded-xl bg-emerald-50 border border-emerald-200 text-[#0B2B26] font-semibold text-base hover:bg-emerald-100 transition-colors cursor-pointer"
              >
                <Volume2 className="w-5 h-5 text-[#0D7A5F] shrink-0" />
                <span>{copy.listenIntro}</span>
              </button>
            </div>
          </div>

          <div className="relative overflow-hidden rounded-2xl border border-[#E2E8E5] bg-[#0B2B26] min-h-[280px] lg:min-h-[340px] flex-1">
            {!imgFailed ? (
              <img
                src={elderVoiceGuidanceImg}
                alt="Elderly couple comfortably using voice-guided UPI payment interface on a smartphone at home"
                referrerPolicy="no-referrer"
                onError={() => setImgFailed(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full bg-gradient-to-br from-[#0B2B26] to-[#13463D] flex flex-col items-center justify-center p-8 text-white text-center">
                <Mic className="w-12 h-12 text-emerald-300 mb-3" />
                <p className="text-xl font-semibold">Voice-First Digital Payment Guidance</p>
              </div>
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-[#061A17]/90 via-[#061A17]/35 to-transparent flex items-end p-6">
              <div className="text-white space-y-1 max-w-xl">
                <p className="text-sm font-medium text-emerald-200">
                  Designed for Confidence &amp; Clarity
                </p>
                <p className="text-base sm:text-lg font-semibold leading-snug">
                  Guided voice confirmation reads back recipient name and rupee amount aloud before any action.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Right Login / Sign Up Card */}
        <section className="lg:col-span-5 flex flex-col justify-between bg-white border border-[#E2E8E5] rounded-2xl p-6 sm:p-8 shadow-sm">
          <div className="space-y-6">
            {/* Segmented Switcher */}
            <div className="grid grid-cols-2 gap-1.5 p-1 bg-[#F2F6F4] rounded-xl" role="tablist">
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'login'}
                onClick={() => {
                  setMode('login');
                  setError(null);
                }}
                className={`min-h-[46px] rounded-lg text-base font-bold transition-colors cursor-pointer whitespace-nowrap ${
                  mode === 'login'
                    ? 'bg-white text-[#0B2B26] shadow-sm'
                    : 'text-[#4A5D58] hover:text-[#0B2B26]'
                }`}
              >
                {copy.signInTab}
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'signup'}
                onClick={() => {
                  setMode('signup');
                  setError(null);
                }}
                className={`min-h-[46px] rounded-lg text-base font-bold transition-colors cursor-pointer whitespace-nowrap ${
                  mode === 'signup'
                    ? 'bg-white text-[#0B2B26] shadow-sm'
                    : 'text-[#4A5D58] hover:text-[#0B2B26]'
                }`}
              >
                {copy.signUpTab}
              </button>
            </div>

            {/* 1-Click Demo Button */}
            <div className="pb-5 border-b border-[#E2E8E5]">
              <button
                type="button"
                disabled={loading}
                onClick={handleDemoLogin}
                className="w-full min-h-[52px] px-5 py-3 rounded-xl bg-[#0B2B26] hover:bg-[#13463D] text-white font-bold text-base transition-colors flex items-center justify-center gap-3 cursor-pointer disabled:opacity-60"
              >
                <UserCheck className="w-5 h-5 text-emerald-300 shrink-0" />
                <span className="truncate">{copy.demoButton}</span>
              </button>
            </div>

            {error && (
              <div
                ref={errorBoxRef}
                role="alert"
                className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-900 text-base font-medium space-y-2"
              >
                <p>{error}</p>
                {mode === 'signup' && error.toLowerCase().includes('already exists') && (
                  <button
                    type="button"
                    onClick={() => {
                      setMode('login');
                      setError(null);
                    }}
                    className="min-h-[40px] px-3.5 py-1.5 rounded-lg bg-white hover:bg-red-100 border border-red-300 text-red-950 font-semibold text-sm cursor-pointer transition-colors"
                  >
                    Switch to {copy.signInTab} with this email
                  </button>
                )}
              </div>
            )}

            <form noValidate onSubmit={handleSubmit} className="space-y-4">
              {mode === 'signup' && (
                <div>
                  <label
                    htmlFor="auth-fullname"
                    className="block text-sm font-semibold text-[#0B2B26] mb-1.5"
                  >
                    {copy.fullNameLabel}
                  </label>
                  <input
                    id="auth-fullname"
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g., Shanthamma Kulkarni"
                    className="w-full min-h-[50px] px-4 rounded-xl border border-[#D4DFDA] bg-white text-base text-[#0B2B26] placeholder:text-[#7A8C87] focus:border-[#0D7A5F]"
                  />
                </div>
              )}

              <div>
                <label
                  htmlFor="auth-email"
                  className="block text-sm font-semibold text-[#0B2B26] mb-1.5"
                >
                  {copy.emailLabel}
                </label>
                <input
                  id="auth-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="mahantesh.rao@example.in"
                  className="w-full min-h-[50px] px-4 rounded-xl border border-[#D4DFDA] bg-white text-base text-[#0B2B26] placeholder:text-[#7A8C87] focus:border-[#0D7A5F]"
                />
              </div>

              {mode === 'signup' && (
                <div>
                  <label
                    htmlFor="auth-phone"
                    className="block text-sm font-semibold text-[#0B2B26] mb-1.5"
                  >
                    {copy.phoneLabel}
                  </label>
                  <input
                    id="auth-phone"
                    type="text"
                    inputMode="numeric"
                    maxLength={4}
                    value={phoneLast4}
                    onChange={(e) => setPhoneLast4(e.target.value.replace(/\D/g, '').slice(0, 4))}
                    placeholder="4821"
                    className="w-full min-h-[50px] px-4 rounded-xl border border-[#D4DFDA] bg-white text-base font-mono tabular-nums text-[#0B2B26] placeholder:text-[#7A8C87] focus:border-[#0D7A5F]"
                  />
                </div>
              )}

              <div>
                <label
                  htmlFor="auth-password"
                  className="block text-sm font-semibold text-[#0B2B26] mb-1.5"
                >
                  {copy.passwordLabel}
                </label>
                <div className="relative">
                  <input
                    id="auth-password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full min-h-[50px] pl-4 pr-14 rounded-xl border border-[#D4DFDA] bg-white text-base text-[#0B2B26] placeholder:text-[#7A8C87] focus:border-[#0D7A5F]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-1.5 top-1/2 -translate-y-1/2 min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg text-[#4A5D58] hover:bg-[#F2F6F4] cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full min-h-[54px] px-6 py-3.5 rounded-xl bg-[#0D7A5F] hover:bg-[#0A624C] text-white font-bold text-base transition-colors flex items-center justify-center gap-3 cursor-pointer disabled:opacity-60"
              >
                <span>{loading ? 'Please wait...' : mode === 'login' ? copy.signInSubmit : copy.signUpSubmit}</span>
                <ArrowRight className="w-5 h-5 shrink-0" />
              </button>
            </form>
          </div>

          <div className="mt-6 pt-5 border-t border-[#E2E8E5] flex items-start gap-3 text-sm text-[#4A5D58]">
            <ShieldCheck className="w-5 h-5 text-[#0D7A5F] shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-[#0B2B26] flex items-center gap-1.5">
                <Lock className="w-4 h-4 text-[#0D7A5F] shrink-0" />
                <span>{copy.privacyTitle}</span>
              </p>
              <p className="mt-1 leading-relaxed">{copy.privacyDesc}</p>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
