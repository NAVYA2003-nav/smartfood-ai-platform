import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Helmet } from 'react-helmet-async';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Download, Smartphone, Monitor, Share2, Plus,
  CheckCircle2, Clock, Wifi, Bell, Zap, Home,
  AlertTriangle, Info, ChevronDown, ChevronUp,
  Star, HelpCircle, Package, Layers,
  Computer,
} from 'lucide-react';
import Navbar from '../components/common/Navbar';
import Footer from '../components/common/Footer';
import PageTransition from '../components/common/PageTransition';
import Spinner from '../components/common/Spinner';
import { usePWAInstall } from '../contexts/PWAInstallContext';
import { useToast } from '../components/common/Toast';
import api from '../services/api';

/* ── Static content ─────────────────────────────────────────────── */
// Icons + translation-key mapping — actual text comes from downloadPage.* via t()
// at render time (see PWA_BENEFIT_KEYS etc. below), so this stays language-agnostic.

const PWA_BENEFIT_KEYS = [
  { icon: Wifi,         key: 'offline' },
  { icon: Bell,         key: 'push' },
  { icon: Zap,          key: 'fast' },
  { icon: Home,         key: 'homescreen' },
  { icon: Monitor,      key: 'fullscreen' },
  { icon: CheckCircle2, key: 'free' },
];

const RELEASE_VERSION = '1.0.0';

/* ── Helpers ─────────────────────────────────────────────────────── */

function StepList({ steps }) {
  return (
    <ol className="space-y-3">
      {steps.map((text, i) => (
        <li key={i} className="flex items-start gap-3">
          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-primary">
            {i + 1}
          </span>
          <span className="text-sm leading-relaxed text-secondary-600 dark:text-slate-300">{text}</span>
        </li>
      ))}
    </ol>
  );
}

function FaqItem({ q, a }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="border-b border-secondary-100 dark:border-white/10 last:border-0">
      <button
        onClick={() => setOpen(v => !v)}
        className="flex w-full items-center justify-between gap-4 py-4 text-left"
      >
        <span className="text-sm font-semibold text-secondary-800 dark:text-white">{q}</span>
        {open
          ? <ChevronUp size={16} className="shrink-0 text-secondary-400" />
          : <ChevronDown size={16} className="shrink-0 text-secondary-400" />}
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.22 }}
            className="overflow-hidden"
          >
            <p className="pb-4 text-sm text-secondary-500 dark:text-slate-400">{a}</p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/* ── Main component ──────────────────────────────────────────────── */

