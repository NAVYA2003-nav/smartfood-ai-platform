import { motion } from 'framer-motion';
import AnimatedCounter from '../landing/AnimatedCounter';

const TONES = {
  primary: 'from-primary to-primary-700',
  accent: 'from-accent to-accent-600',
  success: 'from-success to-emerald-600',
  warning: 'from-warning to-amber-600',
};

const StatCard = ({ label, value, prefix = '', suffix = '', icon: Icon, tone = 'primary', hint }) => (
  <motion.div
    initial={{ opacity: 0, y: 12 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ duration: 0.3 }}
    className="glass-card flex items-center gap-4 px-5 py-5"
  >
    <span className={`grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-gradient-to-br ${TONES[tone] || TONES.primary} text-white shadow-glow`}>
      {Icon ? <Icon size={22} aria-hidden="true" /> : null}
    </span>
    <div className="min-w-0">
      <p className="text-sm font-medium text-secondary-500 dark:text-slate-400">{label}</p>
      <p className="text-2xl font-extrabold tracking-tight text-secondary-900 dark:text-white">
        <AnimatedCounter value={Number(value) || 0} prefix={prefix} suffix={suffix} />
      </p>
      {hint && <p className="mt-0.5 text-xs text-secondary-400 dark:text-slate-500">{hint}</p>}
    </div>
  </motion.div>
);

export default StatCard;
