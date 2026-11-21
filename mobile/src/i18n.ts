import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

import tr from './locales/tr.json';
import en from './locales/en.json';
import de from './locales/de.json';
import ar from './locales/ar.json';
import fr from './locales/fr.json';

export const LANGUAGES = [
  { code: 'tr', label: 'Türkçe', country: 'Türkiye', flag: '🇹🇷' },
  { code: 'en', label: 'English', country: 'UK / US', flag: '🇬🇧' },
  { code: 'de', label: 'Deutsch', country: 'Deutschland', flag: '🇩🇪' },
  { code: 'ar', label: 'العربية', country: 'العربية', flag: '🇸🇦' },
  { code: 'fr', label: 'Français', country: 'France', flag: '🇫🇷' },
];

const resources = {
  tr: { translation: tr },
  en: { translation: en },
  de: { translation: de },
  ar: { translation: ar },
  fr: { translation: fr },
};

i18n.use(initReactI18next).init({
  resources,
  lng: 'tr',
  fallbackLng: 'en',
  interpolation: {
    escapeValue: false,
  },
});

export default i18n;