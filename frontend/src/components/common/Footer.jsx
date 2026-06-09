import Logo from './Logo';

const FOOTER_LINKS = {
  Platform: [
    { label: 'How it works', href: '/#how-it-works' },
    { label: 'Features', href: '/#features' },
    { label: 'Impact', href: '/#impact' },
    { label: 'Testimonials', href: '/#testimonials' },
  ],
  Company: [
    { label: 'About us', href: '/#about' },
    { label: 'Careers', href: '/#contact' },
    { label: 'Press', href: '/#contact' },
    { label: 'Contact', href: '/#contact' },
  ],
  'Get Involved': [
    { label: 'Donate food', href: '/register' },
    { label: 'Partner as NGO', href: '/register' },
    { label: 'Become a volunteer', href: '/register' },
    { label: 'Sign in', href: '/login' },
  ],
};

const SOCIALS = [
  { label: 'Twitter', d: 'M22 5.9c-.7.3-1.4.5-2.2.6.8-.5 1.4-1.2 1.7-2.2-.7.5-1.6.8-2.4 1A3.7 3.7 0 0 0 12.7 9c0 .3 0 .6.1.8a10.4 10.4 0 0 1-7.6-3.9 3.7 3.7 0 0 0 1.1 5 3.6 3.6 0 0 1-1.6-.5v.1c0 1.8 1.3 3.3 3 3.6a3.7 3.7 0 0 1-1.6.1 3.7 3.7 0 0 0 3.4 2.6A7.4 7.4 0 0 1 2 18.6 10.4 10.4 0 0 0 7.6 20c6.7 0 10.4-5.6 10.4-10.4v-.5c.7-.5 1.3-1.2 1.8-1.9Z' },
  { label: 'LinkedIn', d: 'M6.94 8.5H3.56V20h3.38V8.5ZM5.25 3a2 2 0 1 0 0 4 2 2 0 0 0 0-4ZM20.45 20h-3.37v-5.6c0-1.34-.03-3.06-1.86-3.06-1.87 0-2.16 1.46-2.16 2.96V20H9.7V8.5h3.24v1.57h.05c.45-.85 1.56-1.74 3.21-1.74 3.43 0 4.06 2.26 4.06 5.2V20Z' },
  { label: 'Instagram', d: 'M12 2.2c2.7 0 3 .01 4.1.06 1.05.05 1.78.22 2.4.46.66.26 1.2.6 1.74 1.14.5.5.86 1.08 1.13 1.74.24.62.4 1.35.46 2.4.05 1.1.06 1.4.06 4.1s-.01 3-.06 4.1c-.05 1.05-.22 1.78-.46 2.4a4.6 4.6 0 0 1-1.13 1.74 4.6 4.6 0 0 1-1.74 1.13c-.62.24-1.35.4-2.4.46-1.1.05-1.4.06-4.1.06s-3-.01-4.1-.06c-1.05-.05-1.78-.22-2.4-.46a4.6 4.6 0 0 1-1.74-1.13 4.6 4.6 0 0 1-1.13-1.74c-.24-.62-.4-1.35-.46-2.4-.05-1.1-.06-1.4-.06-4.1s.01-3 .06-4.1c.05-1.05.22-1.78.46-2.4.26-.66.6-1.2 1.14-1.74A4.6 4.6 0 0 1 5.5 2.72c.62-.24 1.35-.4 2.4-.46C8.99 2.21 9.3 2.2 12 2.2Zm0 1.8c-2.66 0-2.97 0-4.02.06-.96.04-1.48.2-1.83.34a3 3 0 0 0-1.07.7 3 3 0 0 0-.7 1.06c-.14.35-.3.87-.34 1.83C4 8.84 4 9.15 4 11.8v.4c0 2.66 0 2.97.06 4.02.04.96.2 1.48.34 1.83.18.45.4.78.7 1.07.3.3.62.53 1.07.7.35.14.87.3 1.83.34 1.05.05 1.36.06 4.02.06h.4c2.66 0 2.97 0 4.02-.06.96-.04 1.48-.2 1.83-.34a3 3 0 0 0 1.07-.7c.3-.3.53-.62.7-1.07.14-.35.3-.87.34-1.83.05-1.05.06-1.36.06-4.02v-.4c0-2.66 0-2.97-.06-4.02-.04-.96-.2-1.48-.34-1.83a3 3 0 0 0-.7-1.07 3 3 0 0 0-1.07-.7c-.35-.14-.87-.3-1.83-.34C14.97 4 14.66 4 12 4Zm0 3.4a4.6 4.6 0 1 1 0 9.2 4.6 4.6 0 0 1 0-9.2Zm0 1.8a2.8 2.8 0 1 0 0 5.6 2.8 2.8 0 0 0 0-5.6Zm5.85-2.95a1.08 1.08 0 1 1-2.16 0 1.08 1.08 0 0 1 2.16 0Z' },
];

const Footer = () => (
  <footer id="contact" className="relative mt-24 border-t border-secondary-200/70 dark:border-white/10 bg-white/60 dark:bg-secondary-900/60 backdrop-blur-xl">
    <div className="mx-auto max-w-7xl px-6 py-16">
      <div className="grid grid-cols-1 gap-12 lg:grid-cols-[1.4fr_repeat(3,1fr)]">
        <div>
          <Logo />
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-secondary-500 dark:text-slate-400">
            SmartFood AI connects restaurants, hotels, caterers, NGOs and volunteers through AI-powered
            matching — turning surplus food into meals for people who need them most, in real time.
          </p>
          <div className="mt-6 flex gap-3">
            {SOCIALS.map((social) => (
              <a
                key={social.label}
                href="/#contact"
                aria-label={social.label}
                className="grid h-10 w-10 place-items-center rounded-xl border border-secondary-200 dark:border-white/10 bg-white/70 dark:bg-white/5 text-secondary-500 transition-colors hover:border-primary hover:text-primary dark:text-slate-400 dark:hover:text-accent-300"
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d={social.d} />
                </svg>
              </a>
            ))}
          </div>
        </div>

        {Object.entries(FOOTER_LINKS).map(([heading, links]) => (
          <div key={heading}>
            <h4 className="text-sm font-bold uppercase tracking-wider text-secondary-900 dark:text-white">{heading}</h4>
            <ul className="mt-4 space-y-3">
              {links.map((link) => (
                <li key={link.label}>
                  <a
                    href={link.href}
                    className="text-sm text-secondary-500 transition-colors hover:text-primary dark:text-slate-400 dark:hover:text-accent-300"
                  >
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      <div className="mt-14 flex flex-col items-center justify-between gap-4 border-t border-secondary-200/70 dark:border-white/10 pt-8 sm:flex-row">
        <p className="text-xs text-secondary-400 dark:text-slate-500">
          © {new Date().getFullYear()} SmartFood AI. All rights reserved. Built to reduce food waste and feed lives.
        </p>
        <div className="flex gap-6 text-xs text-secondary-400 dark:text-slate-500">
          <a href="/#contact" className="hover:text-primary">Privacy Policy</a>
          <a href="/#contact" className="hover:text-primary">Terms of Service</a>
        </div>
      </div>
    </div>
  </footer>
);

export default Footer;
