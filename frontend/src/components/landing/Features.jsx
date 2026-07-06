import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Download, Smartphone, MonitorSmartphone, CheckCircle2, ArrowRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import api from '../../services/api';

const FEATURES = [
  { key: 'aiMatching', icon: 'M12 2 4 7v6c0 5 3.5 8.5 8 9 4.5-.5 8-4 8-9V7l-8-5Z', tone: 'text-primary bg-primary/10' },
  { key: 'hungerPrediction', icon: 'M3 3v18h18M7 15l3-4 3 3 5-7', tone: 'text-accent bg-accent/10' },
  { key: 'smartRouting', icon: 'M9 20H4v-5M20 4h-5l-7 7-4 4M15 9l5-5', tone: 'text-warning bg-warning/10' },
  {
    key: 'realtimeTracking',
    icon: 'M12 21c-4-4-7-7.5-7-11a7 7 0 0 1 14 0c0 3.5-3 7-7 11Z M12 11.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z',
    tone: 'text-success bg-success/10',
  },
  {
    key: 'heatmapAnalytics',
    icon: 'M3 21h18M5 21V7l7-4 7 4v14M9 9h.01M9 13h.01M9 17h.01M15 9h.01M15 13h.01M15 17h.01',
    tone: 'text-danger bg-danger/10',
  },
  {
    key: 'liveNotifications',
    icon: 'M15 17h5l-1.4-1.4A2 2 0 0 1 18 14.2V11a6 6 0 0 0-4-5.65V5a2 2 0 1 0-4 0v.35A6 6 0 0 0 6 11v3.2a2 2 0 0 1-.6 1.4L4 17h5m6 0v1a3 3 0 1 1-6 0v-1m6 0H9',
    tone: 'text-primary bg-primary/10',
  },
];

const APP_HIGHLIGHT_KEYS = ['offline', 'push', 'shortcut', 'fullscreen'];

