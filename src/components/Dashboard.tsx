'use client';

import { useCallback, useEffect, useRef, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Download, KeyRound, LogOut } from 'lucide-react';
import { LANGS, TRANSLATIONS, type Lang } from '@/lib/i18n/translations';
import { APP_TEXT } from '@/lib/i18n/app';
import type { DashboardData, WorkspaceSummary } from '@/lib/tenant/queries';

const CARD =
  'rounded-2xl bg-[#0B0D14]/90 border border-white/10 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] p-6 backdrop-blur-xl';

export default function Dashboard({
  userName,
  workspaces,
  data,
  features,
}: {
  userName: string;
  workspaces: WorkspaceSummary[];
  data: DashboardData;
  features: { email: boolean; stripe: boolean };
}) {
  const router = useRouter();
  const [lang, setLang] = useState<Lang>('en');
  const [newKeyName, setNewKeyName] = useState('');
  const [secret, setSecret] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [cmdOpen, setCmdOpen] = useState(false);
  const [cmdQuery, setCmdQuery] = useState('');
  const [projTitle, setProjTitle] = useState('');
  const [projEnv, setProjEnv] = useState('STAGING');
  const [invDesc, setInvDesc] = useState('');
  const [invAmount, setInvAmount] = useState('');
  const [invStatus, setInvStatus] = useState('PROCESSING');
  const [memEmail, setMemEmail] = useState('');
  const [memRole, setMemRole] = useState('CLIENT');
  const [inviteRole, setInviteRole] = useState('CLIENT');
  const [inviteDays, setInviteDays] = useState('3');
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteUrl, setInviteUrl] = useState<string | null>(null);
  const [inviteCopied, setInviteCopied] = useState(false);
  const [delPw, setDelPw] = useState('');
  const [showDelete, setShowDelete] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const [saving, setSaving] = useState(false);
  const working = pending || saving;
  const keyInput = useRef<HTMLInputElement>(null);

  const t = TRANSLATIONS[lang];
  const a = APP_TEXT[lang];
  const isRTL = lang === 'ar';
  const { readOnly } = data;
  const { org, projects, apiKeys, invoices, canManageKeys, canCreate, canManageMembers, members, userId } = data;
  const isFree = org.tier === 'FREE';
  const isEmpty = projects.length === 0 && invoices.length === 0 && apiKeys.length === 0;
  const usagePercent = Math.min(100, Math.round((org.apiUsage / org.apiLimit) * 100));
  const activeKeys = apiKeys.filter((k) => k.status === 'ACTIVE').length;

  // Restore language (or take ?lang=) after hydration.
  useEffect(() => {
    const fromUrl = new URLSearchParams(window.location.search).get('lang');
    const stored = fromUrl ?? window.localStorage.getItem('nx_lang');
    if (stored === 'en' || stored === 'ar' || stored === 'de') setLang(stored);
  }, []);

  useEffect(() => {
    document.documentElement.dir = isRTL ? 'rtl' : 'ltr';
    document.documentElement.lang = lang;
    window.localStorage.setItem('nx_lang', lang);
  }, [lang, isRTL]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCmdOpen((p) => !p);
      } else if (e.key === 'Escape') setCmdOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const switchOrg = useCallback(
    (slug: string) => {
      setSecret(null);
      setError(null);
      router.push(`/?org=${slug}`);
    },
    [router],
  );

  async function mint(e: React.FormEvent) {
    e.preventDefault();
    if (!newKeyName.trim()) return;
    setError(null);
    const res = await fetch('/api/keys', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ organizationId: org.id, name: newKeyName.trim() }),
    });
    const body = (await res.json().catch(() => null)) as { secret?: string; error?: string } | null;
    if (!res.ok || !body?.secret) {
      setError(res.status === 403 ? (readOnly ? a.demoNote : t.forbidden) : (body?.error ?? 'Error'));
      return;
    }
    setSecret(body.secret);
    setNewKeyName('');
    router.refresh();
  }

  async function revoke(keyId: string) {
    setError(null);
    const res = await fetch('/api/keys', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ organizationId: org.id, keyId }),
    });
    if (!res.ok) {
      setError(res.status === 403 ? (readOnly ? a.demoNote : t.forbidden) : 'Error');
      return;
    }
    router.refresh();
  }

  async function post(url: string, method: string, payload: Record<string, unknown>): Promise<boolean> {
    if (working) return false;
    setFormError(null);
    setSaving(true);
    try {
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ organizationId: org.id, ...payload }),
      });
      if (!res.ok) {
        const body = (await res.json().catch(() => null)) as { error?: string } | null;
        setFormError(res.status === 403 ? (readOnly ? a.demoNote : a.noPermission) : (body?.error ?? 'Error'));
        return false;
      }
      startTransition(() => router.refresh());
      return true;
    } finally {
      setSaving(false);
    }
  }

  async function addProject(e: React.FormEvent) {
    e.preventDefault();
    if (await post('/api/projects', 'POST', { title: projTitle, environment: projEnv })) setProjTitle('');
  }

  async function addInvoice(e: React.FormEvent) {
    e.preventDefault();
    if (await post('/api/invoices', 'POST', { description: invDesc, amount: invAmount, status: invStatus })) {
      setInvDesc('');
      setInvAmount('');
    }
  }

  async function makeInvite(e: React.FormEvent) {
    e.preventDefault();
    if (working) return;
    setFormError(null);
    setSaving(true);
    try {
      const res = await fetch('/api/invites', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ organizationId: org.id, role: inviteRole, days: Number(inviteDays), email: features.email && inviteEmail ? inviteEmail : undefined }),
      });
      const body = (await res.json().catch(() => null)) as { token?: string; error?: string } | null;
      if (!res.ok || !body?.token) {
        setFormError(res.status === 403 ? (readOnly ? a.demoNote : a.noPermission) : (body?.error ?? 'Error'));
        return;
      }
      setInviteUrl(`${window.location.origin}/join?t=${body.token}`);
      if ((body as { emailed?: boolean }).emailed) setFormError(null);
      setInviteEmail('');
      setInviteCopied(false);
    } finally {
      setSaving(false);
    }
  }

  async function copyInvite() {
    if (!inviteUrl) return;
    try {
      await navigator.clipboard.writeText(inviteUrl);
    } catch {
      /* the link stays selectable */
    }
    setInviteCopied(true);
  }

  async function addMember(e: React.FormEvent) {
    e.preventDefault();
    if (await post('/api/members', 'POST', { email: memEmail, role: memRole })) setMemEmail('');
  }

  async function deleteAccount(e: React.FormEvent) {
    e.preventDefault();
    if (!window.confirm(a.dangerConfirm)) return;
    const res = await fetch('/api/account', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password: delPw }),
    });
    if (!res.ok) {
      const body = (await res.json().catch(() => null)) as { error?: string } | null;
      setFormError(body?.error ?? 'Error');
      return;
    }
    router.replace('/login');
    router.refresh();
  }

  async function copySecret() {
    if (!secret) return;
    try {
      await navigator.clipboard.writeText(secret);
    } catch {
      /* clipboard can be blocked on plain http; the secret stays selectable */
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  async function signOut() {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.replace('/login');
    router.refresh();
  }

  const cmdMatch = (label: string) => label.toLowerCase().includes(cmdQuery.toLowerCase());

  return (
    <div
      dir={isRTL ? 'rtl' : 'ltr'}
      className="min-h-screen bg-[#06070B] text-zinc-200 font-sans selection:bg-blue-500/30 selection:text-blue-200 relative overflow-x-hidden"
    >
      <div className="pointer-events-none fixed inset-0 bg-[linear-gradient(to_right,#ffffff06_1px,transparent_1px),linear-gradient(to_bottom,#ffffff06_1px,transparent_1px)] bg-[size:48px_48px]" />
      <div className="pointer-events-none fixed top-[-18%] left-1/2 -translate-x-1/2 w-[900px] h-[380px] rounded-full bg-gradient-to-r from-blue-600/15 via-violet-600/15 to-cyan-500/10 blur-[130px]" />

      <header className="sticky top-0 z-30 border-b border-white/[0.08] bg-[#06070B]/80 backdrop-blur-2xl">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div dir="ltr" className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-500 to-violet-600 p-[1px] shadow-[0_0_20px_rgba(37,99,235,0.4)]">
                <div className="w-full h-full bg-[#090B12] rounded-[7px] flex items-center justify-center">
                  <div className="w-3 h-3 rotate-45 bg-gradient-to-tr from-blue-400 to-violet-400" />
                </div>
              </div>
              <span className="font-bold tracking-tight text-white text-base">
                NEXUS<span className="text-blue-400 font-normal">//OS</span>
              </span>
            </div>
            <span className="text-zinc-700">/</span>
            <div className="relative flex items-center">
              <select
                value={org.slug}
                onChange={(e) => switchOrg(e.target.value)}
                aria-label="Select Client Tenant"
                className="appearance-none bg-white/[0.04] hover:bg-white/[0.07] border border-white/10 rounded-lg ps-3 pe-8 py-1.5 text-xs font-medium text-white focus:outline-none focus:border-blue-500/50 transition-colors cursor-pointer"
              >
                {workspaces.map((ws) => (
                  <option key={ws.id} value={ws.slug} className="bg-[#0B0D14] text-white">
                    {ws.name} ({ws.slug})
                  </option>
                ))}
              </select>
              <svg className="w-3.5 h-3.5 text-zinc-400 pointer-events-none absolute end-2.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                <path strokeLinecap="round" strokeLinejoin="round" d="M8 9l4-4 4 4m0 6l-4 4-4-4" />
              </svg>
            </div>
            <span className="hidden md:inline-flex items-center px-2 py-0.5 rounded text-[10px] font-mono uppercase tracking-wider bg-blue-500/10 text-blue-300 border border-blue-500/25">
              {t.role}: {org.role}
            </span>
          </div>

          <div className="flex items-center gap-3">
            <div
              role="group"
              dir="ltr"
              aria-label="Language Switcher"
              className="flex items-center p-1 rounded-xl bg-white/[0.03] border border-white/10 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]"
            >
              {LANGS.map((item) => {
                const active = lang === item.code;
                return (
                  <button
                    key={item.code}
                    onClick={() => setLang(item.code)}
                    aria-pressed={active}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-all cursor-pointer ${
                      active
                        ? 'bg-gradient-to-r from-blue-600 to-violet-600 text-white shadow-[0_0_15px_rgba(37,99,235,0.45)]'
                        : 'text-zinc-400 hover:text-white'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>
            <button
              onClick={() => setCmdOpen(true)}
              className="hidden sm:flex items-center gap-3 px-3 py-1.5 rounded-lg bg-white/[0.03] hover:bg-white/[0.06] border border-white/10 text-xs text-zinc-400 transition-all cursor-pointer"
            >
              <span>{t.quickCmd}</span>
              <kbd dir="ltr" className="px-1.5 py-0.5 text-[10px] font-mono rounded bg-white/[0.06] text-zinc-300 border border-white/10">
                Ctrl K
              </kbd>
            </button>
            <button
              onClick={signOut}
              title={`${userName} · ${t.signOut}`}
              aria-label={t.signOut}
              className="p-2 rounded-lg bg-white/[0.03] hover:bg-white/[0.06] border border-white/10 text-zinc-400 hover:text-white transition-all cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </header>

      <main className="relative z-10 max-w-7xl mx-auto px-6 py-8 space-y-6">
        {readOnly && (
          <div role="note" data-testid="demo-banner" className="rounded-xl border border-amber-400/30 bg-amber-400/10 px-4 py-3 text-sm text-amber-200">
            {a.demoNote}
          </div>
        )}
        {isEmpty && (
          <div className={`${CARD} border-blue-500/25`}>
            <h2 className="text-sm font-semibold text-white">{a.onboardTitle}</h2>
            <p className="text-xs text-zinc-400 mt-1 mb-3">{a.onboardSub}</p>
            <ol className="list-decimal ps-5 space-y-1 text-xs text-zinc-300">
              {a.steps.map((s) => (
                <li key={s}>{s}</li>
              ))}
            </ol>
          </div>
        )}
        {formError && <p role="alert" className="text-xs font-mono text-rose-400">{formError}</p>}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className={`${CARD} flex flex-col justify-between`}>
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono uppercase tracking-wider text-zinc-400">{t.activeSub}</span>
              <span dir="ltr" className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-semibold bg-gradient-to-r from-blue-500/20 to-violet-500/20 text-blue-300 border border-blue-400/30">
                {org.tier}
              </span>
            </div>
            <div className="my-4">
              <div className="text-3xl font-bold tracking-tight text-white flex items-baseline gap-1.5">
                <span dir="ltr">{org.mrr}</span>
                <span className="text-xs font-normal text-zinc-500">{t.perMonth}</span>
              </div>
              <p className="text-xs font-mono text-zinc-400 mt-1">
                {t.nextCycle}: <span dir="ltr" className="text-zinc-200">{org.nextBilling}</span>
              </p>
            </div>
            <div className="pt-3 border-t border-white/[0.06] flex items-center justify-between text-xs">
              <span className="text-emerald-400 font-mono flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                {t.tenantIsolated}
              </span>
              <span dir="ltr" className="font-mono text-zinc-500 truncate max-w-[7rem]">{org.slug}</span>
            </div>
          </div>

          <div className={`${CARD} flex flex-col justify-between`}>
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono uppercase tracking-wider text-zinc-400">{t.apiQuota}</span>
              <span className="text-xs font-mono text-blue-400">{usagePercent}% {t.utilized}</span>
            </div>
            <div className="my-4">
              <div dir="ltr" className="text-2xl font-bold font-mono text-white text-start">
                {org.apiUsage.toLocaleString('en-US')}
                <span className="text-xs font-normal text-zinc-500"> / {org.apiLimit.toLocaleString('en-US')} req</span>
              </div>
              <div className="w-full h-2 bg-white/[0.06] rounded-full overflow-hidden mt-3">
                <div
                  className="h-full bg-gradient-to-r from-blue-500 to-violet-500 rounded-full transition-all duration-500 shadow-[0_0_12px_rgba(59,130,246,0.6)]"
                  style={{ width: `${usagePercent}%` }}
                />
              </div>
            </div>
            {!isFree && (
              <div className="pt-3 border-t border-white/[0.06] flex items-center justify-between text-xs font-mono text-zinc-400">
                <span>{t.avgLatency}</span>
                <span dir="ltr" className="text-zinc-300">99.99% SLA</span>
              </div>
            )}
          </div>

          <div className={`${CARD} flex flex-col justify-between`}>
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono uppercase tracking-wider text-zinc-400">{t.velocity}</span>
              <span dir="ltr" className="text-xs font-mono text-violet-400">Q4 SPRINT</span>
            </div>
            <div className="my-4 flex items-baseline gap-3">
              <div dir="ltr" className="text-3xl font-bold text-white">{String(projects.length).padStart(2, '0')}</div>
              <div className="text-xs text-zinc-400">{t.activeStreams}</div>
            </div>
            <div className="pt-3 border-t border-white/[0.06] flex items-center justify-between text-xs font-mono">
              <span className="text-zinc-400">
                {t.activeKeysCount}: <span dir="ltr">{canManageKeys ? String(activeKeys).padStart(2, '0') : '--'}</span>
              </span>
              <span dir="ltr" className="text-blue-400">{isFree ? 'FREE' : 'SOC2 TYPE II'}</span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className={`lg:col-span-6 ${CARD}`}>
            <div className="flex items-center justify-between mb-5">
              <div>
                <h2 className="text-sm font-semibold text-white tracking-wide">{t.milestonesTitle}</h2>
                <p className="text-xs text-zinc-400 mt-0.5">{t.milestonesSub} {org.name}</p>
              </div>
              <span className="text-[11px] font-mono text-zinc-500">{t.liveSync}</span>
            </div>
            <div className="space-y-3.5">
              {projects.length === 0 && <p className="text-xs text-zinc-500 font-mono">{a.projectsEmpty}</p>}
              {projects.map((proj) => (
                <div key={proj.id} className="p-4 rounded-xl bg-white/[0.02] hover:bg-white/[0.04] border border-white/[0.07] transition-all">
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span dir="ltr" className="text-[11px] font-mono text-blue-400 shrink-0">{proj.code}</span>
                      <span dir="ltr" className="text-xs font-medium text-white truncate">{proj.title}</span>
                    </div>
                    <span
                      className={`text-[10px] font-mono px-2 py-0.5 rounded border shrink-0 ${
                        proj.environment === 'PRODUCTION'
                          ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/25'
                          : 'bg-violet-500/10 text-violet-300 border-violet-500/25'
                      }`}
                    >
                      {t.statusMap[proj.environment]}
                    </span>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="flex-1 h-1.5 bg-white/[0.06] rounded-full overflow-hidden">
                      <div className="h-full bg-gradient-to-r from-blue-500 to-cyan-400 rounded-full" style={{ width: `${proj.progress}%` }} />
                    </div>
                    <span dir="ltr" className="text-[11px] font-mono text-zinc-400 w-24 text-end">
                      {proj.progress}% • {proj.eta}
                    </span>
                  </div>
                </div>
              ))}
            </div>
            {canCreate && (
              <form onSubmit={addProject} className="flex gap-2 mt-4" aria-label={a.addProject}>
                <input
                  type="text"
                  required
                  maxLength={100}
                  value={projTitle}
                  onChange={(e) => setProjTitle(e.target.value)}
                  placeholder={a.projectTitle}
                  className="flex-1 min-w-0 px-3 py-2 rounded-lg bg-black/40 border border-white/10 text-xs text-white placeholder:text-zinc-600 focus:outline-none focus:border-blue-500/50"
                />
                <select
                  value={projEnv}
                  onChange={(e) => setProjEnv(e.target.value)}
                  className="px-2 py-2 rounded-lg bg-black/40 border border-white/10 text-xs text-white"
                >
                  <option value="STAGING">{a.envStaging}</option>
                  <option value="PRODUCTION">{a.envProduction}</option>
                </select>
                <button type="submit" disabled={working} className="px-3.5 py-2 rounded-lg bg-gradient-to-r from-blue-600 to-violet-600 text-white text-xs font-semibold cursor-pointer whitespace-nowrap disabled:opacity-60">
                  {a.createProject}
                </button>
              </form>
            )}
          </div>

          <div className={`lg:col-span-6 ${CARD} flex flex-col`}>
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-sm font-semibold text-white tracking-wide">{t.apiKeysTitle}</h2>
                <p className="text-xs text-zinc-400 mt-0.5">{t.apiKeysSub}</p>
              </div>
              {!isFree && (
                <span dir="ltr" className="text-[10px] font-mono px-2 py-0.5 rounded bg-white/[0.05] text-zinc-300 border border-white/10">
                  TLS 1.3 ONLY
                </span>
              )}
            </div>

            {!canManageKeys ? (
              <div className="flex-1 flex items-center justify-center gap-2 text-xs text-zinc-500 font-mono py-10">
                <KeyRound className="w-4 h-4" /> {t.noKeysAccess}
              </div>
            ) : (
              <>
                <form onSubmit={mint} className="flex gap-2 mb-4">
                  <input
                    ref={keyInput}
                    type="text"
                    value={newKeyName}
                    onChange={(e) => setNewKeyName(e.target.value)}
                    placeholder={t.keyPlaceholder}
                    className="flex-1 min-w-0 px-3 py-2 rounded-lg bg-black/40 border border-white/10 text-xs text-white placeholder:text-zinc-600 focus:outline-none focus:border-blue-500/50"
                  />
                  <button
                    type="submit"
                    className="px-3.5 py-2 rounded-lg bg-gradient-to-r from-blue-600 to-violet-600 text-white text-xs font-semibold shadow-[0_0_15px_rgba(37,99,235,0.35)] hover:brightness-110 transition-all cursor-pointer whitespace-nowrap"
                  >
                    {t.mintKey}
                  </button>
                </form>

                {error && <p className="mb-3 text-xs font-mono text-rose-400">{error}</p>}

                {secret && (
                  <div className="mb-4 p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-between gap-2">
                    <div className="overflow-hidden">
                      <div className="text-[10px] font-mono uppercase text-emerald-400">{t.copyOnceWarn}</div>
                      <div dir="ltr" className="text-xs font-mono text-white truncate mt-0.5 text-start select-all">{secret}</div>
                    </div>
                    <button
                      onClick={copySecret}
                      className="px-2.5 py-1 rounded bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 font-mono text-[11px] shrink-0 cursor-pointer"
                    >
                      {copied ? t.copied : t.copy}
                    </button>
                  </div>
                )}

                <div className="space-y-2.5">
                  {apiKeys.length === 0 && <p className="text-xs text-zinc-500 font-mono">{t.noKeys}</p>}
                  {apiKeys.map((k) => (
                    <div key={k.id} className="p-3.5 rounded-xl bg-white/[0.02] border border-white/[0.07] flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-medium text-zinc-200 truncate">{k.name}</span>
                          <span
                            className={`text-[9px] font-mono px-1.5 py-0.5 rounded ${
                              k.status === 'ACTIVE' ? 'bg-emerald-500/10 text-emerald-400' : 'bg-rose-500/10 text-rose-400'
                            }`}
                          >
                            {t.statusMap[k.status]}
                          </span>
                        </div>
                        <div className="text-[11px] font-mono text-zinc-500 mt-0.5 flex items-center gap-1.5">
                          <span dir="ltr">{k.prefix}</span>
                          <span>•</span>
                          <span>{t.lastUsed}: <span dir="ltr">{k.lastUsed}</span></span>
                        </div>
                      </div>
                      {k.status === 'ACTIVE' && (
                        <button
                          onClick={() => revoke(k.id)}
                          className="px-2.5 py-1 rounded-md bg-rose-500/10 hover:bg-rose-500/20 text-[11px] font-mono text-rose-400 cursor-pointer shrink-0"
                        >
                          {t.revoke}
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>

        <div className={CARD}>
          <div className="mb-4">
            <h2 className="text-sm font-semibold text-white tracking-wide">{t.billingTitle}</h2>
            <p className="text-xs text-zinc-400 mt-0.5">{t.billingSub} {org.name}</p>
          </div>
          {canCreate && (
            <form onSubmit={addInvoice} className="flex flex-wrap gap-2 mb-4" aria-label={a.newInvoice}>
              <input
                type="text"
                required
                maxLength={80}
                value={invDesc}
                onChange={(e) => setInvDesc(e.target.value)}
                placeholder={a.invDesc}
                className="flex-1 min-w-[10rem] px-3 py-2 rounded-lg bg-black/40 border border-white/10 text-xs text-white placeholder:text-zinc-600 focus:outline-none focus:border-blue-500/50"
              />
              <input
                type="text"
                required
                inputMode="decimal"
                dir="ltr"
                value={invAmount}
                onChange={(e) => setInvAmount(e.target.value)}
                placeholder={a.invAmount}
                className="w-36 px-3 py-2 rounded-lg bg-black/40 border border-white/10 text-xs text-white placeholder:text-zinc-600 focus:outline-none focus:border-blue-500/50"
              />
              <select value={invStatus} onChange={(e) => setInvStatus(e.target.value)} className="px-2 py-2 rounded-lg bg-black/40 border border-white/10 text-xs text-white">
                <option value="PROCESSING">{a.invPending}</option>
                <option value="PAID">{a.invPaid}</option>
              </select>
              <button type="submit" disabled={working} className="px-3.5 py-2 rounded-lg bg-gradient-to-r from-blue-600 to-violet-600 text-white text-xs font-semibold cursor-pointer whitespace-nowrap disabled:opacity-60">
                {a.createInvoice}
              </button>
            </form>
          )}
          {invoices.length === 0 && <p className="text-xs text-zinc-500 font-mono mb-2">{a.invoicesEmpty}</p>}
          {canCreate && <p className="text-[11px] text-zinc-500 mb-2">{a.pdfNote}</p>}
          <div className="overflow-x-auto">
            <table className="w-full text-start border-collapse">
              <thead>
                <tr className="border-b border-white/[0.08] text-[11px] font-mono uppercase text-zinc-500">
                  <th className="py-3 px-4 text-start">{t.colInvoice}</th>
                  <th className="py-3 px-4 text-start">{t.colDate}</th>
                  <th className="py-3 px-4 text-start">{t.colPlan}</th>
                  <th className="py-3 px-4 text-start">{t.colAmount}</th>
                  <th className="py-3 px-4 text-start">{t.colStatus}</th>
                  <th className="py-3 px-4 text-end">{t.colDoc}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.05] text-xs">
                {invoices.map((inv) => (
                  <tr key={inv.id} className="hover:bg-white/[0.02] transition-colors">
                    <td dir="ltr" className="py-3.5 px-4 font-mono text-blue-400 text-start">{inv.number}</td>
                    <td dir="ltr" className="py-3.5 px-4 font-mono text-zinc-400 text-start">{inv.date}</td>
                    <td className="py-3.5 px-4 text-zinc-200">{inv.plan}</td>
                    <td dir="ltr" className="py-3.5 px-4 font-mono font-semibold text-white text-start">{inv.amount}</td>
                    <td className="py-3.5 px-4">
                      <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                        {inv.status === 'PROCESSING' ? a.invPending : (t.statusMap[inv.status] ?? inv.status)}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-end">
                      {features.stripe && inv.status !== 'PAID' && (
                        <button
                          onClick={async () => {
                            const r = await fetch(`/api/invoices/${inv.id}/checkout`, { method: 'POST' });
                            const j = (await r.json().catch(() => null)) as { url?: string; error?: string } | null;
                            if (j?.url) window.location.assign(j.url);
                            else setFormError(j?.error ?? 'Error');
                          }}
                          className="me-2 px-3 py-1 rounded-md bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 font-mono text-[11px] text-emerald-300 cursor-pointer"
                        >
                          {a.payNow}
                        </button>
                      )}
                      <a
                        href={`/api/invoices/${inv.id}/pdf`}
                        className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-white/[0.04] hover:bg-blue-500/15 border border-white/10 hover:border-blue-500/30 font-mono text-[11px] text-zinc-200 hover:text-blue-300 transition-all"
                      >
                        <Download className="w-3 h-3" /> {t.downloadPdf}
                      </a>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className={CARD}>
          <h2 className="text-sm font-semibold text-white tracking-wide">{a.teamTitle}</h2>
          <p className="text-xs text-zinc-400 mt-0.5 mb-4">{a.teamSub} {org.name}</p>
          <div className="space-y-2">
            {members.map((m) => (
              <div key={m.userId} className="p-3 rounded-xl bg-white/[0.02] border border-white/[0.07] flex items-center justify-between gap-3 text-xs">
                <div className="min-w-0">
                  <span className="text-zinc-200">{m.name}</span>{' '}
                  {m.userId === userId && <span className="text-zinc-500">({a.you})</span>}
                  <div dir="ltr" className="font-mono text-[11px] text-zinc-500 truncate text-start">{m.email}</div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-blue-500/10 text-blue-300 border border-blue-500/25">{a.roles[m.role]}</span>
                  {canManageMembers && m.userId !== userId && (
                    <button
                      onClick={() => post('/api/members', 'DELETE', { userId: m.userId })}
                      className="px-2.5 py-1 rounded-md bg-rose-500/10 hover:bg-rose-500/20 text-[11px] font-mono text-rose-400 cursor-pointer"
                    >
                      {a.remove}
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
          {canManageMembers ? (
            <>
              <form onSubmit={addMember} className="flex flex-wrap gap-2 mt-4">
                <input
                  type="email"
                  required
                  dir="ltr"
                  autoCapitalize="off"
                  autoCorrect="off"
                  spellCheck={false}
                  value={memEmail}
                  onChange={(e) => setMemEmail(e.target.value)}
                  placeholder={a.memberEmail}
                  className="flex-1 min-w-[12rem] px-3 py-2 rounded-lg bg-black/40 border border-white/10 text-xs text-white placeholder:text-zinc-600 focus:outline-none focus:border-blue-500/50"
                />
                <select value={memRole} onChange={(e) => setMemRole(e.target.value)} className="px-2 py-2 rounded-lg bg-black/40 border border-white/10 text-xs text-white">
                  <option value="CLIENT">{a.roles.CLIENT}</option>
                  <option value="MANAGER">{a.roles.MANAGER}</option>
                  <option value="ADMIN">{a.roles.ADMIN}</option>
                </select>
                <button type="submit" disabled={working} className="px-3.5 py-2 rounded-lg bg-gradient-to-r from-blue-600 to-violet-600 text-white text-xs font-semibold cursor-pointer whitespace-nowrap disabled:opacity-60">
                  {a.addMember}
                </button>
              </form>
              <p className="text-[11px] text-zinc-500 mt-2">{a.memberHint}</p>
              <form onSubmit={makeInvite} className="flex flex-wrap items-center gap-2 mt-4" aria-label={a.inviteTitle}>
                <span className="text-xs text-zinc-300">{a.inviteTitle}</span>
                <select value={inviteRole} onChange={(e) => setInviteRole(e.target.value)} aria-label={a.inviteRole} className="px-2 py-2 rounded-lg bg-black/40 border border-white/10 text-xs text-white">
                  <option value="CLIENT">{a.roles.CLIENT}</option>
                  <option value="MANAGER">{a.roles.MANAGER}</option>
                </select>
                <select value={inviteDays} onChange={(e) => setInviteDays(e.target.value)} aria-label={a.inviteDays} className="px-2 py-2 rounded-lg bg-black/40 border border-white/10 text-xs text-white">
                  <option value="1">{a.inviteDay1}</option>
                  <option value="3">{a.inviteDay3}</option>
                  <option value="7">{a.inviteDay7}</option>
                </select>
                {features.email && (
                  <input type="email" dir="ltr" autoCapitalize="off" autoCorrect="off" spellCheck={false} value={inviteEmail} onChange={(e) => setInviteEmail(e.target.value)} placeholder={a.inviteEmail}
                    className="min-w-[10rem] px-3 py-2 rounded-lg bg-black/40 border border-white/10 text-xs text-white placeholder:text-zinc-600 focus:outline-none" />
                )}
                <button type="submit" disabled={working} className="px-3.5 py-2 rounded-lg bg-white/[0.06] hover:bg-white/10 border border-white/10 text-xs font-semibold text-white cursor-pointer disabled:opacity-60">
                  {a.inviteCreate}
                </button>
              </form>
              {inviteUrl && (
                <div className="mt-3 p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-between gap-2">
                  <div dir="ltr" className="text-[11px] font-mono text-white truncate select-all text-start">{inviteUrl}</div>
                  <button onClick={copyInvite} className="px-2.5 py-1 rounded bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 font-mono text-[11px] shrink-0 cursor-pointer">
                    {inviteCopied ? a.inviteCopied : a.inviteCopy}
                  </button>
                </div>
              )}
              <p className="text-[11px] text-zinc-500 mt-2">{a.inviteWarn}</p>
              {!features.email && <p className="text-[11px] text-amber-400/80 mt-2">{a.noEmailNote}</p>}
            </>
          ) : (
            <p className="text-[11px] text-zinc-500 mt-3">{a.membersReadOnly}</p>
          )}
        </div>

        <div className="flex flex-col gap-3 text-[11px] text-zinc-500 pb-6">
          <p>{a.footerNote}</p>
          <button onClick={() => setShowDelete((v) => !v)} className="self-start text-zinc-500 hover:text-rose-400 underline cursor-pointer">
            {a.dangerTitle}
          </button>
          {showDelete && (
            <form onSubmit={deleteAccount} className={`${CARD} max-w-md space-y-3`}>
              <p className="text-xs text-zinc-400">{a.dangerBody}</p>
              <input
                type="password"
                required
                dir="ltr"
                autoComplete="current-password"
                value={delPw}
                onChange={(e) => setDelPw(e.target.value)}
                placeholder={a.dangerPassword}
                className="w-full px-3 py-2 rounded-lg bg-black/40 border border-white/10 text-xs text-white focus:outline-none focus:border-rose-500/50"
              />
              <button type="submit" className="px-3.5 py-2 rounded-lg bg-rose-600/80 hover:bg-rose-600 text-white text-xs font-semibold cursor-pointer">
                {a.dangerBtn}
              </button>
            </form>
          )}
        </div>
      </main>

      {cmdOpen && (
        <div onClick={() => setCmdOpen(false)} className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-start justify-center pt-24 px-4">
          <div onClick={(e) => e.stopPropagation()} className="w-full max-w-lg rounded-2xl bg-[#0E111A] border border-white/15 shadow-[0_25px_70px_rgba(0,0,0,0.85)] overflow-hidden">
            <div className="p-3.5 border-b border-white/10 flex items-center gap-3">
              <span dir="ltr" className="text-blue-400 font-mono text-xs">&gt;_</span>
              <input
                type="text"
                autoFocus
                value={cmdQuery}
                onChange={(e) => setCmdQuery(e.target.value)}
                placeholder={t.cmdPlaceholder}
                className="w-full bg-transparent text-sm text-white placeholder:text-zinc-500 focus:outline-none"
              />
              <button onClick={() => setCmdOpen(false)} className="text-[10px] font-mono px-2 py-0.5 rounded bg-white/5 text-zinc-400">ESC</button>
            </div>
            <div className="p-2 space-y-1 text-xs">
              {workspaces
                .filter((w) => cmdMatch(w.name))
                .map((ws) => (
                  <button
                    key={ws.id}
                    onClick={() => {
                      setCmdOpen(false);
                      setCmdQuery('');
                      switchOrg(ws.slug);
                    }}
                    className="w-full px-3 py-2.5 rounded-lg hover:bg-blue-600/20 text-start flex items-center justify-between text-zinc-200 transition-colors cursor-pointer"
                  >
                    <span>{t.switchTo} <strong className="text-white">{ws.name}</strong></span>
                    <span dir="ltr" className="font-mono text-[10px] text-blue-400">{ws.tier}</span>
                  </button>
                ))}
              {canManageKeys && cmdMatch(t.cmdGenerate) && (
                <button
                  onClick={() => {
                    setCmdOpen(false);
                    setCmdQuery('');
                    setTimeout(() => keyInput.current?.focus(), 0);
                  }}
                  className="w-full px-3 py-2.5 rounded-lg hover:bg-blue-600/20 text-start text-zinc-200 transition-colors cursor-pointer"
                >
                  {t.cmdGenerate}
                </button>
              )}
              {invoices[0] && cmdMatch(t.cmdExport) && (
                <a
                  href={`/api/invoices/${invoices[0].id}/pdf`}
                  onClick={() => setCmdOpen(false)}
                  className="block w-full px-3 py-2.5 rounded-lg hover:bg-blue-600/20 text-start text-zinc-200 transition-colors"
                >
                  {t.cmdExport}
                </a>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
