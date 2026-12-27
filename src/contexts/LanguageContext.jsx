import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { translations } from '@/lib/translations';
import { getLanguageMetadata } from '@/lib/languageMetadata';

const LanguageContext = createContext(null);
const STORAGE_KEY = 'fiao-language';
const SUPPORTED_LANGUAGES = ['es', 'en', 'zh-Hans', 'zh-Hant-TW'];
const LOCALES = { es: 'es-PA', en: 'en-GB', 'zh-Hans': 'zh-CN', 'zh-Hant-TW': 'zh-TW' };

function getInitialLanguage() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return SUPPORTED_LANGUAGES.includes(saved) ? saved : 'es';
  } catch {
    return 'es';
  }
}

export function LanguageProvider({ children }) {
  const [language, setLanguageState] = useState(getInitialLanguage);

  const setLanguage = useCallback((nextLanguage) => {
    const next = SUPPORTED_LANGUAGES.includes(nextLanguage) ? nextLanguage : 'es';
    setLanguageState(next);
    try { localStorage.setItem(STORAGE_KEY, next); } catch { /* almacenamiento opcional */ }
    document.documentElement.lang = next;
  }, []);

  const toggleLanguage = useCallback(() => {
    const index = SUPPORTED_LANGUAGES.indexOf(language);
    setLanguage(SUPPORTED_LANGUAGES[(index + 1) % SUPPORTED_LANGUAGES.length]);
  }, [language, setLanguage]);

  // Admite claves jerárquicas, textos literales y plantillas con valores variables.
  const t = useCallback((key, vars = {}) => {
    if (typeof key !== 'string') return key;
    const dictionary = translations[language] || translations.es;
    const value = key.split('.').reduce((obj, part) => obj?.[part], dictionary);
    let result = typeof value === 'string' ? value : undefined;
    const copy = dictionary?.copy || {};

    if (result === undefined) {
      result = copy[key] ?? copy[key.trim()];
    }

    // Traduce mensajes generados en tiempo de ejecución, por ejemplo "Welcome back, Ana 👋".
    if (result === undefined) {
      const escapeRegExp = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      for (const [template, translated] of Object.entries(copy)) {
        if (!template.includes('{')) continue;
        const names = [];
        let pattern = '^';
        let cursor = 0;
        const placeholders = [...template.matchAll(/\{(\w+)\}/g)];
        for (const match of placeholders) {
          pattern += escapeRegExp(template.slice(cursor, match.index)) + '([\\s\\S]*?)';
          names.push(match[1]);
          cursor = match.index + match[0].length;
        }
        pattern += escapeRegExp(template.slice(cursor)) + '$';
        const found = new RegExp(pattern).exec(key);
        if (found) {
          result = translated;
          names.forEach((name, index) => {
            result = result.replaceAll(`{${name}}`, found[index + 1]);
          });
          break;
        }
      }
    }

    if (result === undefined) result = key;
    for (const [name, replacement] of Object.entries(vars || {})) {
      result = result.replaceAll(`{${name}}`, String(replacement));
    }
    return result;
  }, [language]);

  // locale: formato de fechas del idioma elegido
  const locale = LOCALES[language] || LOCALES.es;
  const value = useMemo(() => ({ language, locale, setLanguage, toggleLanguage, t }), [language, locale, setLanguage, toggleLanguage, t]);

  React.useEffect(() => {
    document.documentElement.lang = language;
    const metadata = getLanguageMetadata(language);
    document.title = metadata.title;

    const setMeta = (kind, name, value) => {
      let element = document.head.querySelector('meta[' + kind + '="' + name + '"]');
      if (!element) {
        element = document.createElement("meta");
        element.setAttribute(kind, name);
        document.head.appendChild(element);
      }
      element.setAttribute("content", value);
    };

    setMeta("name", "description", metadata.description);
    setMeta("property", "og:title", metadata.ogTitle);
    setMeta("property", "og:description", metadata.ogDescription);
    setMeta("property", "og:locale", metadata.ogLocale);
  }, [language]);

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) throw new Error('useLanguage debe utilizarse dentro de LanguageProvider');
  return context;
}
