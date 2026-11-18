import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import kk from './kk.json';
import ru from './ru.json';

export const LANGS = ['kk', 'ru'] as const;
export type Lang = (typeof LANGS)[number];
const STORAGE_KEY = 'rw.lang';

function initialLang(): Lang {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === 'kk' || saved === 'ru') return saved;
  } catch {
    /* storage unavailable */
  }
  return 'kk';
}

void i18n.use(initReactI18next).init({
  resources: { kk: { translation: kk }, ru: { translation: ru } },
  lng: initialLang(),
  fallbackLng: 'kk',
  interpolation: { escapeValue: false },
  returnNull: false,
});

i18n.on('languageChanged', (lng) => {
  document.documentElement.lang = lng;
  try {
    localStorage.setItem(STORAGE_KEY, lng);
  } catch {
    /* ignore */
  }
});

export function setLang(lang: Lang) {
  return i18n.changeLanguage(lang);
}

export default i18n;
