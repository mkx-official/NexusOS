'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

export default function LoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState('admin@nexus.demo');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });
    setBusy(false);
    if (!res.ok) {
      setError(((await res.json().catch(() => null)) as { error?: string } | null)?.error ?? 'Sign-in failed');
      return;
    }
    router.replace('/');
    router.refresh();
  }

  return (
    <div className="min-h-screen bg-[#06070B] text-zinc-200 flex items-center justify-center px-4 relative overflow-hidden">
      <div className="pointer-events-none fixed inset-0 bg-[linear-gradient(to_right,#ffffff06_1px,transparent_1px),linear-gradient(to_bottom,#ffffff06_1px,transparent_1px)] bg-[size:48px_48px]" />
      <div className="pointer-events-none fixed top-[-18%] left-1/2 -translate-x-1/2 w-[900px] h-[380px] rounded-full bg-gradient-to-r from-blue-600/15 via-violet-600/15 to-cyan-500/10 blur-[130px]" />
      <form
        onSubmit={submit}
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
        <label className="block text-xs font-mono uppercase tracking-wider text-zinc-400">
          Email
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="mt-1 w-full px-3 py-2 rounded-lg bg-black/40 border border-white/10 text-sm text-white focus:outline-none focus:border-blue-500/50"
          />
        </label>
        <label className="block text-xs font-mono uppercase tracking-wider text-zinc-400">
          Password
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="mt-1 w-full px-3 py-2 rounded-lg bg-black/40 border border-white/10 text-sm text-white focus:outline-none focus:border-blue-500/50"
          />
        </label>
        {error && <p className="text-xs text-rose-400 font-mono">{error}</p>}
        <button
          type="submit"
          disabled={busy}
          className="w-full px-3 py-2 rounded-lg bg-gradient-to-r from-blue-600 to-violet-600 text-white text-sm font-semibold shadow-[0_0_15px_rgba(37,99,235,0.45)] disabled:opacity-60 cursor-pointer"
        >
          {busy ? '...' : 'Sign in'}
        </button>
        <p className="text-[11px] text-zinc-500 font-mono">Demo accounts are created by the seed script. See the README.</p>
      </form>
    </div>
  );
}
