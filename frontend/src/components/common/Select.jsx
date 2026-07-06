import { useState, useRef, useEffect, useId } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useTranslation } from 'react-i18next';

const ChevronDown = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="m6 9 6 6 6-6" />
  </svg>
);

const CheckIcon = () => (
  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M5 13 9 17 19 7" />
  </svg>
);

export default function Select({ value, onChange, options, placeholder, className = '', disabled = false }) {
  const { t } = useTranslation();
  const resolvedPlaceholder = placeholder ?? t('common.selectPlaceholder');
  const [open, setOpen] = useState(false);
  const [focused, setFocused] = useState(-1);
  const containerRef = useRef(null);
  const listRef = useRef(null);
  const id = useId();

  const selected = options.find((o) => o.value === value);

  useEffect(() => {
    const handler = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const choose = (optValue) => {
    onChange({ target: { value: optValue } });
    setOpen(false);
  };

  const handleKeyDown = (e) => {
    if (disabled) return;
    if (!open && (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowDown')) {
      e.preventDefault();
      setOpen(true);
      setFocused(Math.max(0, options.findIndex((o) => o.value === value)));
      return;
    }
    if (!open) return;
    if (e.key === 'Escape') { setOpen(false); return; }
    if (e.key === 'ArrowDown') { e.preventDefault(); setFocused((f) => Math.min(f + 1, options.length - 1)); }
    if (e.key === 'ArrowUp') { e.preventDefault(); setFocused((f) => Math.max(f - 1, 0)); }
    if ((e.key === 'Enter' || e.key === ' ') && focused >= 0) {
      e.preventDefault();
      choose(options[focused].value);
    }
  };

  useEffect(() => {
    if (open && listRef.current && focused >= 0) {
      const item = listRef.current.children[focused];
      if (item) item.scrollIntoView({ block: 'nearest' });
    }
  }, [focused, open]);

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <button
        type="button"
        id={id}
        disabled={disabled}
        onClick={() => { if (!disabled) { setOpen((o) => !o); setFocused(Math.max(0, options.findIndex((o) => o.value === value))); } }}
        onKeyDown={handleKeyDown}
        aria-haspopup="listbox"
        aria-expanded={open}
        className={`input-field flex w-full items-center justify-between gap-2 text-left ${disabled ? 'cursor-not-allowed opacity-50' : 'cursor-pointer'}`}
      >
        <span className={selected ? 'text-secondary-800 dark:text-white' : 'text-secondary-400 dark:text-slate-500'}>
          {selected ? selected.label : resolvedPlaceholder}
        </span>
        <span className={`flex-shrink-0 text-secondary-400 dark:text-slate-400 transition-transform duration-200 ${open ? 'rotate-180' : ''}`}>
          <ChevronDown />
        </span>
      </button>

      <AnimatePresence>
        {open && (
          <motion.ul
            ref={listRef}
            role="listbox"
            aria-labelledby={id}
            initial={{ opacity: 0, y: -6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.98 }}
            transition={{ duration: 0.14 }}
            className="absolute z-50 mt-1.5 w-full overflow-hidden overflow-y-auto rounded-xl border border-secondary-200 dark:border-white/10 bg-white dark:bg-[#0F172A] shadow-lg dark:shadow-glass-dark no-scrollbar"
            style={{ maxHeight: '15rem' }}
          >
            {options.map((opt, i) => (
              <li
                key={opt.value}
                role="option"
                aria-selected={opt.value === value}
                onMouseDown={(e) => { e.preventDefault(); choose(opt.value); }}
                onMouseEnter={() => setFocused(i)}
                className={`flex cursor-pointer items-center justify-between px-4 py-2.5 text-sm transition-colors ${
                  i === focused
                    ? 'bg-primary/10 text-primary'
                    : 'text-secondary-700 dark:text-slate-200 hover:bg-secondary-50 dark:hover:bg-white/5'
                } ${opt.value === value ? 'font-semibold' : ''}`}
              >
                {opt.label}
                {opt.value === value && <CheckIcon />}
              </li>
            ))}
          </motion.ul>
        )}
      </AnimatePresence>
    </div>
  );
}
