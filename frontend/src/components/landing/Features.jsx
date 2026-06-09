import { motion } from 'framer-motion';

const FEATURES = [
  {
    title: 'AI Matching',
    desc: 'Smart priority scoring pairs every donation with the NGO that needs it most — based on distance, urgency, quantity and demand.',
    icon: 'M12 2 4 7v6c0 5 3.5 8.5 8 9 4.5-.5 8-4 8-9V7l-8-5Z',
    tone: 'text-primary bg-primary/10',
  },
  {
    title: 'Hunger Prediction',
    desc: 'Predictive models highlight hunger hotspots and future demand areas before shortages happen.',
    icon: 'M3 3v18h18M7 15l3-4 3 3 5-7',
    tone: 'text-accent bg-accent/10',
  },
  {
    title: 'Smart Routing',
    desc: 'Route optimisation factors in distance, live traffic and volunteer availability for the fastest delivery.',
    icon: 'M9 20H4v-5M20 4h-5l-7 7-4 4M15 9l5-5',
    tone: 'text-warning bg-warning/10',
  },
  {
    title: 'Real-Time Tracking',
    desc: 'Follow every pickup and delivery live on the map — donors, NGOs and volunteers always know the status.',
    icon: 'M12 21c-4-4-7-7.5-7-11a7 7 0 0 1 14 0c0 3.5-3 7-7 11Z M12 11.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z',
    tone: 'text-success bg-success/10',
  },
  {
    title: 'Heatmap Analytics',
    desc: 'Visualise donation density, hunger zones and delivery coverage across cities with live heatmaps.',
    icon: 'M3 21h18M5 21V7l7-4 7 4v14M9 9h.01M9 13h.01M9 17h.01M15 9h.01M15 13h.01M15 17h.01',
    tone: 'text-danger bg-danger/10',
  },
  {
    title: 'Live Notifications',
    desc: 'Instant Socket.io-powered alerts for new donations, NGO acceptance, assignments and deliveries.',
    icon: 'M15 17h5l-1.4-1.4A2 2 0 0 1 18 14.2V11a6 6 0 0 0-4-5.65V5a2 2 0 1 0-4 0v.35A6 6 0 0 0 6 11v3.2a2 2 0 0 1-.6 1.4L4 17h5m6 0v1a3 3 0 1 1-6 0v-1m6 0H9',
    tone: 'text-primary bg-primary/10',
  },
];

const Features = () => (
  <section id="features" className="bg-white/50 dark:bg-white/[0.02] px-6 py-24">
    <div className="mx-auto max-w-7xl">
      <div className="mx-auto max-w-2xl text-center">
        <span className="text-xs font-bold uppercase tracking-[0.25em] text-accent">Platform features</span>
        <h2 className="section-heading mt-3">Everything you need to fight food waste, intelligently</h2>
        <p className="section-subheading mx-auto">
          Built with the same real-time, data-driven foundations as the apps you use every day —
          purpose-built for social impact.
        </p>
      </div>

      <div className="mt-16 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {FEATURES.map((feature, i) => (
          <motion.div
            key={feature.title}
            initial={{ opacity: 0, y: 28 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-60px' }}
            transition={{ duration: 0.5, delay: (i % 3) * 0.1 }}
            className="glass-card group p-6 transition-transform duration-300 hover:-translate-y-1.5"
          >
            <span className={`grid h-12 w-12 place-items-center rounded-xl ${feature.tone} transition-transform duration-300 group-hover:scale-110`}>
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <path d={feature.icon} />
              </svg>
            </span>
            <h3 className="mt-5 text-lg font-bold text-secondary-900 dark:text-white">{feature.title}</h3>
            <p className="mt-2 text-sm leading-relaxed text-secondary-500 dark:text-slate-400">{feature.desc}</p>
          </motion.div>
        ))}
      </div>
    </div>
  </section>
);

export default Features;
