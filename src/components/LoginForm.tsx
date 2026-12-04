'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { LANGS, type Lang } from '@/lib/i18n/translations';
import { APP_TEXT } from '@/lib/i18n/app';

const LOGIN_TEXT: Record<Lang, { show: string; hide: string }> = {
  en: { show: 'Show password', hide: 'Hide password' },
  ar: { show: 'إظهار كلمة المرور', hide: 'إخفاء كلمة المرور' },
  de: { show: 'Passwort anzeigen', hide: 'Passwort verbergen' },
};

export default function LoginForm() {
  const [email, setEmail] = useState('admin@nexus.demo');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [lang, setLang] = useState<Lang>('en');
  const [emailOn, setEmailOn] = useState(false);
  const [verified, setVerified] = useState<string | null>(null);
  const [showPw, setShowPw] = useState(false);
  const isRTL = lang === 'ar';
  const lt = LOGIN_TEXT[lang];

  useEffect(() => {
    setVerified(new URLSearchParams(window.location.search).get('verified'));
    fetch('/api/features').then((r) => r.json()).then((f: { email: boolean }) => setEmailOn(f.email)).catch(() => undefined);
  }, []);

  useEffect(() => {
    const fromUrl = new URLSearchParams(window.location.search).get('lang');
    const stored = fromUrl ?? window.localStorage.getItem('nx_lang');
    if (stored === 'en' || stored === 'ar' || stored === 'de') setLang(stored);
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = isRTL ? 'rtl' : 'ltr';
    window.localStorage.setItem('nx_lang', lang);
  }, [lang, isRTL]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: email.trim(), password: password.trim() }),
    });
    setBusy(false);
    if (!res.ok) {
      const err = (await res.json().catch(() => null)) as { error?: string; code?: string } | null;
      setError(err?.code === 'unverified' ? APP_TEXT[lang].errors.unverified : (err?.error ?? 'Sign-in failed'));
      return;
    }
    const next = new URLSearchParams(window.location.search).get('next') ?? '';
    // Only follow an invite-join path, never an arbitrary URL.
    window.location.assign(/^\/join\?t=[A-Za-z0-9_.-]+$/.test(next) ? next : '/');
  }

  return (
    <div className="min-h-screen bg-[#06070B] text-zinc-200 flex items-center justify-center px-4 relative overflow-hidden">
      <div className="pointer-events-none fixed inset-0 bg-[linear-gradient(to_right,#ffffff06_1px,transparent_1px),linear-gradient(to_bottom,#ffffff06_1px,transparent_1px)] bg-[size:48px_48px]" />
      <div className="pointer-events-none fixed top-[-18%] left-1/2 -translate-x-1/2 w-[900px] h-[380px] rounded-full bg-gradient-to-r from-blue-600/15 via-violet-600/15 to-cyan-500/10 blur-[130px]" />
      <form
        onSubmit={submit}
        dir={isRTL ? 'rtl' : 'ltr'}
        className="relative z-10 w-full max-w-sm rounded-2xl bg-[#0B0D14]/90 border border-white/10 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] p-8 backdrop-blur-xl space-y-4"
      >
        <div dir="ltr" className="flex items-center gap-2.5 mb-2">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-500 to-violet-600 p-[1px] shadow-[0_0_20px_rgba(37,99,235,0.4)]">
            <div className="w-full h-full bg-[#090B12] rounded-[7px] flex items-center justify-center">
              <div className="w-3 h-3 rotate-45 bg-gradient-to-tr from-blue-400 to-violet-400" />
            </div>
          </div>
          <span className="font-bold tracking-tight text-white text-base">
            NEXUS<span className="text-blue-400 font-normal">//OS</span>
          </span>
        </div>
        <div dir="ltr" aria-label="Language Switcher" className="flex gap-1 justify-end">
          {LANGS.map((item) => (
            <button
              key={item.code}
              type="button"
              onClick={() => setLang(item.code)}
              className={`px-2 py-0.5 rounded text-[10px] font-mono cursor-pointer border ${lang === item.code ? 'border-blue-400/40 text-blue-300 bg-blue-500/10' : 'border-white/10 text-zinc-500'}`}
            >
              {item.label}
            </button>
          ))}
        </div>
        <label className="block text-xs font-mono uppercase tracking-wider text-zinc-400">
          Email
          <input
            type="email"
            dir="ltr"
            autoCapitalize="off"
            autoCorrect="off"
            spellCheck={false}
            autoComplete="username"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="mt-1 w-full px-3 py-2 rounded-lg bg-black/40 border border-white/10 text-sm text-white focus:outline-none focus:border-blue-500/50"
          />
        </label>
        <label className="block text-xs font-mono uppercase tracking-wider text-zinc-400">
          Password
          <div className="relative mt-1">
            <input
              type={showPw ? 'text' : 'password'}
              dir="ltr"
              autoCapitalize="off"
              autoCorrect="off"
              spellCheck={false}
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full ps-3 pe-20 py-2 rounded-lg bg-black/40 border border-white/10 text-sm text-white focus:outline-none focus:border-blue-500/50"
            />
            <button
              type="button"
              onClick={() => setShowPw((v) => !v)}
              aria-pressed={showPw}
              aria-label={showPw ? lt.hide : lt.show}
              className="absolute inset-y-0 end-2 my-auto h-6 px-1.5 text-[10px] normal-case tracking-normal text-zinc-400 hover:text-white cursor-pointer"
            >
              {showPw ? lt.hide : lt.show}
            </button>
          </div>
        </label>
        {verified && <p className={`text-xs font-mono ${verified === '1' ? 'text-emerald-400' : 'text-rose-400'}`}>{verified === '1' ? APP_TEXT[lang].verifiedOk : APP_TEXT[lang].verifiedBad}</p>}
        {error && <p className="text-xs text-rose-400 font-mono">{error}</p>}
        <button
          type="submit"
          disabled={busy}
          className="w-full px-3 py-2 rounded-lg bg-gradient-to-r from-blue-600 to-violet-600 text-white text-sm font-semibold shadow-[0_0_15px_rgba(37,99,235,0.45)] disabled:opacity-60 cursor-pointer"
        >
          {busy ? '...' : 'Sign in'}
        </button>
        {emailOn && (
          <Link href="/forgot" className="block text-xs text-blue-400 hover:underline">{APP_TEXT[lang].forgotLink}</Link>
        )}
        <p className="text-xs text-zinc-400">
          {APP_TEXT[lang].noAccount}{' '}
          <Link href="/signup" className="text-blue-400 hover:underline">
            {APP_TEXT[lang].createOne}
          </Link>
        </p>
        <p className="text-[11px] text-zinc-500 font-mono" dir="ltr">Demo: admin@nexus.demo / NexusDemo#2026</p>
      </form>
    </div>
  );
}
