import { Phone, Mail, Building2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import Modal from '../common/Modal';

const ContactDonorModal = ({ open, onClose, donor, foodName }) => {
  const { t } = useTranslation();
  return (
  <Modal open={open} onClose={onClose} title={t('cards.contactDonorTitle')} maxWidthClassName="max-w-md">
    {donor ? (
      <div className="space-y-4">
        <div className="flex items-center gap-3">
          <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-gradient-to-br from-primary to-accent text-base font-bold text-white">
            {donor.name?.charAt(0)?.toUpperCase() || 'D'}
          </span>
          <div className="min-w-0">
            <p className="truncate text-base font-bold text-secondary-900 dark:text-white">{donor.name}</p>
            {donor.donorProfile?.organizationName && (
              <p className="inline-flex items-center gap-1.5 truncate text-sm text-secondary-500 dark:text-slate-400">
                <Building2 size={14} aria-hidden="true" /> {donor.donorProfile.organizationName}
              </p>
            )}
          </div>
        </div>

        {foodName && (
          <p className="rounded-xl bg-primary/5 px-4 py-2.5 text-sm text-secondary-600 dark:bg-white/5 dark:text-slate-300">
            {t('cards.regardingLabel')} <span className="font-semibold text-secondary-900 dark:text-white">{foodName}</span>
          </p>
        )}

        <div className="space-y-2.5">
          {donor.phone ? (
            <a
              href={`tel:${donor.phone}`}
              className="flex items-center gap-3 rounded-xl border border-secondary-200/70 px-4 py-3 text-sm font-semibold text-secondary-700 transition-colors hover:border-primary/40 hover:bg-primary/5 hover:text-primary dark:border-white/10 dark:text-slate-200 dark:hover:bg-white/5"
            >
              <Phone size={17} aria-hidden="true" /> {donor.phone}
            </a>
          ) : (
            <p className="text-sm text-secondary-400 dark:text-slate-500">{t('cards.noPhone')}</p>
          )}
          {donor.email && (
            <a
              href={`mailto:${donor.email}`}
              className="flex items-center gap-3 rounded-xl border border-secondary-200/70 px-4 py-3 text-sm font-semibold text-secondary-700 transition-colors hover:border-primary/40 hover:bg-primary/5 hover:text-primary dark:border-white/10 dark:text-slate-200 dark:hover:bg-white/5"
            >
              <Mail size={17} aria-hidden="true" /> {donor.email}
            </a>
          )}
        </div>
      </div>
    ) : (
      <p className="text-sm text-secondary-500 dark:text-slate-400">{t('cards.donorUnavailable')}</p>
    )}
  </Modal>
  );
};

export default ContactDonorModal;
