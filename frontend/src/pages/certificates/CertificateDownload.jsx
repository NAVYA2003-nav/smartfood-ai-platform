import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import { useSelector } from 'react-redux';
import { Award, Download, Shield, Star, CheckCircle2 } from 'lucide-react';
import api from '../../services/api';
import { useToast } from '../../components/common/Toast';
import Spinner from '../../components/common/Spinner';

const CERT_TYPES = {
  donor: [
    {
      key: 'donation',
      accent: '#E23744',
      accentLight: '#FEF2F3',
      accentDark: 'rgba(226,55,68,0.12)',
      iconBg: 'from-primary to-red-600',
      seal: '🏅',
    },
  ],
  ngo: [
    {
      key: 'ngo',
      accent: '#FF6B35',
      accentLight: '#FFF4F0',
      accentDark: 'rgba(255,107,53,0.12)',
      iconBg: 'from-orange-500 to-orange-600',
      seal: '🏢',
    },
  ],
  volunteer: [
    {
      key: 'volunteer',
      accent: '#06D6A0',
      accentLight: '#F0FEFB',
      accentDark: 'rgba(6,214,160,0.12)',
      iconBg: 'from-success to-teal-600',
      seal: '🚴',
    },
  ],
  admin: [
    {
      key: 'impact',
      accent: '#FFD166',
      accentLight: '#FFFBEB',
      accentDark: 'rgba(255,209,102,0.15)',
      iconBg: 'from-accent to-yellow-500',
      seal: '📊',
    },
  ],
};

