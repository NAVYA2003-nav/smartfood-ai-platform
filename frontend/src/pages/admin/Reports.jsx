import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  FileText, Download, FileSpreadsheet, Loader2,
  Soup, Truck, Building2, HandHeart,
  Leaf, Trash2, Brain, BarChart3,
} from 'lucide-react';
import Alert from '../../components/common/Alert';
import { exportReport } from '../../services/adminService';

const REPORT_TYPES = [
  { type: 'donations', icon: Soup, tone: 'from-primary to-primary/70' },
  { type: 'deliveries', icon: Truck, tone: 'from-accent to-accent/70' },
  { type: 'ngos', icon: Building2, tone: 'from-sky-500 to-sky-500/70' },
  { type: 'volunteers', icon: HandHeart, tone: 'from-violet-500 to-violet-500/70' },
  { type: 'environmental', icon: Leaf, tone: 'from-emerald-500 to-emerald-500/70' },
  { type: 'food_waste', icon: Trash2, tone: 'from-orange-500 to-orange-500/70' },
  { type: 'ai_accuracy', icon: Brain, tone: 'from-fuchsia-500 to-fuchsia-500/70' },
];

const FORMATS = [
  { value: 'csv',   label: 'CSV',         icon: FileSpreadsheet, className: 'btn-secondary' },
  { value: 'pdf',   label: 'PDF',         icon: Download,        className: 'btn-primary' },
  { value: 'excel', label: 'Excel (.xlsx)', icon: BarChart3,     className: 'btn-secondary' },
];

const MIME = {
  csv:   'text/csv',
  pdf:   'application/pdf',
  excel: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
};

const EXT = { csv: 'csv', pdf: 'pdf', excel: 'xlsx' };

const Reports = () => {
  const { t } = useTranslation();
  const [loadingKey, setLoadingKey] = useState(null);
  const [error, setError] = useState(null);
  const [lastExported, setLastExported] = useState(null);

  const handleExport = async (type, format) => {
    const key = `${type}_${format}`;
    setLoadingKey(key);
    setError(null);
    try {
      await exportReport(type, format, MIME[format], EXT[format]);
      setLastExported({ type, format, at: new Date() });
    } catch (err) {
      setError(err?.response?.data?.message || err?.message || t('admin.reportsPage.exportFailed'));
    } finally {
      setLoadingKey(null);
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-primary">
          <FileText size={14} aria-hidden="true" /> {t('admin.reportsPage.eyebrow')}
        </p>
        <h1 className="mt-1 text-2xl font-extrabold text-secondary-900 dark:text-white sm:text-3xl">
          {t('admin.reportsPage.heading')}
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-secondary-500 dark:text-slate-400">
          {t('admin.reportsPage.subheading')}
        </p>
      </div>

      {error && <Alert variant="error">{error}</Alert>}

      {lastExported && (
        <Alert variant="success">
          {t('admin.reportsPage.exportedNotice', {
            type: t(`admin.reportsPage.types.${lastExported.type}.label`),
            format: lastExported.format.toUpperCase(),
            time: lastExported.at.toLocaleTimeString(),
          })}
        </Alert>
      )}

      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
        {REPORT_TYPES.map(({ type, icon: Icon, tone }) => (
          <div key={type} className="glass-card flex flex-col gap-4 overflow-hidden p-5">
            <div className={`flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br ${tone} text-white shadow-glow`}>
              <Icon size={22} aria-hidden="true" />
            </div>
            <div className="flex-1">
              <h2 className="font-bold text-secondary-900 dark:text-white">{t(`admin.reportsPage.types.${type}.label`)}</h2>
              <p className="mt-1 text-xs text-secondary-500 dark:text-slate-400">{t(`admin.reportsPage.types.${type}.desc`)}</p>
            </div>
            <div className="flex flex-col gap-2 border-t border-secondary-200/70 pt-4 dark:border-white/10">
              {FORMATS.map(({ value, label: fLabel, icon: FIcon, className }) => (
                <button
                  key={value}
                  type="button"
                  disabled={!!loadingKey}
                  onClick={() => handleExport(type, value)}
                  className={`${className} flex items-center justify-center gap-2 !py-2 text-xs`}
                >
                  {loadingKey === `${type}_${value}` ? (
                    <Loader2 size={14} className="animate-spin" aria-hidden="true" />
                  ) : (
                    <FIcon size={14} aria-hidden="true" />
                  )}
                  {loadingKey === `${type}_${value}` ? t('admin.reportsPage.generating') : t('admin.reportsPage.exportBtn', { format: fLabel })}
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>

      <div className="glass-card p-6">
        <h2 className="text-sm font-bold text-secondary-900 dark:text-white">{t('admin.reportsPage.notesTitle')}</h2>
        <ul className="mt-3 space-y-1.5 text-sm text-secondary-500 dark:text-slate-400">
          <li>• {t('admin.reportsPage.notes.csv')}</li>
          <li>• {t('admin.reportsPage.notes.pdf')}</li>
          <li>• {t('admin.reportsPage.notes.excel')}</li>
          <li>• {t('admin.reportsPage.notes.audit')}</li>
          <li>• {t('admin.reportsPage.notes.live')}</li>
        </ul>
      </div>
    </div>
  );
};

export default Reports;
