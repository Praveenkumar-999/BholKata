import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FlowField } from '../components/FlowField';
import { getTranslations } from '../i18n';
import { speakText } from '../services/speech';
import { useAppStore } from '../store/useAppStore';

export default function AuthPage() {
  const navigate = useNavigate();
  const { settings, signInWithPin, signUpShop, quickDemoSignIn, cycleLanguage } = useAppStore();
  const t = getTranslations(settings.language);

  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [phone, setPhone] = useState(settings.ownerPhone || '+91 98482 55667');
  const [pin, setPin] = useState('');
  const [ownerName, setOwnerName] = useState('');
  const [shopName, setShopName] = useState('');
  const [ownerUpdateEnabled, setOwnerUpdateEnabled] = useState(true);
  const [error, setError] = useState('');

  const speakGuide = () => {
    const msg =
      mode === 'signin'
        ? settings.language === 'te'
          ? 'మీ ఫోన్ నంబర్ మరియు 4 అంకెల పిన్ నమోదు చేయండి. లేదా డెమో బటన్ నొక్కండి.'
          : settings.language === 'hi'
            ? 'अपना फ़ोन नंबर और 4 अंकों का पिन डालें, या डेमो बटन दबाएँ।'
            : 'Enter your phone number and 4 digit PIN, or tap Quick Demo.'
        : settings.language === 'te'
          ? 'మీ పేరు, దుకాణం పేరు, వాట్సాప్ నంబర్ మరియు పిన్ నమోదు చేయండి.'
          : settings.language === 'hi'
            ? 'अपना नाम, दुकान का नाम, व्हाट्सऐप नंबर और पिन भरें।'
            : 'Enter your name, shop name, WhatsApp number, and 4 digit PIN.';
    speakText(msg, settings.language, settings.voiceSpeed);
  };

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const ok = await signInWithPin(phone, pin || '1234');
    if (ok) {
      navigate('/', { replace: true });
    } else {
      setError('Wrong phone or 4-digit PIN (Demo PIN: 1234)');
    }
  };

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!phone.trim() || pin.trim().length < 4) {
      setError('Please enter phone number and 4-digit PIN');
      return;
    }
    await signUpShop({
      ownerName: ownerName || 'Ramesh',
      shopName: shopName || 'My Kirana Shop',
      ownerPhone: phone,
      pin,
      ownerUpdateEnabled,
    });
    navigate('/', { replace: true });
  };

  return (
    <div className="min-h-screen w-full bg-surface ledger-paper flex items-center justify-center md:py-10 px-page-margin py-gutter-lg">
      <div className="w-full max-w-md md:max-w-lg bg-surface-container rounded-xl shadow-[0_12px_36px_rgba(31,41,55,0.10)] p-gutter-lg md:p-gutter-xl flex flex-col gap-gutter-lg">
        {/* Top Brand + Voice Help + Language */}
        <header className="flex items-center justify-between gap-gutter-sm">
          <div className="flex items-center gap-gutter-sm">
            <div className="w-11 h-11 rounded-full bg-primary flex items-center justify-center text-on-primary shadow">
              <span className="material-symbols-outlined text-[24px]" aria-hidden="true">
                menu_book
              </span>
            </div>
            <div>
              <h1 className="font-headline text-headline-md text-on-surface leading-tight">BolKhata</h1>
              <p className="font-label text-[12px] text-on-surface-variant">Voice Khata · సులభమైన ఖాతా</p>
            </div>
          </div>

          <div className="flex items-center gap-gutter-xs">
            <button
              type="button"
              onClick={speakGuide}
              aria-label="Listen to instructions"
              className="inline-flex items-center justify-center w-11 h-11 rounded-full bg-accent-container text-on-accent-container hover:opacity-90"
            >
              <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
                volume_up
              </span>
            </button>
            <button
              type="button"
              onClick={() => void cycleLanguage()}
              aria-label="Switch language"
              className="inline-flex items-center gap-1 px-gutter-sm py-2 rounded-full bg-surface-container-low text-on-surface font-label text-label-md"
            >
              <span className="material-symbols-outlined text-[18px] text-primary" aria-hidden="true">
                translate
              </span>
              <span>{t.langName}</span>
            </button>
          </div>
        </header>

        {/* Visual Mode Tabs: Sign In / Sign Up */}
        <div className="grid grid-cols-2 gap-gutter-sm bg-surface-container-low p-1.5 rounded-lg" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'signin'}
            onClick={() => {
              setMode('signin');
              setError('');
            }}
            className={`min-h-[56px] rounded-sm inline-flex items-center justify-center gap-gutter-xs font-label text-label-lg transition-colors ${
              mode === 'signin' ? 'bg-primary text-on-primary shadow' : 'text-on-surface-variant'
            }`}
          >
            <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
              login
            </span>
            <span>Sign In</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={mode === 'signup'}
            onClick={() => {
              setMode('signup');
              setError('');
            }}
            className={`min-h-[56px] rounded-sm inline-flex items-center justify-center gap-gutter-xs font-label text-label-lg transition-colors ${
              mode === 'signup' ? 'bg-primary text-on-primary shadow' : 'text-on-surface-variant'
            }`}
          >
            <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
              person_add
            </span>
            <span>Sign Up</span>
          </button>
        </div>

        {error && (
          <div role="alert" className="bg-error-container text-on-error-container rounded-lg p-gutter-md flex items-center gap-gutter-sm">
            <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
              error
            </span>
            <span className="font-label text-label-md">{error}</span>
          </div>
        )}

        {mode === 'signin' ? (
          <form onSubmit={(e) => void handleSignIn(e)} className="flex flex-col gap-gutter-md">
            <label className="flex flex-col gap-1">
              <span className="inline-flex items-center gap-1.5 font-label text-label-md text-on-surface">
                <span className="material-symbols-outlined text-[20px] text-primary" aria-hidden="true">
                  call
                </span>
                Phone Number (ఫోన్ నంబర్)
              </span>
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91 98482 55667"
                className="w-full rounded-sm border border-outline-variant bg-surface px-gutter-md py-3.5 text-body-lg text-on-surface"
              />
            </label>

            <label className="flex flex-col gap-1">
              <span className="inline-flex items-center gap-1.5 font-label text-label-md text-on-surface">
                <span className="material-symbols-outlined text-[20px] text-primary" aria-hidden="true">
                  lock
                </span>
                4-Digit PIN (పిన్ · Default: 1234)
              </span>
              <input
                type="password"
                inputMode="numeric"
                maxLength={4}
                value={pin}
                onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
                placeholder="1 2 3 4"
                className="w-full rounded-sm border border-outline-variant bg-surface px-gutter-md py-3.5 text-headline-md tracking-[0.4em] text-center text-on-surface"
              />
            </label>

            <button
              type="submit"
              className="w-full min-h-[60px] rounded-lg bg-primary text-on-primary font-title text-title-md shadow-[0_8px_20px_rgba(20,83,45,0.24)] inline-flex items-center justify-center gap-gutter-sm hover:opacity-95 active:scale-[0.98]"
            >
              <span className="material-symbols-outlined text-[24px]" aria-hidden="true">
                storefront
              </span>
              <span>Open My Shop</span>
            </button>
          </form>
        ) : (
          <form onSubmit={(e) => void handleSignUp(e)} className="flex flex-col gap-gutter-md">
            <label className="flex flex-col gap-1">
              <span className="inline-flex items-center gap-1.5 font-label text-label-md text-on-surface">
                <span className="material-symbols-outlined text-[20px] text-primary" aria-hidden="true">
                  person
                </span>
                Your Name (మీ పేరు)
              </span>
              <FlowField value={ownerName} onChange={setOwnerName} placeholder="e.g. Ramesh" />
            </label>

            <label className="flex flex-col gap-1">
              <span className="inline-flex items-center gap-1.5 font-label text-label-md text-on-surface">
                <span className="material-symbols-outlined text-[20px] text-primary" aria-hidden="true">
                  storefront
                </span>
                Shop Name (దుకాణం పేరు)
              </span>
              <FlowField value={shopName} onChange={setShopName} placeholder="e.g. Sri Lakshmi Kirana" />
            </label>

            <label className="flex flex-col gap-1">
              <span className="inline-flex items-center gap-1.5 font-label text-label-md text-on-surface">
                <span className="material-symbols-outlined text-[20px] text-primary" aria-hidden="true">
                  chat
                </span>
                Owner WhatsApp Number (వాట్సాప్ నంబర్)
              </span>
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91 98482 55667"
                className="w-full rounded-sm border border-outline-variant bg-surface px-gutter-md py-3.5 text-body-lg text-on-surface"
              />
            </label>

            <label className="flex flex-col gap-1">
              <span className="inline-flex items-center gap-1.5 font-label text-label-md text-on-surface">
                <span className="material-symbols-outlined text-[20px] text-primary" aria-hidden="true">
                  lock
                </span>
                Create 4-Digit PIN (పిన్ సెట్ చేయండి)
              </span>
              <input
                type="password"
                inputMode="numeric"
                required
                maxLength={4}
                value={pin}
                onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
                placeholder="1 2 3 4"
                className="w-full rounded-sm border border-outline-variant bg-surface px-gutter-md py-3.5 text-headline-md tracking-[0.4em] text-center text-on-surface"
              />
            </label>

            <label className="flex items-center justify-between gap-gutter-sm bg-primary-container/50 rounded-lg p-gutter-md cursor-pointer">
              <div className="flex items-center gap-gutter-sm">
                <span className="material-symbols-outlined text-[24px] text-primary" aria-hidden="true">
                  notifications_active
                </span>
                <div>
                  <span className="font-label text-label-md text-on-surface block">Daily WhatsApp Updates</span>
                  <span className="text-[12px] text-on-surface-variant">Get daily shop totals on WhatsApp</span>
                </div>
              </div>
              <input
                type="checkbox"
                checked={ownerUpdateEnabled}
                onChange={(e) => setOwnerUpdateEnabled(e.target.checked)}
                className="w-6 h-6 rounded text-primary focus:ring-primary"
              />
            </label>

            <button
              type="submit"
              className="w-full min-h-[60px] rounded-lg bg-primary text-on-primary font-title text-title-md shadow-[0_8px_20px_rgba(20,83,45,0.24)] inline-flex items-center justify-center gap-gutter-sm hover:opacity-95 active:scale-[0.98]"
            >
              <span className="material-symbols-outlined text-[24px]" aria-hidden="true">
                check_circle
              </span>
              <span>Create Shop Account</span>
            </button>
          </form>
        )}

        {/* Quick 1-Tap Entry for Low-Literacy / Demo Use */}
        <div className="border-t border-outline-variant pt-gutter-md flex flex-col gap-gutter-sm">
          <button
            type="button"
            onClick={() => {
              void quickDemoSignIn().then(() => navigate('/', { replace: true }));
            }}
            className="w-full min-h-[56px] rounded-lg bg-accent-container text-on-accent-container font-label text-label-lg inline-flex items-center justify-center gap-gutter-sm hover:opacity-90"
          >
            <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
              bolt
            </span>
            <span>Quick Enter ({settings.shopName})</span>
          </button>
        </div>
      </div>
    </div>
  );
}
