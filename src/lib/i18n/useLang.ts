'use client';

import { useEffect, useState } from 'react';
import type { Lang } from './translations';

/** Language state shared by the standalone auth screens: ?lang= or localStorage, applied to <html>. */
export function useLang() {
  const [lang, setLang] = useState<Lang>('en');
  useEffect(() => {
    const fromUrl = new URLSearchParams(window.location.search).get('lang');
    const stored = fromUrl ?? window.localStorage.getItem('nx_lang');
    if (stored === 'en' || stored === 'ar' || stored === 'de') setLang(stored);
  }, []);
  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    window.localStorage.setItem('nx_lang', lang);
  }, [lang]);
  return { lang, setLang, isRTL: lang === 'ar' };
}
