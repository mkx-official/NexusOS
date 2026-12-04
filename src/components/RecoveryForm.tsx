'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { LANGS } from '@/lib/i18n/translations';
import { APP_TEXT } from '@/lib/i18n/app';
import { useLang } from '@/lib/i18n/useLang';

const INPUT = 'mt-1 w-full px-3 py-2 rounded-lg bg-black/40 border border-white/10 text-sm text-white focus:outline-none focus:border-blue-500/50';

export default function RecoveryForm({ mode }: { mode: 'forgot' | 'reset' }) {
  const { lang, setLang, isRTL } = useLang();
  const a = APP_TEXT[lang];
  const [value, setValue] = useState('');
  const [token, setToken] = useState('');
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [enabled, setEnabled] = useState<boolean | null>(null);

  useEffect(() => {
    setToken(new URLSearchParams(window.location.search).get('t') ?? '');
    fetch('/api/features').then((r) => r.json()).then((f: { email: boolean }) => setEnabled(f.email)).catch(() => setEnabled(false));
  }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    try {
      const res = await fetch(mode === 'forgot' ? '/api/auth/forgot' : '/api/auth/reset', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(mode === 'forgot' ? { email: value } : { token, password: value }),
      });
      if (res.ok) return setMsg({ ok: true, text: mode === 'forgot' ? a.forgotSent : a.resetDone });
      const code = ((await res.json().catch(() => null)) as { code?: string } | null)?.code ?? 'generic';
      setMsg({ ok: false, text: code === 'invalid_token' ? a.resetInvalid : (a.errors[code] ?? a.errors.generic) });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#06070B] text-zinc-200 flex items-center justify-center px-4">
      <form onSubmit={submit} dir={isRTL ? 'rtl' : 'ltr'} className="w-full max-w-sm rounded-2xl bg-[#0B0D14]/90 border border-white/10 p-8 space-y-4">
        <div dir="ltr" className="flex items-center justify-between">
          <span className="font-bold text-white">NEXUS<span className="text-blue-400 font-normal">//OS</span></span>
          <div className="flex gap-1">
            {LANGS.map((item) => (
              <button key={item.code} type="button" onClick={() => setLang(item.code)} className={`px-2 py-0.5 rounded text-[10px] font-mono cursor-pointer border ${lang === item.code ? 'border-blue-400/40 text-blue-300 bg-blue-500/10' : 'border-white/10 text-zinc-500'}`}>
                {item.label}
              </button>
            ))}
          </div>
        </div>
        <h1 className="text-lg font-semibold text-white">{mode === 'forgot' ? a.forgotTitle : a.resetTitle}</h1>
        {enabled === false ? (
          <p className="text-xs text-amber-400">{a.noEmailNote}</p>
        ) : (
          <>
            {mode === 'forgot' && <p className="text-xs text-zinc-400">{a.forgotBody}</p>}
            <label className="block text-xs font-mono uppercase tracking-wider text-zinc-400">
              {mode === 'forgot' ? a.fEmail : a.resetNewPw}
              <input
                type={mode === 'forgot' ? 'email' : 'password'}
                required
                dir="ltr"
                autoCapitalize="off"
                autoCorrect="off"
                spellCheck={false}
                autoComplete={mode === 'forgot' ? 'username' : 'new-password'}
                value={value}
                onChange={(e) => setValue(e.target.value)}
                className={INPUT}
              />
            </label>
            {mode === 'reset' && <p className="text-[11px] text-zinc-500">{a.passwordHint}</p>}
            {msg && <p role="alert" className={`text-xs font-mono ${msg.ok ? 'text-emerald-400' : 'text-rose-400'}`}>{msg.text}</p>}
            <button type="submit" disabled={busy} className="w-full px-3 py-2 rounded-lg bg-gradient-to-r from-blue-600 to-violet-600 text-white text-sm font-semibold disabled:opacity-60 cursor-pointer">
              {mode === 'forgot' ? a.forgotSend : a.resetSave}
            </button>
          </>
        )}
        <Link href="/login" className="block text-xs text-blue-400 hover:underline">{a.backToLogin}</Link>
      </form>
    </div>
  );
}
