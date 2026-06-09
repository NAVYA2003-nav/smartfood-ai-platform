import { useState } from 'react';
import { motion } from 'framer-motion';
import { useSelector } from 'react-redux';
import api from '../../services/api';
import { useToast } from '../../components/common/Toast';
import Spinner from '../../components/common/Spinner';

const CERT_TYPES = {
  donor: [
    { key: 'donation', label: 'Donation Certificate', desc: 'Certificate for your latest food donation', icon: '🍱', color: 'bg-primary/10 text-primary border-primary/20' },
  ],
  ngo: [
    { key: 'ngo', label: 'NGO Recognition Certificate', desc: 'Partner recognition certificate for your organization', icon: '🏢', color: 'bg-orange/10 text-orange-600 border-orange/20' },
  ],
  volunteer: [
    { key: 'volunteer', label: 'Volunteer Certificate', desc: 'Recognition for your delivery service', icon: '🚴', color: 'bg-success/10 text-success-700 border-success/20' },
  ],
  admin: [
    { key: 'impact', label: 'Monthly Impact Report', desc: 'Full platform impact PDF report', icon: '📊', color: 'bg-accent/10 text-accent-600 border-accent/20' },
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

export default function CertificateDownload() {
  const toast = useToast();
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
      toast.success('Certificate downloaded!');
    } catch (err) {
      const msg = err?.response?.status === 404
        ? 'No data found for certificate generation'
        : 'Download failed. Please try again.';
      toast.error(msg);
    } finally {
      setLoading((l) => ({ ...l, [cert.key]: false }));
    }
  };

  return (
    <div className="p-6">
      <div className="mb-8">
        <h1 className="text-2xl font-extrabold text-secondary-900 dark:text-white">Certificates</h1>
        <p className="mt-1 text-sm text-secondary-500 dark:text-slate-400">Download your official SmartFood AI certificates and reports.</p>
      </div>

      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {certs.map((cert, i) => (
          <motion.div
            key={cert.key}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.08 }}
            className="glass-card p-6 transition-all hover:shadow-card-hover hover:-translate-y-0.5"
          >
            <div className={`mb-4 inline-flex h-14 w-14 items-center justify-center rounded-2xl border text-3xl ${cert.color}`}>
              {cert.icon}
            </div>
            <h3 className="font-bold text-secondary-900 dark:text-white mb-1">{cert.label}</h3>
            <p className="text-sm text-secondary-500 dark:text-slate-400 mb-5">{cert.desc}</p>
            <button
              onClick={() => handleDownload(cert)}
              disabled={loading[cert.key]}
              className="btn-primary w-full text-sm"
            >
              {loading[cert.key] ? <Spinner size={16} /> : (
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3" />
                </svg>
              )}
              {loading[cert.key] ? 'Generating…' : 'Download PDF'}
            </button>
          </motion.div>
        ))}
      </div>

      {certs.length === 0 && (
        <div className="text-center py-16">
          <span className="text-5xl mb-4 block">📄</span>
          <p className="text-secondary-500 dark:text-slate-400">No certificates available for your role.</p>
        </div>
      )}

      <div className="mt-8 glass-card p-6 border-l-4 border-primary">
        <div className="flex items-start gap-3">
          <span className="text-xl">🔐</span>
          <div>
            <p className="font-semibold text-secondary-900 dark:text-white text-sm">Verified Certificates</p>
            <p className="text-xs text-secondary-500 dark:text-slate-400 mt-1">All SmartFood AI certificates are digitally generated and can be verified at smartfoodai.com/verify</p>
          </div>
        </div>
      </div>
    </div>
  );
}
