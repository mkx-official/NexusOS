'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { LANGS } from '@/lib/i18n/translations';
import { APP_TEXT } from '@/lib/i18n/app';
import { useLang } from '@/lib/i18n/useLang';

const INPUT =
  'mt-1 w-full px-3 py-2 rounded-lg bg-black/40 border border-white/10 text-sm text-white focus:outline-none focus:border-blue-500/50';
const LABEL = 'block text-xs font-mono uppercase tracking-wider text-zinc-400';

export default function SignupForm() {
  const { lang, setLang, isRTL } = useLang();
  const a = APP_TEXT[lang];
  const [name, setName] = useState('');
  const [orgName, setOrgName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [checkInbox, setCheckInbox] = useState(false);
  const [busy, setBusy] = useState(false);
  const [invite, setInvite] = useState('');
  const [inviteInfo, setInviteInfo] = useState<{ organizationName: string; role: string } | null>(null);

  useEffect(() => {
    const t = new URLSearchParams(window.location.search).get('invite') ?? '';
    if (!t) return;
    setInvite(t);
    fetch(`/api/invites/info?t=${encodeURIComponent(t)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then(setInviteInfo)
      .catch(() => setInviteInfo(null));
  }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch('/api/auth/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, orgName, email, password, invite: invite || undefined }),
      });
      if (!res.ok) {
        const code = ((await res.json().catch(() => null)) as { code?: string } | null)?.code ?? 'generic';
        setError(a.errors[code] ?? a.errors.generic);
        return;
      }
      if (((await res.json().catch(() => null)) as { verify?: boolean } | null)?.verify) return setCheckInbox(true);
      // Hard navigation: avoids a stale client router cache from before the session existed.
      window.location.assign('/');
    } catch {
      setError(a.errors.generic);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#06070B] text-zinc-200 flex items-center justify-center px-4 py-10 relative overflow-hidden">
      <div className="pointer-events-none fixed inset-0 bg-[linear-gradient(to_right,#ffffff06_1px,transparent_1px),linear-gradient(to_bottom,#ffffff06_1px,transparent_1px)] bg-[size:48px_48px]" />
      <div className="pointer-events-none fixed top-[-18%] left-1/2 -translate-x-1/2 w-[900px] h-[380px] rounded-full bg-gradient-to-r from-blue-600/15 via-violet-600/15 to-cyan-500/10 blur-[130px]" />
      <form
        onSubmit={submit}
        dir={isRTL ? 'rtl' : 'ltr'}
        className="relative z-10 w-full max-w-md rounded-2xl bg-[#0B0D14]/90 border border-white/10 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] p-8 backdrop-blur-xl space-y-4"
      >
        <div dir="ltr" className="flex items-center justify-between">
          <span className="font-bold tracking-tight text-white text-base">
            NEXUS<span className="text-blue-400 font-normal">//OS</span>
          </span>
          <div aria-label="Language Switcher" className="flex gap-1">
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
        </div>
        <div>
          <h1 className="text-lg font-semibold text-white">{a.signupTitle}</h1>
          <p className="text-xs text-zinc-400 mt-1">{a.signupSub}</p>
        </div>
        <label className={LABEL}>
          {a.fName}
          <input type="text" required maxLength={80} autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} className={INPUT} />
        </label>
        {inviteInfo ? (
          <p className="text-xs text-blue-300">{a.signupJoining.replace('{org}', inviteInfo.organizationName).replace('{role}', a.roles[inviteInfo.role] ?? inviteInfo.role)}</p>
        ) : (
          <label className={LABEL}>
            {a.fOrg}
            <input type="text" required maxLength={80} value={orgName} onChange={(e) => setOrgName(e.target.value)} className={INPUT} />
          </label>
        )}
        <label className={LABEL}>
          {a.fEmail}
          <input
            type="email"
            required
            dir="ltr"
            autoCapitalize="off"
            autoCorrect="off"
            spellCheck={false}
            autoComplete="username"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className={INPUT}
          />
        </label>
        <label className={LABEL}>
          {a.fPassword}
          <div className="relative mt-1">
            <input
              type={showPw ? 'text' : 'password'}
              required
              dir="ltr"
              autoCapitalize="off"
              autoCorrect="off"
              spellCheck={false}
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full ps-3 pe-20 py-2 rounded-lg bg-black/40 border border-white/10 text-sm text-white focus:outline-none focus:border-blue-500/50"
            />
            <button
              type="button"
              onClick={() => setShowPw((v) => !v)}
              aria-pressed={showPw}
              aria-label={showPw ? a.hide : a.show}
              className="absolute inset-y-0 end-2 my-auto h-6 px-1.5 text-[10px] normal-case tracking-normal text-zinc-400 hover:text-white cursor-pointer"
            >
              {showPw ? a.hide : a.show}
            </button>
          </div>
          <span className="block mt-1 text-[11px] normal-case tracking-normal text-zinc-500">{a.passwordHint}</span>
        </label>
        {checkInbox && <p role="status" className="text-xs text-emerald-400 font-mono">{a.verifyCheck}</p>}
        {error && <p role="alert" className="text-xs text-rose-400 font-mono">{error}</p>}
        <button
          type="submit"
          disabled={busy}
          className="w-full px-3 py-2 rounded-lg bg-gradient-to-r from-blue-600 to-violet-600 text-white text-sm font-semibold shadow-[0_0_15px_rgba(37,99,235,0.45)] disabled:opacity-60 cursor-pointer"
        >
          {busy ? a.creating : a.createAccount}
        </button>
        <div className="rounded-lg border border-amber-500/20 bg-amber-500/5 p-3">
          <div className="text-[11px] font-mono uppercase text-amber-400 mb-1">{a.limitsTitle}</div>
          <ul className="list-disc ps-4 space-y-1 text-[11px] text-zinc-400">
            {a.limits.map((l) => (
              <li key={l}>{l}</li>
            ))}
          </ul>
        </div>
        <p className="text-xs text-zinc-400">
          {a.haveAccount}{' '}
          <Link href="/login" className="text-blue-400 hover:underline">
            {a.signIn}
          </Link>
        </p>
      </form>
    </div>
  );
}
