import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Activity, Soup, Truck, UserCheck, Bell, MapPin } from 'lucide-react';

const EVENT_CONFIG = {
  'donation:new': {
    icon: Soup,
    color: 'text-primary',
    bg: 'bg-primary/10',
    label: 'New donation',
  },
  'delivery:assigned': {
    icon: Truck,
    color: 'text-success',
    bg: 'bg-success/10',
    label: 'Delivery assigned',
  },
  'volunteer:location_update': {
    icon: MapPin,
    color: 'text-orange-500',
    bg: 'bg-orange-500/10',
    label: 'Volunteer moved',
  },
  'user:joined': {
    icon: UserCheck,
    color: 'text-blue-500',
    bg: 'bg-blue-500/10',
    label: 'New user joined',
  },
  default: {
    icon: Bell,
    color: 'text-secondary-400',
    bg: 'bg-secondary-100 dark:bg-white/5',
    label: 'Activity',
  },
};

const MAX_FEED = 20;

function formatTime(date) {
  const diff = Math.floor((Date.now() - new Date(date).getTime()) / 1000);
  if (diff < 60) return 'just now';
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  return `${Math.floor(diff / 3600)}h ago`;
}

/**
 * Props:
 *   socket      — Socket.io client instance (from useSocket())
 *   events      — array of Socket.io event names to subscribe to
 *   formatEvent — fn(eventName, payload) => { title, detail } — how to render each event
 *   title       — widget heading (default "Live Activity")
 *   maxVisible  — how many items to show (default 8)
 */
export default function LiveActivityFeed({ socket, events = [], formatEvent, title = 'Live Activity', maxVisible = 8 }) {
  const [feed, setFeed] = useState([]);
  const [pulse, setPulse] = useState(false);
  const pulseRef = useRef(null);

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
          {title}
        </h2>
        <div className="flex items-center gap-2">
          {feed.length > 0 && (
            <span className="text-xs text-secondary-400 dark:text-slate-500">{feed.length} events</span>
          )}
          <span
            className={`h-2.5 w-2.5 rounded-full transition-colors duration-300 ${pulse ? 'bg-success shadow-[0_0_6px_#06D6A0]' : 'bg-secondary-300 dark:bg-slate-600'}`}
            title={pulse ? 'Activity detected' : 'Listening…'}
          />
        </div>
      </div>

      <div className="space-y-2" style={{ minHeight: '3rem' }}>
        {visible.length === 0 ? (
          <p className="py-6 text-center text-sm text-secondary-400 dark:text-slate-500">
            Waiting for live events…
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
                    {formatTime(item.timestamp)}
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