export default function DownloadApp() {
  const { canInstall, isStandalone, install } = usePWAInstall();
  const { t } = useTranslation();
  const toast = useToast();
  const [dlInfo, setDlInfo] = useState(null);
  const [loading, setLoading] = useState(true);
  const [apiError, setApiError] = useState(false);
  const [downloadingApk, setDownloadingApk] = useState(false);
  const [downloadingWin, setDownloadingWin] = useState(false);
  const [showApkSteps, setShowApkSteps] = useState(false);

  const platform = useMemo(() => {
    const ua = navigator.userAgent;
    if (/Android/i.test(ua)) return 'android';
    if (/iPhone|iPad|iPod/i.test(ua)) return 'ios';
    if (/Windows/i.test(ua)) return 'windows';
    if (/Macintosh|Mac OS X/i.test(ua)) return 'mac';
    if (/Linux/i.test(ua)) return 'linux';
    return 'other';
  }, []);

  const isAndroid = platform === 'android';
  const isNonAndroidDesktop = platform === 'windows' || platform === 'mac' || platform === 'linux';

  useEffect(() => {
    api.get('/download/info')
      .then(({ data }) => { setDlInfo(data.data); setApiError(false); })
      .catch(() => setApiError(true))
      .finally(() => setLoading(false));
  }, []);

  // Normalise: new API shape has `android` object; old API has flat apkAvailable fields
  const androidInfo = dlInfo?.android ?? {
    available: dlInfo?.apkAvailable ?? false,
    sizeMB: dlInfo?.apkSizeMB,
    filename: dlInfo?.apkFilename ?? 'SmartFoodAI.apk',
    requirements: ['Android 5.0+', '~45 MB storage'],
  };
  const windowsInfo = dlInfo?.windows ?? { available: false };
  const version = dlInfo?.version ?? RELEASE_VERSION;

  const retryLoad = () => {
    setLoading(true);
    setApiError(false);
    api.get('/download/info')
      .then(({ data }) => { setDlInfo(data.data); setApiError(false); })
      .catch(() => setApiError(true))
      .finally(() => setLoading(false));
  };

  const triggerDownload = (url, filename, setLoading, successMsg, afterFn) => {
    setLoading(true);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => {
      setLoading(false);
      toast.success(successMsg);
      afterFn?.();
    }, 2500);
  };

  const handleApkDownload = () => {
    if (!androidInfo.available) return;
    triggerDownload(
      '/api/download/android',
      androidInfo.filename ?? 'SmartFoodAI.apk',
      setDownloadingApk,
      t('downloadPage.android.toastSuccess'),
      isAndroid ? () => setShowApkSteps(true) : undefined,
    );
  };

  const handleWindowsDownload = () => {
    if (!windowsInfo.available) return;
    triggerDownload(
      '/api/download/windows',
      windowsInfo.filename ?? 'SmartFoodAI-Setup.exe',
      setDownloadingWin,
      t('downloadPage.windows.toastSuccess'),
    );
  };

  const handlePwaInstall = () => install();

  return (
    <PageTransition>
      <Helmet>
        <title>{t('downloadPage.pageTitle')}</title>
        <meta name="description" content={t('downloadPage.metaDesc')} />
      </Helmet>

      <Navbar />

      <main className="mx-auto max-w-5xl px-6 pb-28 pt-36">

        {/* ── Hero ─────────────────────────────────────────────────── */}
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55 }}
          className="text-center"
        >
          <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-3xl bg-brand-gradient shadow-glow">
            <span className="text-4xl">🍱</span>
          </div>
          <h1 className="text-4xl font-extrabold text-secondary-900 dark:text-white sm:text-5xl">
            {t('downloadPage.heroPrefix')} <span className="gradient-text">SmartFood AI</span> {t('downloadPage.heroSuffix')}
          </h1>
          <p className="mx-auto mt-4 max-w-xl text-lg text-secondary-500 dark:text-slate-400">
            {t('downloadPage.heroSubtitle')}
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            {[
              { icon: Smartphone, labelKey: 'downloadPage.chipAndroid' },
              { icon: Computer,   labelKey: 'downloadPage.chipWindows' },
              { icon: Monitor,    labelKey: 'downloadPage.chipPwa' },
            ].map(({ icon: Icon, labelKey }) => (
              <span key={labelKey} className="inline-flex items-center gap-1.5 rounded-full border border-secondary-200 bg-secondary-50 px-3 py-1 text-xs font-medium text-secondary-600 dark:border-white/10 dark:bg-white/5 dark:text-slate-300">
                <Icon size={12} aria-hidden="true" />
                {t(labelKey)}
              </span>
            ))}
          </div>
        </motion.div>

        {/* ── Primary download cards ────────────────────────────────── */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="mt-12 grid gap-6 sm:grid-cols-2"
        >
          {/* ── Android APK ── */}
          <div className="glass-card relative overflow-hidden p-7">
            <div className="absolute inset-0 bg-gradient-to-br from-success/5 to-transparent" />
            <div className="relative">
              <div className="flex items-center gap-3">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-success/10">
                  <Smartphone size={22} className="text-success" aria-hidden="true" />
                </span>
                <div>
                  <h2 className="font-bold text-secondary-900 dark:text-white">{t('downloadPage.android.title')}</h2>
                  <p className="text-xs text-secondary-400 dark:text-slate-500">{t('downloadPage.android.subtitle')}</p>
                </div>
              </div>

              {loading ? (
                <div className="mt-6 flex items-center gap-2 text-sm text-secondary-400">
                  <Spinner size={14} /> {t('downloadPage.android.checkingAvailability')}
                </div>
              ) : androidInfo.available ? (
                <>
                  <div className="mt-5 space-y-1 text-sm text-secondary-600 dark:text-slate-300">
                    <p><span className="font-semibold">{t('downloadPage.android.version')}</span> {version}</p>
                    {androidInfo.sizeMB && <p><span className="font-semibold">{t('downloadPage.android.size')}</span> {androidInfo.sizeMB} MB</p>}
                    <p><span className="font-semibold">{t('downloadPage.android.requires')}</span> {t('downloadPage.android.requiresValue')}</p>
                  </div>

                  {isNonAndroidDesktop && (
                    <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-blue-200 bg-blue-50 px-4 py-3 dark:border-blue-800/50 dark:bg-blue-950/30">
                      <Info size={15} className="mt-0.5 shrink-0 text-blue-500" aria-hidden="true" />
                      <p className="text-xs text-blue-700 dark:text-blue-400">
                        {t('downloadPage.android.desktopWarning')}
                      </p>
                    </div>
                  )}

                  <button
                    onClick={handleApkDownload}
                    disabled={downloadingApk}
                    className="btn-primary mt-5 w-full justify-center gap-2 disabled:opacity-70"
                  >
                    <Download size={17} aria-hidden="true" />
                    {downloadingApk
                      ? t('downloadPage.android.startingDownload')
                      : `${t('downloadPage.android.downloadApk')}${androidInfo.sizeMB ? ` · ${androidInfo.sizeMB} MB` : ''}`}
                  </button>

                  <p className="mt-2.5 flex items-center gap-1.5 text-xs text-secondary-400 dark:text-slate-500">
                    <AlertTriangle size={12} className="shrink-0 text-orange-400" aria-hidden="true" />
                    {t('downloadPage.android.onlyAndroidNote')}
                  </p>

                  <AnimatePresence>
                    {isAndroid && showApkSteps && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.3 }}
                        className="mt-4 overflow-hidden rounded-xl border border-success/30 bg-success/5 px-4 py-4"
                      >
                        <p className="mb-3 text-xs font-bold uppercase tracking-widest text-success">
                          {t('downloadPage.android.installationSteps')}
                        </p>
                        <StepList steps={t('downloadPage.steps.apk', { returnObjects: true })} />
                      </motion.div>
                    )}
                  </AnimatePresence>
                </>
              ) : apiError ? (
                <>
                  <div className="mt-5 flex items-center gap-2 rounded-xl border border-orange-200 bg-orange-50 px-4 py-3 dark:border-orange-900/40 dark:bg-orange-900/20">
                    <AlertTriangle size={16} className="shrink-0 text-orange-500" aria-hidden="true" />
                    <p className="text-sm font-semibold text-orange-700 dark:text-orange-400">{t('downloadPage.android.couldNotReachServer')}</p>
                  </div>
                  <button onClick={retryLoad} className="btn-primary mt-4 w-full justify-center gap-2">
                    {t('downloadPage.android.retry')}
                  </button>
                </>
              ) : (
                <>
                  <div className="mt-5 flex items-center gap-2 rounded-xl border border-orange-200 bg-orange-50 px-4 py-3 dark:border-orange-900/40 dark:bg-orange-900/20">
                    <Clock size={16} className="shrink-0 text-orange-500" aria-hidden="true" />
                    <p className="text-sm font-semibold text-orange-700 dark:text-orange-400">{t('downloadPage.android.comingSoonTitle')}</p>
                  </div>
                  <p className="mt-3 text-sm text-secondary-500 dark:text-slate-400">
                    {t('downloadPage.android.comingSoonBody')}
                  </p>
                  <button disabled className="btn-primary mt-5 w-full cursor-not-allowed justify-center gap-2 opacity-50">
                    <Download size={17} aria-hidden="true" /> {t('downloadPage.android.comingSoon')}
                  </button>
                </>
              )}
            </div>
          </div>

          {/* ── Windows Desktop ── */}
          <div className="glass-card relative overflow-hidden p-7">
            <div className="absolute inset-0 bg-gradient-to-br from-blue-500/5 to-transparent" />
            <div className="relative">
              <div className="flex items-center gap-3">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-500/10">
                  <Computer size={22} className="text-blue-500" aria-hidden="true" />
                </span>
                <div>
                  <h2 className="font-bold text-secondary-900 dark:text-white">{t('downloadPage.windows.title')}</h2>
                  <p className="text-xs text-secondary-400 dark:text-slate-500">{t('downloadPage.windows.subtitle')}</p>
                </div>
              </div>

              {/* ── PWA primary action ── */}
              {isStandalone ? (
                <>
                  <div className="mt-5 flex items-center gap-2 rounded-xl border border-success/30 bg-success/5 px-4 py-3">
                    <CheckCircle2 size={16} className="shrink-0 text-success" aria-hidden="true" />
                    <p className="text-sm font-semibold text-success">{t('downloadPage.windows.installedTitle')}</p>
                  </div>
                  <p className="mt-2 text-xs text-secondary-500 dark:text-slate-400">
                    {t('downloadPage.windows.installedBody')}
                  </p>
                  <button
                    onClick={() => window.focus()}
                    className="btn-primary mt-4 w-full justify-center gap-2"
                    style={{ background: 'linear-gradient(135deg,#0078d4,#005a9e)' }}
                  >
                    <Monitor size={17} aria-hidden="true" /> {t('downloadPage.windows.openApp')}
                  </button>
                </>
              ) : canInstall ? (
                <>
                  <div className="mt-5 space-y-1 text-sm text-secondary-600 dark:text-slate-300">
                    <p><span className="font-semibold">{t('downloadPage.android.version')}</span> {version}</p>
                    <p><span className="font-semibold">{t('downloadPage.windows.type')}</span> {t('downloadPage.windows.typeValue')}</p>
                    <p><span className="font-semibold">{t('downloadPage.android.requires')}</span> {t('downloadPage.windows.requiresValue')}</p>
                  </div>
                  <button
                    onClick={handlePwaInstall}
                    className="btn-primary mt-5 w-full justify-center gap-2"
                    style={{ background: 'linear-gradient(135deg,#0078d4,#005a9e)' }}
                  >
                    <Plus size={17} aria-hidden="true" /> {t('downloadPage.windows.installBtn')}
                  </button>
                  <p className="mt-2.5 text-xs text-secondary-400 dark:text-slate-500">
                    {t('downloadPage.windows.installsToDesktopNote')}
                  </p>
                </>
              ) : (
                <>
                  <div className="mt-5 rounded-xl border border-blue-200 bg-blue-50 px-4 py-3 dark:border-blue-800/50 dark:bg-blue-950/30">
                    <p className="text-sm font-semibold text-blue-700 dark:text-blue-300 mb-1.5">{t('downloadPage.windows.installFromBrowserTitle')}</p>
                    <p className="text-xs text-blue-600 dark:text-blue-400 leading-relaxed">
                      {t('downloadPage.windows.installFromBrowserPre')} <strong>Chrome</strong> {t('common.or')} <strong>Edge</strong>
                      {t('downloadPage.windows.installFromBrowserPost')}
                    </p>
                  </div>
                  <a
                    href="/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-primary mt-4 flex w-full items-center justify-center gap-2"
                    style={{ background: 'linear-gradient(135deg,#0078d4,#005a9e)' }}
                  >
                    <Monitor size={17} aria-hidden="true" /> {t('downloadPage.windows.openInBrowserToInstall')}
                  </a>
                </>
              )}

              {/* ── Optional native EXE ── */}
              {windowsInfo.available ? (
                <div className="mt-5 border-t border-secondary-100 dark:border-white/10 pt-4">
                  <p className="mb-2 text-xs font-semibold text-secondary-500 dark:text-slate-400">{t('downloadPage.windows.alsoAvailable')}</p>
                  <button
                    onClick={handleWindowsDownload}
                    disabled={downloadingWin}
                    className="inline-flex items-center gap-2 text-sm text-blue-600 hover:underline disabled:opacity-50 dark:text-blue-400"
                  >
                    <Download size={14} aria-hidden="true" />
                    {downloadingWin
                      ? t('downloadPage.android.startingDownload')
                      : `${t('common.download')} SmartFoodAI-Setup.exe${windowsInfo.sizeMB ? ` (${windowsInfo.sizeMB} MB)` : ''}`}
                  </button>
                </div>
              ) : (
                <p className="mt-4 flex items-center gap-1.5 text-xs text-secondary-400 dark:text-slate-500">
                  <Info size={12} className="shrink-0" aria-hidden="true" />
                  {t('downloadPage.windows.nativeComingLater')}
                </p>
              )}
            </div>
          </div>
        </motion.div>

        {/* ── PWA card ─────────────────────────────────────────────────── */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15 }}
          className="glass-card relative mt-6 overflow-hidden p-7"
        >
          <div className="absolute inset-0 bg-gradient-to-br from-primary/5 to-transparent" />
          <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-4">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/10">
                <Monitor size={22} className="text-primary" aria-hidden="true" />
              </span>
              <div>
                <h2 className="font-bold text-secondary-900 dark:text-white">
                  {t('downloadPage.chipPwa')}
                  <span className="ml-2 inline-flex items-center rounded-full bg-success/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-success">
                    {t('downloadPage.pwaCard.badgeAvailableNow')}
                  </span>
                </h2>
                <p className="mt-0.5 text-sm text-secondary-500 dark:text-slate-400">
                  {t('downloadPage.pwaCard.subtitle')}
                </p>
              </div>
            </div>
            {canInstall ? (
              <button onClick={handlePwaInstall} className="btn-primary shrink-0 gap-2">
                <Plus size={17} aria-hidden="true" />
                {t('downloadPage.pwaCard.installNowBtn')}
              </button>
            ) : (
              <div className="rounded-xl border border-secondary-200 bg-secondary-50/60 px-4 py-3 text-xs font-medium text-secondary-500 dark:border-white/10 dark:bg-white/[0.04] dark:text-slate-400 sm:max-w-xs">
                {t('downloadPage.pwaCard.browserHintPre')} <strong>Chrome</strong>, <strong>Edge</strong> {t('downloadPage.pwaCard.browserHintMid')} <strong>Brave</strong> {t('downloadPage.pwaCard.browserHintPost')} <strong>Safari</strong>.
              </div>
            )}
          </div>
        </motion.div>

        {/* ── Why install ──────────────────────────────────────────────── */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="glass-card mt-8 p-8"
        >
          <h2 className="mb-6 flex items-center gap-2 text-xl font-bold text-secondary-900 dark:text-white">
            <Star size={20} className="text-yellow-500" aria-hidden="true" />
            {t('download.installNow')}
          </h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {PWA_BENEFIT_KEYS.map(({ icon: Icon, key }) => (
              <div key={key} className="flex items-start gap-3">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/10">
                  <Icon size={15} className="text-primary" aria-hidden="true" />
                </span>
                <span className="text-sm text-secondary-600 dark:text-slate-300">{t(`downloadPage.benefits.${key}`)}</span>
              </div>
            ))}
          </div>
        </motion.div>

        {/* ── System requirements ──────────────────────────────────────── */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.24 }}
          className="mt-8 grid gap-6 sm:grid-cols-2"
        >
          {[
            {
              icon: Smartphone,
              titleKey: 'androidTitle',
              color: 'text-success',
              bg: 'bg-success/10',
              reqKey: 'android',
              rowKeys: ['os', 'storage', 'ram', 'internet', 'camera', 'location'],
            },
            {
              icon: Computer,
              titleKey: 'windowsTitle',
              color: 'text-blue-500',
              bg: 'bg-blue-500/10',
              reqKey: 'windows',
              rowKeys: ['os', 'architecture', 'storage', 'ram', 'internet', 'display'],
            },
          ].map(({ icon: Icon, titleKey, color, bg, reqKey, rowKeys }) => (
            <div key={titleKey} className="glass-card p-6">
              <div className="mb-4 flex items-center gap-3">
                <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${bg}`}>
                  <Icon size={18} className={color} aria-hidden="true" />
                </span>
                <h3 className="font-bold text-secondary-900 dark:text-white">{t(`downloadPage.requirements.${titleKey}`)}</h3>
              </div>
              <dl className="space-y-2">
                {rowKeys.map((rowKey) => (
                  <div key={rowKey} className="flex justify-between gap-4 text-sm">
                    <dt className="shrink-0 font-medium text-secondary-500 dark:text-slate-400">{t(`downloadPage.requirements.labels.${rowKey}`)}</dt>
                    <dd className="text-right text-secondary-700 dark:text-slate-300">{t(`downloadPage.requirements.${reqKey}.${rowKey}`)}</dd>
                  </div>
                ))}
              </dl>
            </div>
          ))}
        </motion.div>

        {/* ── Installation guides ──────────────────────────────────────── */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.28 }}
          className="mt-10"
        >
          <h2 className="mb-6 flex items-center gap-2 text-xl font-bold text-secondary-900 dark:text-white">
            <Layers size={20} className="text-primary" aria-hidden="true" />
            {t('download.installGuide')}
          </h2>
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {[
              { icon: <Smartphone size={20} />, titleKey: 'androidApk',    stepsKey: 'apk' },
              { icon: <Computer size={20} />,   titleKey: 'windowsDesktop', stepsKey: 'windows' },
              { icon: <Smartphone size={20} />, titleKey: 'androidPwa',    stepsKey: 'androidPwa' },
              { icon: <Share2 size={20} />,     titleKey: 'iosSafari',     stepsKey: 'ios' },
              { icon: <Monitor size={20} />,    titleKey: 'desktopPwa',    stepsKey: 'desktopPwa' },
            ].map(({ icon, titleKey, stepsKey }, i) => (
              <motion.div
                key={titleKey}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3 + i * 0.05 }}
                className="glass-card p-6"
              >
                <div className="mb-5 flex items-center gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                    {icon}
                  </span>
                  <h3 className="font-bold text-secondary-900 dark:text-white">{t(`downloadPage.guides.${titleKey}`)}</h3>
                </div>
                <StepList steps={t(`downloadPage.steps.${stepsKey}`, { returnObjects: true })} />
              </motion.div>
            ))}
          </div>
        </motion.div>

        {/* ── Release notes ────────────────────────────────────────────── */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.35 }}
          className="glass-card mt-10 p-8"
        >
          <h2 className="mb-6 flex items-center gap-2 text-xl font-bold text-secondary-900 dark:text-white">
            <Package size={20} className="text-primary" aria-hidden="true" />
            {t('download.releaseNotes')}
          </h2>
          <div className="mb-6 last:mb-0">
            <div className="mb-3 flex flex-wrap items-center gap-2">
              <span className="rounded-lg bg-primary/10 px-2.5 py-1 text-sm font-bold text-primary">
                v{RELEASE_VERSION}
              </span>
              <span className="rounded-full bg-success/15 px-2 py-0.5 text-xs font-bold uppercase tracking-wide text-success">
                {t('downloadPage.release.badge')}
              </span>
              <span className="text-sm text-secondary-400 dark:text-slate-500">{t('downloadPage.release.date')}</span>
            </div>
            <ul className="space-y-1.5">
              {t('downloadPage.release.notes', { returnObjects: true }).map((note) => (
                <li key={note} className="flex items-start gap-2 text-sm text-secondary-600 dark:text-slate-300">
                  <CheckCircle2 size={14} className="mt-0.5 shrink-0 text-success" aria-hidden="true" />
                  {note}
                </li>
              ))}
            </ul>
          </div>
        </motion.div>

        {/* ── FAQ ──────────────────────────────────────────────────────── */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.38 }}
          className="glass-card mt-10 p-8"
        >
          <h2 className="mb-6 flex items-center gap-2 text-xl font-bold text-secondary-900 dark:text-white">
            <HelpCircle size={20} className="text-primary" aria-hidden="true" />
            {t('download.faq')}
          </h2>
          {t('downloadPage.faq', { returnObjects: true }).map((item) => (
            <FaqItem key={item.q} q={item.q} a={item.a} />
          ))}
        </motion.div>

        {/* ── Bottom CTA ───────────────────────────────────────────────── */}
        {canInstall && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.42 }}
            className="mt-12 text-center"
          >
            <button
              onClick={handlePwaInstall}
              className="btn-primary inline-flex items-center gap-2 px-10 py-4 text-base"
            >
              <Plus size={20} aria-hidden="true" />
              {t('downloadPage.bottomCta.install')}
            </button>
            <p className="mt-3 text-xs text-secondary-400 dark:text-slate-500">
              {t('downloadPage.bottomCta.note')}
            </p>
          </motion.div>
        )}
      </main>

      <Footer />
    </PageTransition>
  );
}
