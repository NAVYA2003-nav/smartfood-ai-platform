import { useCallback, useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Upload, FileText, AlertCircle, CheckCircle2, Eye, Users, Building2, Database, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import api from '../../services/api';
import Spinner from '../../components/common/Spinner';

const IMPORT_TYPES = [
  {
    key: 'ngos',
    icon: Building2,
    tone: 'text-primary bg-primary/10',
    endpoint: '/admin/import/ngos',
    sampleCsv: 'ngo_name,email,registration_number,capacity,address\nAsha Foundation,asha@ngo.org,NGO-2024-001,200,"Mumbai, Maharashtra"\nShree Sai NGO,shree@ngo.org,NGO-2024-002,150,"Pune, Maharashtra"',
  },
  {
    key: 'donors',
    icon: Users,
    tone: 'text-orange bg-orange/10',
    endpoint: '/admin/import/donors',
    sampleCsv: 'donor_name,email,donor_type,address\nGreen Leaf Restaurant,green@leaf.com,restaurant,"Andheri West, Mumbai"\nThe Grand Hotel,grand@hotel.com,hotel,"Bandra, Mumbai"',
  },
];

const Dropzone = ({ onFile, disabled }) => {
  const { t } = useTranslation();
  const inputRef = useRef(null);
  const [drag, setDrag] = useState(false);

  const handleFile = useCallback((file) => {
    if (!file) return;
    if (!file.name.match(/\.(csv|json)$/i)) {
      alert(t('admin.importCenterPage.onlyCsvJson'));
      return;
    }
    onFile(file);
  }, [onFile, t]);

  return (
    <div
      onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
      onDragLeave={() => setDrag(false)}
      onDrop={(e) => { e.preventDefault(); setDrag(false); handleFile(e.dataTransfer.files[0]); }}
      onClick={() => !disabled && inputRef.current?.click()}
      className={`flex cursor-pointer flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed p-10 transition-all ${
        drag ? 'border-primary bg-primary/5 scale-[1.01]' : 'border-secondary-200 dark:border-white/10 hover:border-primary/50'
      } ${disabled ? 'cursor-not-allowed opacity-50' : ''}`}
    >
      <input ref={inputRef} type="file" accept=".csv,.json" className="hidden" onChange={(e) => handleFile(e.target.files[0])} />
      <span className="grid h-14 w-14 place-items-center rounded-2xl bg-primary/10 text-primary">
        <Upload size={26} />
      </span>
      <div className="text-center">
        <p className="font-semibold text-secondary-800 dark:text-white">{t('admin.importCenterPage.dropHere')}</p>
        <p className="text-sm text-secondary-400 dark:text-slate-500">{t('admin.importCenterPage.clickToBrowse')}</p>
      </div>
    </div>
  );
};

const PreviewTable = ({ data, columns }) => (
  <div className="overflow-x-auto rounded-xl border border-secondary-200 dark:border-white/10">
    <table className="w-full text-xs">
      <thead className="bg-secondary-50 dark:bg-white/5">
        <tr>
          {columns.map((c) => (
            <th key={c} className="px-3 py-2 text-left font-bold text-secondary-600 dark:text-slate-300 whitespace-nowrap">{c}</th>
          ))}
        </tr>
      </thead>
      <tbody>
        {data.map((row, i) => (
          <tr key={i} className="border-t border-secondary-100 dark:border-white/5 odd:bg-secondary-50/30 dark:odd:bg-white/[0.02]">
            {columns.map((c) => (
              <td key={c} className="px-3 py-2 text-secondary-700 dark:text-slate-300 max-w-[180px] truncate">{row[c] || '—'}</td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  </div>
);

export default function ImportCenter() {
  const { t } = useTranslation();
  const [activeType, setActiveType] = useState('ngos');
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [importing, setImporting] = useState(false);
  const [result, setResult] = useState(null);
  const [summary, setSummary] = useState(null);
  const [previewing, setPreviewing] = useState(false);

  const type = IMPORT_TYPES.find((t) => t.key === activeType);

  useEffect(() => {
    api.get('/admin/import/summary').then(({ data }) => setSummary(data.data)).catch(() => {});
  }, [result]);

  const handleFile = useCallback((f) => {
    setFile(f);
    setPreview(null);
    setResult(null);
  }, []);

  const handlePreview = async () => {
    if (!file) return;
    setPreviewing(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const { data } = await api.post('/admin/import/preview', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      setPreview(data.data);
    } catch (err) {
      alert(err?.response?.data?.message || t('admin.importCenterPage.previewFailed'));
    } finally {
      setPreviewing(false);
    }
  };

  const handleImport = async () => {
    if (!file) return;
    setImporting(true);
    setResult(null);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const { data } = await api.post(type.endpoint, fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      setResult({ success: true, message: data.message, ...data.data });
    } catch (err) {
      setResult({ success: false, message: err?.response?.data?.message || t('admin.importCenterPage.importFailed') });
    } finally {
      setImporting(false);
    }
  };

  const reset = () => { setFile(null); setPreview(null); setResult(null); };

  return (
    <div className="space-y-8">
      {/* Header */}
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="glass-card bg-hero-gradient px-6 py-7">
        <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-primary">
          <Database size={14} /> {t('admin.importCenterPage.eyebrow')}
        </p>
        <h1 className="mt-2 text-2xl font-extrabold text-secondary-900 dark:text-white sm:text-3xl">
          {t('admin.importCenterPage.heading')}
        </h1>
        <p className="mt-1 text-sm text-secondary-500 dark:text-slate-400">
          {t('admin.importCenterPage.subheading')}
        </p>
      </motion.div>

      {/* DB Summary */}
      {summary && (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          {[
            { label: t('admin.importCenterPage.totalNgos'), value: summary.totalNGOs, icon: Building2, tone: 'bg-primary/10 text-primary' },
            { label: t('admin.importCenterPage.totalDonors'), value: summary.totalDonors, icon: Users, tone: 'bg-orange/10 text-orange-600' },
            { label: t('admin.importCenterPage.volunteers'), value: summary.totalVolunteers, icon: Users, tone: 'bg-success/10 text-success-600' },
            { label: t('admin.importCenterPage.donations'), value: summary.totalDonations, icon: Database, tone: 'bg-accent/10 text-accent-600' },
          ].map((s) => (
            <div key={s.label} className="glass-card flex items-center gap-4 p-5">
              <span className={`grid h-10 w-10 place-items-center rounded-xl ${s.tone}`}><s.icon size={18} /></span>
              <div>
                <p className="text-xl font-extrabold text-secondary-900 dark:text-white">{s.value.toLocaleString()}</p>
                <p className="text-xs text-secondary-400">{s.label}</p>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="grid gap-8 lg:grid-cols-3">
        {/* Left: Type selector + upload */}
        <div className="space-y-6 lg:col-span-2">
          {/* Type tabs */}
          <div className="glass-card p-6">
            <h2 className="mb-4 text-sm font-bold text-secondary-900 dark:text-white">{t('admin.importCenterPage.importType')}</h2>
            <div className="mb-6 flex gap-3">
              {IMPORT_TYPES.map((it) => (
                <button
                  key={it.key}
                  onClick={() => { setActiveType(it.key); reset(); }}
                  className={`flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold transition-all ${
                    activeType === it.key ? 'border-primary bg-primary/10 text-primary' : 'border-secondary-200 dark:border-white/10 text-secondary-600 dark:text-slate-300 hover:border-primary/50'
                  }`}
                >
                  <it.icon size={16} /> {t(`admin.importCenterPage.types.${it.key}.label`)}
                </button>
              ))}
            </div>

            <p className="mb-4 rounded-xl bg-secondary-50 dark:bg-white/5 px-4 py-3 text-xs text-secondary-600 dark:text-slate-400">
              {t(`admin.importCenterPage.types.${type.key}.desc`)}
            </p>

            <Dropzone onFile={handleFile} disabled={importing} />

            {file && (
              <div className="mt-4 flex items-center justify-between rounded-xl border border-secondary-200 dark:border-white/10 bg-secondary-50 dark:bg-white/5 px-4 py-3">
                <span className="flex items-center gap-2 text-sm font-medium text-secondary-800 dark:text-white">
                  <FileText size={16} className="text-primary" />
                  {file.name} <span className="text-secondary-400">({(file.size / 1024).toFixed(1)} KB)</span>
                </span>
                <button onClick={reset} className="text-secondary-400 hover:text-danger"><X size={16} /></button>
              </div>
            )}

            {file && (
              <div className="mt-4 flex gap-3">
                <button onClick={handlePreview} disabled={previewing} className="btn-secondary flex-1 text-sm">
                  {previewing ? <Spinner size={14} /> : <Eye size={14} />}
                  {previewing ? t('admin.importCenterPage.loading') : t('admin.importCenterPage.preview')}
                </button>
                <button onClick={handleImport} disabled={importing || !file} className="btn-primary flex-1 text-sm">
                  {importing ? <Spinner size={14} /> : <Upload size={14} />}
                  {importing ? t('admin.importCenterPage.importing') : t('admin.importCenterPage.runImport')}
                </button>
              </div>
            )}
          </div>

          {/* Preview table */}
          <AnimatePresence>
            {preview && (
              <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="glass-card p-6">
                <div className="mb-3 flex items-center justify-between">
                  <h3 className="font-bold text-secondary-900 dark:text-white">{t('admin.importCenterPage.previewFirstRows', { total: preview.totalRows })}</h3>
                  <span className="badge badge-primary">{t('admin.importCenterPage.detected', { type: preview.detectedType })}</span>
                </div>
                <PreviewTable data={preview.sample} columns={preview.columns} />
              </motion.div>
            )}
          </AnimatePresence>

          {/* Result */}
          <AnimatePresence>
            {result && (
              <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                className={`flex items-start gap-3 rounded-2xl border p-5 ${result.success ? 'border-success/20 bg-success/5' : 'border-danger/20 bg-danger/5'}`}
              >
                {result.success ? <CheckCircle2 size={20} className="text-success mt-0.5 flex-shrink-0" /> : <AlertCircle size={20} className="text-danger mt-0.5 flex-shrink-0" />}
                <div>
                  <p className={`font-semibold ${result.success ? 'text-success-600 dark:text-success' : 'text-danger'}`}>{result.message}</p>
                  {result.success && (
                    <div className="mt-2 flex gap-4 text-sm">
                      <span className="text-success">✓ {t('admin.importCenterPage.created', { count: result.created })}</span>
                      <span className="text-secondary-400">⟳ {t('admin.importCenterPage.skipped', { count: result.skipped })}</span>
                      {result.errors?.length > 0 && <span className="text-warning">⚠ {t('admin.importCenterPage.errorsCount', { count: result.errors.length })}</span>}
                    </div>
                  )}
                  {result.errors?.length > 0 && (
                    <ul className="mt-2 space-y-0.5 text-xs text-danger/80">
                      {result.errors.slice(0, 5).map((e, i) => <li key={i}>• {e.row}: {e.reason}</li>)}
                      {result.errors.length > 5 && <li>{t('admin.importCenterPage.andMoreErrors', { count: result.errors.length - 5 })}</li>}
                    </ul>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Right: Instructions */}
        <div className="glass-card h-fit p-6">
          <h3 className="mb-4 font-bold text-secondary-900 dark:text-white">{t('admin.importCenterPage.sampleCsvFormat')}</h3>
          <pre className="rounded-xl bg-secondary-900 p-4 text-[11px] text-green-400 overflow-x-auto no-scrollbar whitespace-pre-wrap break-all">
            {type.sampleCsv}
          </pre>

          <div className="mt-6 space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-widest text-secondary-400">{t('admin.importCenterPage.howItWorks')}</h4>
            {['upload', 'clickPreview', 'clickImport', 'duplicates', 'errors'].map((key, i) => (
              <div key={key} className="flex items-start gap-2.5 text-sm text-secondary-600 dark:text-slate-300">
                <span className="flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full bg-primary/10 text-[10px] font-bold text-primary">{i + 1}</span>
                {t(`admin.importCenterPage.steps.${key}`)}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
