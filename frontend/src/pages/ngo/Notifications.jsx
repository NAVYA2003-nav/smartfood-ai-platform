import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { useTranslation } from 'react-i18next';
import { Bell, BellRing, CheckCheck, ChevronLeft, ChevronRight, Trash2, X } from 'lucide-react';
import { fetchNotifications, markRead, markAllRead, deleteNotif, deleteAllNotifs } from '../../store/slices/notificationSlice';
import { getNotificationText } from '../../utils/notificationText';

const PRIORITY_DOT = {
  low: 'bg-secondary-300 dark:bg-slate-600',
  normal: 'bg-primary',
  high: 'bg-warning',
  urgent: 'bg-danger',
};

const formatRelative = (t, date) => {
  const diffMs = Date.now() - new Date(date).getTime();
  const minutes = Math.round(diffMs / 60000);
  if (minutes < 1) return t('notifications.justNow');
  if (minutes < 60) return t('notifications.minutesAgo', { count: minutes });
  const hours = Math.round(minutes / 60);
  if (hours < 24) return t('notifications.hoursAgo', { count: hours });
  const days = Math.round(hours / 24);
  if (days < 7) return t('notifications.daysAgo', { count: days });
  return new Date(date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
};

const Notifications = () => {
  const dispatch = useDispatch();
  const { t } = useTranslation();
  const { items, pagination, unreadCount, status } = useSelector((state) => state.notifications);
  const [page, setPage] = useState(1);

  useEffect(() => {
    dispatch(fetchNotifications({ page, limit: 15 }));
  }, [dispatch, page]);

  const isLoading = status === 'loading' && !items.length;

  const handleClick = (notification) => {
    if (!notification.isRead) dispatch(markRead(notification._id));
  };

  const handleDelete = (e, id) => {
    e.preventDefault();
    e.stopPropagation();
    dispatch(deleteNotif(id));
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-primary">
            <Bell size={14} aria-hidden="true" /> {t('notifications.title')}
          </p>
          <h1 className="mt-1 text-2xl font-extrabold text-secondary-900 dark:text-white sm:text-3xl">{t('notifications.title')}</h1>
          <p className="mt-1 text-sm text-secondary-500 dark:text-slate-400">
            {unreadCount > 0 ? t('notifications.unreadSummary', { count: unreadCount }) : t('notifications.allCaughtUp')}
          </p>
        </div>
        {items.length > 0 && (
          <div className="flex shrink-0 flex-wrap gap-2">
            {unreadCount > 0 && (
              <button type="button" onClick={() => dispatch(markAllRead())} className="btn-secondary !px-4 !py-2.5 text-sm">
                <CheckCheck size={16} aria-hidden="true" /> {t('notifications.markAllRead')}
              </button>
            )}
            <button
              type="button"
              onClick={() => { if (window.confirm(t('notifications.deleteAll') + '?')) dispatch(deleteAllNotifs()); }}
              className="btn-secondary !px-4 !py-2.5 text-sm text-danger hover:border-danger/40 hover:text-danger"
            >
              <Trash2 size={16} aria-hidden="true" /> {t('notifications.deleteAll')}
            </button>
          </div>
        )}
      </div>

      <div className="glass-card p-6">
        {isLoading ? (
          <div className="space-y-3">
            {Array.from({ length: 5 }).map((_, i) => <div key={i} className="skeleton h-16 w-full" />)}
          </div>
        ) : items.length === 0 ? (
          <div className="grid place-items-center gap-3 rounded-xl border border-dashed border-secondary-200 px-6 py-14 text-center dark:border-white/10">
            <Bell size={32} className="text-secondary-300 dark:text-slate-600" aria-hidden="true" />
            <p className="text-sm text-secondary-500 dark:text-slate-400">{t('notifications.noNotificationsHint')}</p>
          </div>
        ) : (
          <ul className="space-y-2">
            {items.map((notification) => {
              const { title, message } = getNotificationText(t, notification);
              const content = (
                <div
                  className={`flex items-start gap-3 rounded-xl border pr-10 px-4 py-3.5 transition-colors ${
                    notification.isRead
                      ? 'border-secondary-200/60 bg-white/40 dark:border-white/5 dark:bg-white/[0.01]'
                      : 'border-primary/30 bg-primary/5 dark:border-primary/30 dark:bg-primary/10'
                  }`}
                >
                  <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${PRIORITY_DOT[notification.priority] || PRIORITY_DOT.normal}`} aria-hidden="true" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      {!notification.isRead && <BellRing size={14} className="text-primary" aria-hidden="true" />}
                      <p className="truncate text-sm font-semibold text-secondary-900 dark:text-white">{title}</p>
                    </div>
                    <p className="mt-0.5 text-sm text-secondary-500 dark:text-slate-400">{message}</p>
                    <p className="mt-1 text-xs text-secondary-400 dark:text-slate-500">{formatRelative(t, notification.createdAt)}</p>
                  </div>
                </div>
              );

              return (
                <li key={notification._id} className="group relative">
                  {notification.relatedDonation ? (
                    <Link to={`/ngo/requests/${notification.relatedDonation}`} onClick={() => handleClick(notification)}>
                      {content}
                    </Link>
                  ) : (
                    <button type="button" onClick={() => handleClick(notification)} className="block w-full text-left">
                      {content}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={(e) => handleDelete(e, notification._id)}
                    className="absolute right-2 top-2 inline-flex items-center justify-center rounded-lg p-1.5 text-secondary-400 opacity-0 transition-opacity hover:bg-danger/10 hover:text-danger group-hover:opacity-100 dark:text-slate-500"
                    aria-label={t('notifications.deleteNotification')}
                  >
                    <X size={14} aria-hidden="true" />
                  </button>
                </li>
              );
            })}
          </ul>
        )}

        {pagination.totalPages > 1 && (
          <div className="mt-6 flex items-center justify-between border-t border-secondary-200/70 pt-4 dark:border-white/10">
            <p className="text-xs text-secondary-400 dark:text-slate-500">
              {t('notifications.pageOfTotalSimple', { page: pagination.page, totalPages: pagination.totalPages })}
            </p>
            <div className="flex gap-2">
              <button type="button" disabled={page <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))} className="btn-secondary !px-3 !py-2 text-sm disabled:cursor-not-allowed disabled:opacity-40">
                <ChevronLeft size={16} aria-hidden="true" />
              </button>
              <button type="button" disabled={page >= pagination.totalPages} onClick={() => setPage((p) => Math.min(pagination.totalPages, p + 1))} className="btn-secondary !px-3 !py-2 text-sm disabled:cursor-not-allowed disabled:opacity-40">
                <ChevronRight size={16} aria-hidden="true" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Notifications;