export default function Features() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [dlInfo, setDlInfo] = useState(null);
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    api.get('/download/info')
      .then(({ data }) => setDlInfo(data.data))
      .catch(() => setDlInfo({ apkAvailable: false, pwaAvailable: true }));
  }, []);

  const handleDownload = () => {
    if (dlInfo?.apkAvailable) {
      setDownloading(true);
      // Trigger browser download directly — the backend streams the APK binary
      const link = document.createElement('a');
      link.href = '/api/download/apk';
      link.download = 'SmartFoodAI.apk';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setTimeout(() => setDownloading(false), 2000);
    } else {
      navigate('/download-app');
    }
  };

  return (
    <section id="features" className="bg-white/50 dark:bg-white/[0.02] px-6 py-24">
      <div className="mx-auto max-w-7xl">
        {/* Section header */}
        <div className="mx-auto max-w-2xl text-center">
          <span className="text-xs font-bold uppercase tracking-[0.25em] text-accent">{t('features.eyebrow')}</span>
          <h2 className="section-heading mt-3">{t('features.heading')}</h2>
          <p className="section-subheading mx-auto">
            {t('features.subheading')}
          </p>
        </div>

        {/* Feature cards */}
        <div className="mt-16 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((feature, i) => (
            <motion.div
              key={feature.key}
              initial={{ opacity: 0, y: 28 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-60px' }}
              transition={{ duration: 0.5, delay: (i % 3) * 0.1 }}
              className="glass-card group p-6 transition-transform duration-300 hover:-translate-y-1.5"
            >
              <span className={`grid h-12 w-12 place-items-center rounded-xl ${feature.tone} transition-transform duration-300 group-hover:scale-110`}>
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <path d={feature.icon} />
                </svg>
              </span>
              <h3 className="mt-5 text-lg font-bold text-secondary-900 dark:text-white">{t(`features.items.${feature.key}.title`)}</h3>
              <p className="mt-2 text-sm leading-relaxed text-secondary-500 dark:text-slate-400">{t(`features.items.${feature.key}.desc`)}</p>
            </motion.div>
          ))}
        </div>

        {/* ── Download App Banner ─────────────────────────────────────── */}
        <motion.div
          initial={{ opacity: 0, y: 32 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-60px' }}
          transition={{ duration: 0.6, delay: 0.15 }}
          className="mt-16 overflow-hidden rounded-3xl border border-primary/20 bg-gradient-to-br from-primary/8 via-transparent to-orange/8 p-px dark:border-primary/30"
        >
          <div className="rounded-3xl bg-white/70 px-8 py-10 backdrop-blur-xl dark:bg-secondary-900/70 sm:px-12 sm:py-12">
            <div className="flex flex-col items-center gap-10 lg:flex-row lg:items-center lg:justify-between">

              {/* Left — copy */}
              <div className="max-w-xl text-center lg:text-left">
                <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-primary/25 bg-primary/8 px-4 py-1.5">
                  <Smartphone size={14} className="text-primary" aria-hidden="true" />
                  <span className="text-xs font-bold uppercase tracking-wider text-primary">
                    {dlInfo?.apkAvailable ? t('features.androidAvailable') : t('nav.getApp')}
                  </span>
                </div>

                <h2 className="text-3xl font-extrabold text-secondary-900 dark:text-white sm:text-4xl">
                  {t('features.pocketTitle')}
                </h2>
                <p className="mt-3 text-base text-secondary-500 dark:text-slate-400">
                  {dlInfo?.apkAvailable
                    ? t('features.downloadDescApk', { size: dlInfo.apkSizeMB })
                    : t('features.downloadDescPwa')}
                </p>

                {/* Highlights */}
                <ul className="mt-5 grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {APP_HIGHLIGHT_KEYS.map((key) => (
                    <li key={key} className="flex items-center gap-2 text-sm text-secondary-600 dark:text-slate-300">
                      <CheckCircle2 size={15} className="shrink-0 text-success" aria-hidden="true" />
                      {t(`features.highlights.${key}`)}
                    </li>
                  ))}
                </ul>

                {/* CTA buttons */}
                <div className="mt-8 flex flex-wrap items-center gap-3 justify-center lg:justify-start">
                  <button
                    onClick={handleDownload}
                    disabled={downloading}
                    className="btn-primary inline-flex items-center gap-2 px-7 py-3.5 text-base disabled:opacity-70"
                  >
                    <Download size={18} aria-hidden="true" />
                    {downloading
                      ? t('features.downloading')
                      : dlInfo?.apkAvailable
                        ? t('features.downloadApkSize', { size: dlInfo.apkSizeMB })
                        : t('features.downloadApp')}
                  </button>

                  <Link
                    to="/download-app"
                    className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline"
                  >
                    {t('features.allInstallOptions')} <ArrowRight size={15} aria-hidden="true" />
                  </Link>
                </div>

                {/* APK not yet available notice */}
                {!dlInfo?.apkAvailable && dlInfo !== null && (
                  <p className="mt-4 text-xs text-secondary-400 dark:text-slate-500">
                    {t('features.apkComingSoon')}
                  </p>
                )}
              </div>

              {/* Right — phone mockup */}
              <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                whileInView={{ opacity: 1, scale: 1 }}
                viewport={{ once: true }}
                transition={{ duration: 0.6, delay: 0.25 }}
                className="relative shrink-0"
                aria-hidden="true"
              >
                <div className="relative mx-auto w-48 sm:w-56">
                  {/* Phone shell */}
                  <div className="relative rounded-[2.5rem] border-[3px] border-secondary-200 bg-white shadow-2xl dark:border-white/20 dark:bg-secondary-800">
                    {/* Notch */}
                    <div className="absolute inset-x-0 top-3 flex justify-center">
                      <div className="h-4 w-20 rounded-full bg-secondary-100 dark:bg-secondary-700" />
                    </div>
                    {/* Screen content */}
                    <div className="px-4 pb-6 pt-10">
                      {/* App header bar */}
                      <div className="flex items-center gap-2 rounded-xl bg-primary/10 px-3 py-2">
                        <span className="text-xl">🍱</span>
                        <div>
                          <p className="text-[10px] font-bold text-primary">SmartFood AI</p>
                          <p className="text-[8px] text-secondary-400">● Live</p>
                        </div>
                      </div>
                      {/* Mock stat cards */}
                      <div className="mt-3 grid grid-cols-2 gap-2">
                        {[
                          { key: 'donations', val: '129', color: 'bg-primary/10 text-primary' },
                          { key: 'meals', val: '4.2K', color: 'bg-success/10 text-success' },
                          { key: 'ngos', val: '16', color: 'bg-orange-500/10 text-orange-500' },
                          { key: 'delivered', val: '98%', color: 'bg-accent/10 text-accent' },
                        ].map((s) => (
                          <div key={s.key} className={`rounded-lg px-2 py-2 text-center ${s.color}`}>
                            <p className="text-sm font-extrabold">{s.val}</p>
                            <p className="text-[9px] font-medium opacity-80">{t(`features.mockLabels.${s.key}`)}</p>
                          </div>
                        ))}
                      </div>
                      {/* Mock activity row */}
                      <div className="mt-3 space-y-1.5">
                        {['donated', 'assigned', 'delivered'].map((key) => (
                          <div key={key} className="rounded-lg bg-secondary-50 px-2.5 py-1.5 dark:bg-white/5">
                            <p className="text-[9px] font-medium text-secondary-600 dark:text-slate-300">{t(`features.mockActivity.${key}`)}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Floating badge */}
                  <div className="absolute -right-6 top-8 rounded-2xl border border-success/20 bg-success/10 px-3 py-2 text-center shadow-lg">
                    <MonitorSmartphone size={16} className="mx-auto text-success" />
                    <p className="mt-0.5 text-[10px] font-bold text-success">{t('features.pwaReady')}</p>
                  </div>

                  {/* Glow */}
                  <div className="pointer-events-none absolute -inset-4 rounded-full bg-primary/10 blur-3xl" />
                </div>
              </motion.div>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
