import { useTranslation } from 'react-i18next';

// Volunteer-side delivery lifecycle: Assigned -> Accepted -> Picked Up -> In
// Transit -> Delivered (+ Cancelled). Distinct from Donation's STATUS_STYLES —
// `stage` is the additive vocabulary the volunteer controller derives
// (server's `deriveStage` / STAGE_LABELS), not the raw Delivery.status enum.
const STAGE_STYLES = {
  assigned: 'bg-secondary-200/60 text-secondary-500 border-secondary-300 dark:bg-white/5 dark:text-slate-400 dark:border-white/10',
  accepted: 'bg-primary/10 text-primary border-primary/30',
  picked_up: 'bg-accent/10 text-accent-600 dark:text-accent-300 border-accent/30',
  in_transit: 'bg-warning/10 text-warning border-warning/30',
  delivered: 'bg-success/10 text-success border-success/30',
  cancelled: 'bg-danger/10 text-danger border-danger/30',
};

// `label` (server-generated English text, e.g. STAGE_LABELS in
// volunteerController.js) is only a fallback for an unrecognised stage —
// translation always takes priority so the badge respects the active language.
const StageBadge = ({ stage, label, className = '' }) => {
  const { t } = useTranslation();
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${STAGE_STYLES[stage] || STAGE_STYLES.assigned} ${className}`}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden="true" />
      {t(`volunteer.stageLabel.${stage}`, label || stage)}
    </span>
  );
};

export default StageBadge;
