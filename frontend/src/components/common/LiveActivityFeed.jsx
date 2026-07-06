import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { Activity, Soup, Truck, UserCheck, Bell, MapPin, CheckCircle2 } from 'lucide-react';

const EVENT_CONFIG = {
  'donation:new': { icon: Soup, color: 'text-primary', bg: 'bg-primary/10', labelKey: 'activity.events.newDonation' },
  'donation:accepted': { icon: CheckCircle2, color: 'text-success', bg: 'bg-success/10', labelKey: 'activity.events.ngoAccepted' },
  'delivery:assigned': { icon: Truck, color: 'text-orange-500', bg: 'bg-orange-500/10', labelKey: 'activity.events.deliveryAssigned' },
  'delivery:completed': { icon: CheckCircle2, color: 'text-success', bg: 'bg-success/10', labelKey: 'activity.events.delivered' },
  'volunteer:location_update': { icon: MapPin, color: 'text-blue-500', bg: 'bg-blue-500/10', labelKey: 'activity.events.volunteerMoved' },
  'user:joined': { icon: UserCheck, color: 'text-blue-500', bg: 'bg-blue-500/10', labelKey: 'activity.events.userJoined' },
  default: { icon: Bell, color: 'text-secondary-400', bg: 'bg-secondary-100 dark:bg-white/5', labelKey: 'activity.events.default' },
};

const MAX_FEED = 20;

function formatTime(date, t) {
  const diff = Math.floor((Date.now() - new Date(date).getTime()) / 1000);
  if (diff < 60) return t('activity.justNow');
  if (diff < 3600) return t('activity.minutesAgo', { count: Math.floor(diff / 60) });
  return t('activity.hoursAgo', { count: Math.floor(diff / 3600) });
}

/**
 * Props:
 *   socket       — Socket.io client instance (from useSocket())
 *   events       — array of Socket.io event names to subscribe to
 *   formatEvent  — fn(eventName, payload) => { title, detail } — how to render each event
 *   title        — widget heading (default "Live Activity")
 *   maxVisible   — how many items to show (default 8)
 *   initialItems — pre-populated items from DB (shown before live events arrive)
 */
export default function LiveActivityFeed({ socket, events = [], formatEvent, title, maxVisible = 8, initialItems = [] }) {
  const { t } = useTranslation();
  const [feed, setFeed] = useState(initialItems);
  const [pulse, setPulse] = useState(false);
  const pulseRef = useRef(null);
  const seededRef = useRef(false);

  useEffect(() => {
    // Only seed once — don't reset the feed every time the parent re-renders
    if (initialItems.length && !seededRef.current) {
      seededRef.current = true;
      setFeed(initialItems);
    }
  }, [initialItems]);

  useEffect(() => {
    if (!socket) return;

    const handlers = {};

    events.forEach((eventName) => {
      const handler = (payload) => {
        const { title: evTitle, detail } = formatEvent ? formatEvent(eventName, payload) : { title: eventName, detail: '' };
        const item = {
          id: `${eventName}-${Date.now()}-${Math.random()}`,
          eventName,
          title: evTitle,
          detail,
          timestamp: new Date(),
        };
        setFeed((prev) => [item, ...prev].slice(0, MAX_FEED));
        // Pulse indicator
        setPulse(true);
        clearTimeout(pulseRef.current);
        pulseRef.current = setTimeout(() => setPulse(false), 1500);
      };
      handlers[eventName] = handler;
      socket.on(eventName, handler);
    });

    return () => {
      events.forEach((eventName) => socket.off(eventName, handlers[eventName]));
      clearTimeout(pulseRef.current);
    };
  }, [socket, events, formatEvent]);

  const visible = feed.slice(0, maxVisible);
  const cfg = (name) => EVENT_CONFIG[name] || EVENT_CONFIG.default;

  return (
    <div className="glass-card p-5">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="inline-flex items-center gap-2 text-base font-bold text-secondary-900 dark:text-white">
          <Activity size={16} className="text-primary" aria-hidden="true" />
          {title || t('activity.liveActivity')}
        </h2>
        <div className="flex items-center gap-2">
          {feed.length > 0 && (
            <span className="text-xs text-secondary-400 dark:text-slate-500">{t('activity.eventsCount', { count: feed.length })}</span>
          )}
          <span
            className={`h-2.5 w-2.5 rounded-full transition-colors duration-300 ${pulse ? 'bg-success shadow-[0_0_6px_#06D6A0]' : 'bg-secondary-300 dark:bg-slate-600'}`}
            title={pulse ? t('activity.detected') : t('activity.listening')}
          />
        </div>
      </div>

      <div className="space-y-2" style={{ minHeight: '3rem' }}>
        {visible.length === 0 ? (
          <p className="py-6 text-center text-sm text-secondary-400 dark:text-slate-500">
            {t('activity.listeningEvents')}
          </p>
        ) : (
          <AnimatePresence initial={false}>
            {visible.map((item) => {
              const { icon: Icon, color, bg } = cfg(item.eventName);
              return (
                <motion.div
                  key={item.id}
                  initial={{ opacity: 0, x: -12 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.22 }}
                  className="flex items-start gap-2.5 rounded-xl border border-secondary-200/60 bg-white/40 px-3.5 py-2.5 dark:border-white/5 dark:bg-white/[0.02]"
                >
                  <span className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${bg}`}>
                    <Icon size={13} className={color} aria-hidden="true" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-secondary-900 dark:text-white">{item.title}</p>
                    {item.detail && (
                      <p className="truncate text-xs text-secondary-400 dark:text-slate-500">{item.detail}</p>
                    )}
                  </div>
                  <span className="shrink-0 text-[10px] text-secondary-400 dark:text-slate-500">
                    {formatTime(item.timestamp, t)}
                  </span>
                </motion.div>
              );
            })}
          </AnimatePresence>
        )}
      </div>
    </div>
  );
}
