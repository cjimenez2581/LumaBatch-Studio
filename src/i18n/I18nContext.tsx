import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import {
  detectBrowserLocale,
  formatMessage,
  Locale,
  TRANSLATIONS,
  TranslationDictionary,
} from './translations';

const LOCALE_OVERRIDE_KEY = 'lumabatch_locale_override_v1';

function readStoredLocaleOverride(): Locale | null {
  try {
    const val = localStorage.getItem(LOCALE_OVERRIDE_KEY);
    if (val === 'es' || val === 'en') return val;
    return null;
  } catch {
    return null;
  }
}

interface I18nContextValue {
  locale: Locale;
  isAutoLocale: boolean;
  t: TranslationDictionary;
  setLocale: (next: Locale) => void;
  toggleLocale: () => void;
  resetToAutoLocale: () => void;
  fmt: (template: string, values: Record<string, string | number>) => string;
  getPresetSubtitle: (presetId: string, fallback: string) => string;
}

const I18nContext = createContext<I18nContextValue | null>(null);

export const I18nProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [overrideLocale, setOverrideLocale] = useState<Locale | null>(() =>
    readStoredLocaleOverride()
  );
  const [browserLocale, setBrowserLocale] = useState<Locale>(() =>
    detectBrowserLocale()
  );

  // React dynamically if the user changes their browser/OS language
  useEffect(() => {
    const handleLanguageChange = () => {
      setBrowserLocale(detectBrowserLocale());
    };
    window.addEventListener('languagechange', handleLanguageChange);
    return () => {
      window.removeEventListener('languagechange', handleLanguageChange);
    };
  }, []);

  const locale: Locale = overrideLocale ?? browserLocale;
  const t = TRANSLATIONS[locale];

  // Keep <html lang="..."> and document.title in sync with active locale
  useEffect(() => {
    document.documentElement.lang = locale;
    document.title = t.app.title;
  }, [locale, t.app.title]);

  const setLocale = useCallback((next: Locale) => {
    setOverrideLocale(next);
    try {
      localStorage.setItem(LOCALE_OVERRIDE_KEY, next);
    } catch {
      // Ignore storage errors gracefully
    }
  }, []);

  const toggleLocale = useCallback(() => {
    setLocale(locale === 'es' ? 'en' : 'es');
  }, [locale, setLocale]);

  const resetToAutoLocale = useCallback(() => {
    setOverrideLocale(null);
    try {
      localStorage.removeItem(LOCALE_OVERRIDE_KEY);
    } catch {
      // Ignore storage errors gracefully
    }
  }, []);

  const getPresetSubtitle = useCallback(
    (presetId: string, fallback: string) =>
      t.presetSubtitles[presetId] ?? fallback,
    [t.presetSubtitles]
  );

  const value = useMemo<I18nContextValue>(
    () => ({
      locale,
      isAutoLocale: overrideLocale === null,
      t,
      setLocale,
      toggleLocale,
      resetToAutoLocale,
      fmt: formatMessage,
      getPresetSubtitle,
    }),
    [locale, overrideLocale, t, setLocale, toggleLocale, resetToAutoLocale, getPresetSubtitle]
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
};

export function useI18n(): I18nContextValue {
  const ctx = useContext(I18nContext);
  if (!ctx) {
    throw new Error('useI18n must be used within an I18nProvider');
  }
  return ctx;
}
