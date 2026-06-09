import { motion } from 'framer-motion';

const STEPS = [
  {
    step: '01',
    title: 'Upload Food',
    desc: 'Donors snap a photo, add quantity, category and pickup details — listed in under a minute.',
    icon: 'M12 4v16m8-8H4',
    tone: 'from-primary to-primary-700',
  },
  {
    step: '02',
    title: 'AI Matches NGO',
    desc: 'Our AI engine scores nearby NGOs by distance, urgency, demand and capacity to find the best fit.',
    icon: 'M13 2 3 14h7l-1 8 10-12h-7l1-8Z',
    tone: 'from-accent to-accent-700',
  },
  {
    step: '03',
    title: 'Volunteer Assigned',
    desc: 'A nearby volunteer is auto-assigned with an optimised pickup-to-dropoff route.',
    icon: 'M9 20H4v-5M20 4h-5l-7 7-4 4M15 9l5-5',
    tone: 'from-warning to-orange-600',
  },
  {
    step: '04',
    title: 'Food Delivered',
    desc: 'Live GPS tracking follows every delivery until meals reach the NGO — just like a delivery app.',
    icon: 'M5 13 9 17 19 7',
    tone: 'from-success to-emerald-700',
  },
];

const HowItWorks = () => (
  <section id="how-it-works" className="px-6 py-24">
    <div className="mx-auto max-w-7xl">
      <div className="mx-auto max-w-2xl text-center">
        <span className="text-xs font-bold uppercase tracking-[0.25em] text-primary">How it works</span>
        <h2 className="section-heading mt-3">From surplus to served, in four simple steps</h2>
        <p className="section-subheading mx-auto">
          SmartFood AI orchestrates the entire journey — from the moment food is listed to the moment it's
          delivered — automatically and transparently.
        </p>
      </div>

      <div className="relative mt-16 grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4">
        <div className="absolute left-0 right-0 top-12 hidden h-px bg-gradient-to-r from-transparent via-secondary-300 to-transparent dark:via-white/10 lg:block" />
        {STEPS.map((item, i) => (
          <motion.div
            key={item.step}
            initial={{ opacity: 0, y: 28 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-60px' }}
            transition={{ duration: 0.5, delay: i * 0.1 }}
            className="glass-card group relative p-6"
          >
            <div className={`grid h-14 w-14 place-items-center rounded-2xl bg-gradient-to-br ${item.tone} text-white shadow-lg transition-transform duration-300 group-hover:-translate-y-1 group-hover:rotate-3`}>
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d={item.icon} />
              </svg>
            </div>
            <span className="absolute right-6 top-6 text-3xl font-extrabold text-secondary-100 dark:text-white/10">{item.step}</span>
            <h3 className="mt-5 text-lg font-bold text-secondary-900 dark:text-white">{item.title}</h3>
            <p className="mt-2 text-sm leading-relaxed text-secondary-500 dark:text-slate-400">{item.desc}</p>
          </motion.div>
        ))}
      </div>
    </div>
  </section>
);

export default HowItWorks;
