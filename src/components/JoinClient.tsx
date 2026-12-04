'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { LANGS } from '@/lib/i18n/translations';
import { APP_TEXT } from '@/lib/i18n/app';
import { useLang } from '@/lib/i18n/useLang';

export default function JoinClient() {
  const { lang, setLang, isRTL } = useLang();
  const a = APP_TEXT[lang];
  const [token, setToken] = useState('');
  const [info, setInfo] = useState<{ organizationName: string; role: string } | null | undefined>(undefined);
  const [needAccount, setNeedAccount] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const t = new URLSearchParams(window.location.search).get('t') ?? '';
    setToken(t);
    fetch(`/api/invites/info?t=${encodeURIComponent(t)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then(setInfo)
      .catch(() => setInfo(null));
  }, []);

  async function accept() {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch('/api/invites/accept', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ token }) });
      if (res.status === 401) return setNeedAccount(true);
      if (!res.ok) {
        const code = ((await res.json().catch(() => null)) as { code?: string } | null)?.code ?? 'generic';
        return setError(a.errors[code] ?? a.errors.generic);
      }
      window.location.assign('/');
    } finally {
      setBusy(false);
    }
  }

  const next = encodeURIComponent(`/join?t=${token}`);
  const btn = 'block w-full text-center px-3 py-2 rounded-lg bg-gradient-to-r from-blue-600 to-violet-600 text-white text-sm font-semibold cursor-pointer';
  return (
    <div className="min-h-screen bg-[#06070B] text-zinc-200 flex items-center justify-center px-4">
      <div dir={isRTL ? 'rtl' : 'ltr'} className="w-full max-w-sm rounded-2xl bg-[#0B0D14]/90 border border-white/10 p-8 space-y-4">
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
        {info === undefined && <p className="text-xs text-zinc-500">...</p>}
        {info === null && <p className="text-sm text-rose-400">{a.joinInvalid}</p>}
        {info && (
          <>
            <h1 className="text-lg font-semibold text-white">{a.joinTitle}</h1>
            <p className="text-sm text-zinc-300">{a.joinBody.replace('{org}', info.organizationName).replace('{role}', a.roles[info.role] ?? info.role)}</p>
            {error && <p role="alert" className="text-xs text-rose-400 font-mono">{error}</p>}
            {needAccount ? (
              <div className="space-y-2">
                <p className="text-xs text-zinc-400">{a.joinNeedAccount}</p>
                <Link href={`/signup?invite=${encodeURIComponent(token)}`} className={btn}>{a.joinSignup}</Link>
                <Link href={`/login?next=${next}`} className="block text-center text-xs text-blue-400 hover:underline">{a.joinSignin}</Link>
              </div>
            ) : (
              <button onClick={accept} disabled={busy} className={`${btn} disabled:opacity-60`}>{a.joinAccept}</button>
            )}
          </>
        )}
      </div>
    </div>
  );
}
