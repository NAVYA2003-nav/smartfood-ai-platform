import { motion } from 'framer-motion';
import AnimatedCounter from './AnimatedCounter';

const STATS = [
  {
    label: 'Food Saved',
    value: 186,
    suffix: ' tons',
    icon: 'M3 7h18M3 12h18M3 17h18',
    tone: 'text-success bg-success/10',
  },
  {
    label: 'Meals Served',
    value: 2400000,
    suffix: '+',
    icon: 'M12 2 4 7v6c0 5 3.5 8.5 8 9 4.5-.5 8-4 8-9V7l-8-5Z',
    tone: 'text-primary bg-primary/10',
  },
  {
    label: 'Active NGOs',
    value: 320,
    suffix: '+',
    icon: 'M3 21h18M5 21V7l7-4 7 4v14M9 9h.01M9 13h.01M9 17h.01M15 9h.01M15 13h.01M15 17h.01',
    tone: 'text-accent bg-accent/10',
  },
  {
    label: 'Active Donors',
    value: 5400,
    suffix: '+',
    icon: 'M4 21v-2a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v2M14 7a4 4 0 1 0-8 0 4 4 0 0 0 8 0ZM18 21v-2a4 4 0 0 0-2.5-3.7M15 3.3a4 4 0 0 1 0 7.4',
    tone: 'text-warning bg-warning/10',
  },
  {
    label: 'Active Volunteers',
    value: 1950,
    suffix: '+',
    icon: 'm12 2 2.4 7.2H22l-6 4.4 2.3 7.1-6.3-4.5-6.3 4.5 2.3-7.1-6-4.4h7.6Z',
    tone: 'text-danger bg-danger/10',
  },
];

const LiveStats = () => (
  <section id="impact" className="relative -mt-12 px-6">
    <div className="mx-auto max-w-7xl">
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: '-60px' }}
        transition={{ duration: 0.5 }}
        className="glass-card grid grid-cols-2 gap-6 p-6 sm:grid-cols-3 lg:grid-cols-5 lg:p-8"
      >
        {STATS.map((stat, i) => (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.4, delay: i * 0.08 }}
            className="flex flex-col items-center gap-3 text-center sm:items-start sm:text-left"
          >
            <span className={`grid h-11 w-11 place-items-center rounded-xl ${stat.tone}`}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <path d={stat.icon} />
              </svg>
            </span>
            <div>
              <p className="text-2xl font-extrabold text-secondary-900 dark:text-white sm:text-3xl">
                <AnimatedCounter value={stat.value} suffix={stat.suffix} />
              </p>
              <p className="text-xs font-medium text-secondary-500 dark:text-slate-400 sm:text-sm">{stat.label}</p>
            </div>
          </motion.div>
        ))}
      </motion.div>
    </div>
  </section>
);

export default LiveStats;