async function downloadCert(endpoint, filename) {
  const { data } = await api.get(endpoint, { responseType: 'blob' });
  const url = URL.createObjectURL(new Blob([data], { type: 'application/pdf' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function CertPreview({ t, cert }) {
  return (
    <div
      className="relative mb-5 overflow-hidden rounded-xl border-2 p-5"
      style={{ borderColor: cert.accent, background: cert.accentDark }}
    >
      {/* Corner decorations */}
      <div className="pointer-events-none absolute left-2 top-2 h-5 w-5 border-l-2 border-t-2 rounded-tl-sm opacity-60" style={{ borderColor: cert.accent }} />
      <div className="pointer-events-none absolute right-2 top-2 h-5 w-5 border-r-2 border-t-2 rounded-tr-sm opacity-60" style={{ borderColor: cert.accent }} />
      <div className="pointer-events-none absolute bottom-2 left-2 h-5 w-5 border-b-2 border-l-2 rounded-bl-sm opacity-60" style={{ borderColor: cert.accent }} />
      <div className="pointer-events-none absolute bottom-2 right-2 h-5 w-5 border-b-2 border-r-2 rounded-br-sm opacity-60" style={{ borderColor: cert.accent }} />

      <div className="text-center">
        <span className="text-3xl">{cert.seal}</span>
        <div className="mt-1.5 flex items-center justify-center gap-1">
          {[...Array(5)].map((_, i) => (
            <Star key={i} size={9} className="fill-current" style={{ color: cert.accent }} aria-hidden="true" />
          ))}
        </div>
        <p className="mt-2 text-xs font-extrabold uppercase tracking-widest" style={{ color: cert.accent }}>
          SmartFood AI
        </p>
        <p className="mt-1 text-sm font-bold text-secondary-900 dark:text-white leading-snug">{t(`certificates.types.${cert.key}.previewTitle`)}</p>
        <p className="mt-2 text-[11px] leading-relaxed text-secondary-500 dark:text-slate-400 px-2">
          {t(`certificates.types.${cert.key}.previewBody`)}
        </p>
        <div className="mt-3 flex items-center justify-center gap-1.5 text-[10px] font-semibold" style={{ color: cert.accent }}>
          <CheckCircle2 size={11} aria-hidden="true" />
          {t('certificates.digitallyVerified', { year: new Date().getFullYear() })}
        </div>
      </div>
    </div>
  );
}

export default function CertificateDownload() {
  const toast = useToast();
  const { t } = useTranslation();
  const user = useSelector((s) => s.auth.user);
  const [loading, setLoading] = useState({});

  const certs = CERT_TYPES[user?.role] || [];

  const handleDownload = async (cert) => {
    setLoading((l) => ({ ...l, [cert.key]: true }));
    try {
      let endpoint, filename;
      if (cert.key === 'donation') {
        endpoint = '/certificates/donation/latest';
        filename = 'donation-certificate.pdf';
      } else if (cert.key === 'volunteer') {
        endpoint = '/certificates/volunteer/me';
        filename = 'volunteer-certificate.pdf';
      } else if (cert.key === 'ngo') {
        endpoint = '/certificates/ngo/me';
        filename = 'ngo-certificate.pdf';
      } else if (cert.key === 'impact') {
        endpoint = '/certificates/impact-report';
        filename = 'smartfood-ai-impact-report.pdf';
      }
      await downloadCert(endpoint, filename);
      toast.success(t('certificates.download') + ' ✓');
    } catch (err) {
      const msg =
        err?.response?.status === 404
          ? t('certificates.errorNoData')
          : t('certificates.errorDownloadFailed');
      toast.error(msg);
    } finally {
      setLoading((l) => ({ ...l, [cert.key]: false }));
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-8">
      <div>
        <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-primary">
          <Award size={14} aria-hidden="true" /> {t('certificates.eyebrow')}
        </p>
        <h1 className="mt-1 text-2xl font-extrabold text-secondary-900 dark:text-white sm:text-3xl">
          {t('certificates.title')}
        </h1>
        <p className="mt-2 text-sm text-secondary-500 dark:text-slate-400">
          {t('certificates.pageSubtitle')}
        </p>
      </div>

      <div className="grid gap-6 sm:grid-cols-2">
        {certs.map((cert, i) => (
          <motion.div
            key={cert.key}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.1, duration: 0.4 }}
            className="glass-card overflow-hidden transition-all hover:shadow-card-hover hover:-translate-y-0.5"
          >
            {/* Header band */}
            <div
              className={`flex items-center gap-3 px-5 py-3.5 bg-gradient-to-r ${cert.iconBg}`}
            >
              <Award size={18} className="text-white" aria-hidden="true" />
              <span className="text-sm font-bold text-white tracking-wide">{t(`certificates.types.${cert.key}.label`)}</span>
            </div>

            <div className="p-5">
              <CertPreview t={t} cert={cert} />

              <p className="mb-4 text-xs text-secondary-500 dark:text-slate-400 leading-relaxed">
                {t(`certificates.types.${cert.key}.desc`)}
              </p>

              <button
                onClick={() => handleDownload(cert)}
                disabled={loading[cert.key]}
                className="btn-primary w-full text-sm"
                style={loading[cert.key] ? undefined : { background: `linear-gradient(135deg, ${cert.accent}, ${cert.accent}cc)` }}
              >
                {loading[cert.key] ? (
                  <Spinner size={16} />
                ) : (
                  <Download size={16} aria-hidden="true" />
                )}
                {loading[cert.key] ? t('common.loading') : t('certificates.download')}
              </button>
            </div>
          </motion.div>
        ))}
      </div>

      {certs.length === 0 && (
        <div className="empty-state">
          <Award size={36} className="text-secondary-300 dark:text-slate-600" aria-hidden="true" />
          <p className="text-sm text-secondary-500 dark:text-slate-400">{t('certificates.noneForRole')}</p>
        </div>
      )}

      {/* Verification note */}
      <div className="glass-card flex items-start gap-4 p-5">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
          <Shield size={18} aria-hidden="true" />
        </span>
        <div>
          <p className="font-semibold text-secondary-900 dark:text-white text-sm">{t('certificates.verifiedTitle')}</p>
          <p className="text-xs text-secondary-500 dark:text-slate-400 mt-0.5 leading-relaxed">
            {t('certificates.verifiedBody', { url: 'smartfoodai.com/verify' })}
          </p>
        </div>
      </div>
    </div>
  );
}
