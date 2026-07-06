import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';

const TESTIMONIALS = [
  { key: 'ritu', avatar: 'RS', tone: 'from-primary to-primary-700' },
  { key: 'arjun', avatar: 'AM', tone: 'from-accent to-accent-700' },
  { key: 'priya', avatar: 'PN', tone: 'from-warning to-orange-600' },
];

const Testimonials = () => {
  const { t } = useTranslation();
  return (
    <section id="testimonials" className="px-6 py-24">
      <div className="mx-auto max-w-7xl">
        <div className="mx-auto max-w-2xl text-center">
          <span className="text-xs font-bold uppercase tracking-[0.25em] text-primary">{t('testimonials.eyebrow')}</span>
          <h2 className="section-heading mt-3">{t('testimonials.heading')}</h2>
          <p className="section-subheading mx-auto">
            {t('testimonials.subheading')}
          </p>
        </div>

        <div className="mt-16 grid grid-cols-1 gap-6 lg:grid-cols-3">
          {TESTIMONIALS.map((person, i) => (
            <motion.figure
              key={person.key}
              initial={{ opacity: 0, y: 28 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-60px' }}
              transition={{ duration: 0.5, delay: i * 0.12 }}
              className="glass-card flex flex-col justify-between p-6"
            >
              <div>
                <svg width="28" height="28" viewBox="0 0 24 24" fill="currentColor" className="text-primary/30 dark:text-accent-400/30">
                  <path d="M9.5 7C6.5 7 4 9.5 4 12.5c0 2.5 1.7 4.5 4 4.9-.2 1.4-1.2 2.6-2.4 3.3l.6 1.3c2.6-.9 4.8-3.3 4.8-7.3V7H9.5Zm9 0c-3 0-5.5 2.5-5.5 5.5 0 2.5 1.7 4.5 4 4.9-.2 1.4-1.2 2.6-2.4 3.3l.6 1.3c2.6-.9 4.8-3.3 4.8-7.3V7h-1.5Z" />
                </svg>
                <blockquote className="mt-3 text-sm leading-relaxed text-secondary-600 dark:text-slate-300">
                  “{t(`testimonials.people.${person.key}.quote`)}”
                </blockquote>
              </div>
              <figcaption className="mt-6 flex items-center gap-3">
                <span className={`grid h-11 w-11 place-items-center rounded-full bg-gradient-to-br ${person.tone} text-sm font-bold text-white`}>
                  {person.avatar}
                </span>
                <div>
                  <p className="text-sm font-bold text-secondary-900 dark:text-white">{t(`testimonials.people.${person.key}.name`)}</p>
                  <p className="text-xs text-secondary-500 dark:text-slate-400">{t(`testimonials.people.${person.key}.role`)}</p>
                </div>
                <div className="ml-auto flex gap-0.5 text-warning">
                  {Array.from({ length: 5 }).map((_, idx) => (
                    <svg key={idx} width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
                      <path d="m12 2 2.6 5.6 6.1.6-4.6 4.1 1.3 6-5.4-3-5.4 3 1.3-6L3.3 8.2l6.1-.6Z" />
                    </svg>
                  ))}
                </div>
              </figcaption>
            </motion.figure>
          ))}
        </div>
      </div>
    </section>
  );
};

export default Testimonials;
