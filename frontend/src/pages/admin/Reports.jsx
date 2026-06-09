import { useState } from 'react';
import { FileText, Download, FileSpreadsheet, Loader2, Soup, Truck, Building2, HandHeart } from 'lucide-react';
import Alert from '../../components/common/Alert';
import { exportReport } from '../../services/adminService';

const REPORT_TYPES = [
  {
    type: 'donations',
    label: 'Donations',
    description: 'All donations with donor, NGO, volunteer, food item, status and meal count.',
    icon: Soup,
    tone: 'from-primary to-primary/70',
  },
  {
    type: 'deliveries',
    label: 'Deliveries',
    description: 'Every delivery with donor, NGO, volunteer, food item, status and timestamps.',
    icon: Truck,
    tone: 'from-accent to-accent/70',
  },
  {
    type: 'ngos',
    label: 'NGOs',
    description: 'Partner organisations with capacity, meals distributed and approval status.',
    icon: Building2,
    tone: 'from-sky-500 to-sky-500/70',
  },
  {
    type: 'volunteers',
    label: 'Volunteers',
    description: 'Volunteer roster with vehicle type, completed deliveries, rating and points.',
    icon: HandHeart,
    tone: 'from-violet-500 to-violet-500/70',
  },
];

const Reports = () => {
  const [loadingKey, setLoadingKey] = useState(null);
  const [error, setError] = useState(null);
  const [lastExported, setLastExported] = useState(null);

  const handleExport = async (type, format) => {
    const key = `${type}_${format}`;
    setLoadingKey(key);
    setError(null);
    try {
      await exportReport(type, format);
      setLastExported({ type, format, at: new Date() });
    } catch (err) {
      setError(err?.response?.data?.message || err?.message || 'Export failed — please try again.');
    } finally {
      setLoadingKey(null);
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-primary">
          <FileText size={14} aria-hidden="true" /> Reports
        </p>
        <h1 className="mt-1 text-2xl font-extrabold text-secondary-900 dark:text-white sm:text-3xl">Export platform data</h1>
        <p className="mt-2 max-w-2xl text-sm text-secondary-500 dark:text-slate-400">
          Generate up-to-date CSV or PDF reports for any data type. Each export is built fresh from the live
          database — up to 1,000 records per report, sorted newest first.
        </p>
      </div>

      {error && <Alert variant="error">{error}</Alert>}

      {lastExported && (
        <Alert variant="success">
          {lastExported.type.charAt(0).toUpperCase() + lastExported.type.slice(1)} report exported as{' '}
          {lastExported.format.toUpperCase()} at {lastExported.at.toLocaleTimeString()}.
        </Alert>
      )}

      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
        {REPORT_TYPES.map(({ type, label, description, icon: Icon, tone }) => (
          <div key={type} className="glass-card flex flex-col gap-4 overflow-hidden p-5">
            <div className={`flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br ${tone} text-white shadow-glow`}>
              <Icon size={22} aria-hidden="true" />
            </div>
            <div className="flex-1">
              <h2 className="font-bold text-secondary-900 dark:text-white">{label}</h2>
              <p className="mt-1 text-xs text-secondary-500 dark:text-slate-400">{description}</p>
            </div>
            <div className="flex flex-col gap-2 border-t border-secondary-200/70 pt-4 dark:border-white/10">
              <button
                type="button"
                disabled={!!loadingKey}
                onClick={() => handleExport(type, 'csv')}
                className="btn-secondary flex items-center justify-center gap-2 !py-2 text-xs"
              >
                {loadingKey === `${type}_csv` ? (
                  <Loader2 size={14} className="animate-spin" aria-hidden="true" />
                ) : (
                  <FileSpreadsheet size={14} aria-hidden="true" />
                )}
                {loadingKey === `${type}_csv` ? 'Generating…' : 'Export CSV'}
              </button>
              <button
                type="button"
                disabled={!!loadingKey}
                onClick={() => handleExport(type, 'pdf')}
                className="btn-primary flex items-center justify-center gap-2 !py-2 text-xs"
              >
                {loadingKey === `${type}_pdf` ? (
                  <Loader2 size={14} className="animate-spin" aria-hidden="true" />
                ) : (
                  <Download size={14} aria-hidden="true" />
                )}
                {loadingKey === `${type}_pdf` ? 'Generating…' : 'Export PDF'}
              </button>
            </div>
          </div>
        ))}
      </div>

      <div className="glass-card p-6">
        <h2 className="text-sm font-bold text-secondary-900 dark:text-white">Notes</h2>
        <ul className="mt-3 space-y-1.5 text-sm text-secondary-500 dark:text-slate-400">
          <li>• CSV files open directly in Excel, Google Sheets or any text editor.</li>
          <li>• PDF reports are formatted in landscape A4 and include up to 1,000 rows per page.</li>
          <li>• Every export is recorded in the Audit Logs with the acting admin's name.</li>
          <li>• Data is sourced live from the database — exports reflect the state at the moment of generation.</li>
        </ul>
      </div>
    </div>
  );
};

export default Reports;
