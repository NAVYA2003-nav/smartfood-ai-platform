import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';

const AboutBanner = () => (
  <section id="about" className="px-6 py-10">
    <motion.div
      initial={{ opacity: 0, y: 28 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-80px' }}
      transition={{ duration: 0.6 }}
      className="relative mx-auto max-w-7xl overflow-hidden rounded-3xl bg-gradient-to-br from-primary via-primary-700 to-accent-700 px-8 py-14 text-white sm:px-14"
    >
      <div className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-white/10 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-20 -left-10 h-72 w-72 rounded-full bg-white/10 blur-3xl" />

      <div className="relative grid grid-cols-1 items-center gap-10 lg:grid-cols-[1.3fr_1fr]">
        <div>
          <span className="text-xs font-bold uppercase tracking-[0.25em] text-white/70">Our mission</span>
          <h2 className="mt-3 text-3xl font-extrabold leading-tight sm:text-4xl">
            Every year, over 1 billion meals worth of food go to waste — while millions go hungry.
            SmartFood AI exists to close that gap.
          </h2>
          <p className="mt-4 max-w-2xl text-sm leading-relaxed text-white/85 sm:text-base">
            We connect restaurants, hotels, caterers, NGOs and volunteers on one intelligent platform —
            using AI matching, predictive analytics and real-time logistics to make sure surplus food reaches
            the people who need it most, before it's too late.
          </p>
        </div>

        <div className="flex flex-col gap-4 sm:flex-row lg:flex-col">
          <Link to="/register" className="inline-flex items-center justify-center gap-2 rounded-xl bg-white px-6 py-3 font-semibold text-primary shadow-lg transition-transform duration-200 hover:-translate-y-0.5">
            Join the movement
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M5 12h14M13 6l6 6-6 6" />
            </svg>
          </Link>
          <a href="#how-it-works" className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/40 bg-white/10 px-6 py-3 font-semibold text-white backdrop-blur-md transition-transform duration-200 hover:-translate-y-0.5">
            See how it works
          </a>
        </div>
      </div>
    </motion.div>
  </section>
);

export default AboutBanner;
