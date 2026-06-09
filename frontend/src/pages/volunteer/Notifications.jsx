import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { Bell, BellRing, CheckCheck, ChevronLeft, ChevronRight } from 'lucide-react';
import { fetchNotifications, markRead, markAllRead } from '../../store/slices/notificationSlice';

const PRIORITY_DOT = {
  low: 'bg-secondary-300 dark:bg-slate-600',
  normal: 'bg-primary',
  high: 'bg-warning',
  urgent: 'bg-danger',
};

const formatRelative = (date) => {
  const diffMs = Date.now() - new Date(date).getTime();
  const minutes = Math.round(diffMs / 60000);
  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.round(hours / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
};

/**
 * Same shared notification feed/store as the NGO side (one Notification model,
 * `recipient = req.user._id`) — these are exactly the events Module 5's
 * Socket.io layer creates: New Delivery Assigned, Delivery Accepted, Pickup
 * Started, Delivery Completed. Each one deep-links into Live Navigation for
 * its delivery rather than a (non-existent, out-of-spec) delivery detail route.
 */
const Notifications = () => {
  const dispatch = useDispatch();
  const { items, pagination, unreadCount, status } = useSelector((state) => state.notifications);
  const [page, setPage] = useState(1);

  useEffect(() => {
    dispatch(fetchNotifications({ page, limit: 15 }));
  }, [dispatch, page]);

  const isLoading = status === 'loading' && !items.length;

  const handleClick = (notification) => {
    if (!notification.isRead) dispatch(markRead(notification._id));
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-primary">
            <Bell size={14} aria-hidden="true" /> Notifications
          </p>
          <h1 className="mt-1 text-2xl font-extrabold text-secondary-900 dark:text-white sm:text-3xl">Stay in the loop</h1>
          <p className="mt-1 text-sm text-secondary-500 dark:text-slate-400">
            {unreadCount > 0 ? `You have ${unreadCount} unread notification${unreadCount === 1 ? '' : 's'}.` : "You're all caught up."}
          </p>
        </div>
        {unreadCount > 0 && (
          <button type="button" onClick={() => dispatch(markAllRead())} className="btn-secondary !px-4 !py-2.5 text-sm">
            <CheckCheck size={16} aria-hidden="true" /> Mark all as read
          </button>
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
            <p className="text-sm text-secondary-500 dark:text-slate-400">
              No notifications yet — new delivery assignments, acceptances and status updates will land here.
            </p>
          </div>
        ) : (
          <ul className="space-y-2">
            {items.map((notification) => {
              const content = (
                <div
                  className={`flex items-start gap-3 rounded-xl border px-4 py-3.5 transition-colors ${
                    notification.isRead
                      ? 'border-secondary-200/60 bg-white/40 dark:border-white/5 dark:bg-white/[0.01]'
                      : 'border-primary/30 bg-primary/5 dark:border-primary/30 dark:bg-primary/10'
                  }`}
                >
                  <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${PRIORITY_DOT[notification.priority] || PRIORITY_DOT.normal}`} aria-hidden="true" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      {!notification.isRead && <BellRing size={14} className="text-primary" aria-hidden="true" />}
                      <p className="truncate text-sm font-semibold text-secondary-900 dark:text-white">{notification.title}</p>
                    </div>
                    <p className="mt-0.5 text-sm text-secondary-500 dark:text-slate-400">{notification.message}</p>
                    <p className="mt-1 text-xs text-secondary-400 dark:text-slate-500">{formatRelative(notification.createdAt)}</p>
                  </div>
                </div>
              );

              return (
                <li key={notification._id}>
                  {notification.relatedDelivery ? (
                    <Link to={`/volunteer/navigation?delivery=${notification.relatedDelivery}`} onClick={() => handleClick(notification)}>
                      {content}
                    </Link>
                  ) : (
                    <button type="button" onClick={() => handleClick(notification)} className="block w-full text-left">
                      {content}
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        )}

        {pagination.totalPages > 1 && (
          <div className="mt-6 flex items-center justify-between border-t border-secondary-200/70 pt-4 dark:border-white/10">
            <p className="text-xs text-secondary-400 dark:text-slate-500">
              Page {pagination.page} of {pagination.totalPages}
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
