import { useTranslation } from 'react-i18next';

const LANGUAGES = [
  { code: 'en', label: 'English', flag: '🇬🇧' },
  { code: 'kn', label: 'ಕನ್ನಡ',  flag: '🇮🇳' },
  { code: 'hi', label: 'हिन्दी', flag: '🇮🇳' },
  { code: 'te', label: 'తెలుగు', flag: '🇮🇳' },
];

export default function LanguageSwitcher() {
  const { i18n } = useTranslation();
  const current = i18n.language?.slice(0, 2) || 'en';

  const handleChange = (e) => {
    const code = e.target.value;
    i18n.changeLanguage(code);
    localStorage.setItem('sf_language', code);
  };

  return (
    <select
      value={current}
      onChange={handleChange}
      aria-label={i18n.t('common.selectLanguage')}
      className="rounded-lg border border-secondary-200 bg-white/70 px-2 py-1.5 text-xs font-medium text-secondary-700 backdrop-blur transition-colors hover:border-primary focus:outline-none focus:ring-2 focus:ring-primary/30 dark:border-white/15 dark:bg-white/5 dark:text-slate-300 dark:hover:border-violet-400"
    >
      {LANGUAGES.map(({ code, label, flag }) => (
        <option key={code} value={code}>
          {flag} {label}
        </option>
      ))}
    </select>
  );
}
