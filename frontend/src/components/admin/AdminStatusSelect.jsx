import { useState } from 'react';
import { useDispatch } from 'react-redux';
import { useTranslation } from 'react-i18next';
import { ChevronDown } from 'lucide-react';
import { deriveAccountStatus, STATUS_STYLES, nextStatusOptions } from './userStatus';
import { updateUserStatus, clearAdminFeedback } from '../../store/slices/adminSlice';

// Same pill markup/classes as the old read-only AdminStatusBadge, but backed
// by a real <select> so the badge itself is the editable control — no layout
// change, just "Active" gains a chevron and becomes clickable.
const AdminStatusSelect = ({ user, className = '' }) => {
  const { t } = useTranslation();
  const dispatch = useDispatch();
  const [saving, setSaving] = useState(false);

  const current = deriveAccountStatus(user);
  const options = nextStatusOptions(user);

  const handleChange = (e) => {
    const next = e.target.value;
    if (!next || next === current) return;
    dispatch(clearAdminFeedback());
    setSaving(true);
    dispatch(updateUserStatus({ id: user._id, status: next })).finally(() => setSaving(false));
  };

  return (
    <span className={`relative inline-flex items-center gap-1.5 rounded-full border py-1 pl-3 pr-6 text-xs font-semibold ${STATUS_STYLES[current]} ${className}`}>
      <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-current" aria-hidden="true" />
      <select
        value={current}
        disabled={saving || options.length === 0}
        onChange={handleChange}
        aria-label={t('accountStatus.changeStatus')}
        className="absolute inset-0 h-full w-full cursor-pointer appearance-none bg-transparent pl-6 pr-6 text-xs font-semibold text-current outline-none disabled:cursor-default"
      >
        <option value={current}>{t(`accountStatus.${current}`)}</option>
        {options.map((s) => (
          <option key={s} value={s}>{t(`accountStatus.${s}`)}</option>
        ))}
      </select>
      <span className="pointer-events-none relative">{t(`accountStatus.${current}`)}</span>
      <ChevronDown size={12} className="pointer-events-none absolute right-2 shrink-0" aria-hidden="true" />
    </span>
  );
};

export default AdminStatusSelect;
