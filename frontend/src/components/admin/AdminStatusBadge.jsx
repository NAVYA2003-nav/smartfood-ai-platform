import { useTranslation } from 'react-i18next';
import { deriveUserStatus, STATUS_STYLES } from './userStatus';

const AdminStatusBadge = ({ user, className = '' }) => {
  const { t } = useTranslation();
  const status = deriveUserStatus(user);
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${STATUS_STYLES[status]} ${className}`}>
      <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden="true" />
      {t(`accountStatus.${status}`)}
    </span>
  );
};

export default AdminStatusBadge;
