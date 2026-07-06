import { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { motion, AnimatePresence } from 'framer-motion';
import { useSelector } from 'react-redux';
import api from '../../services/api';

/* ── Sub-components ─────────────────────────────────────────────── */
function TypingIndicator() {
  return (
    <div className="flex items-end gap-2">
      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-gradient text-white text-sm">🤖</div>
      <div className="flex items-center gap-1 rounded-2xl rounded-bl-none bg-secondary-100 dark:bg-secondary-800 px-4 py-3">
        {[0, 1, 2].map((i) => (
          <span
            key={i}
            className="h-2 w-2 rounded-full bg-secondary-400 dark:bg-slate-400 animate-bounce"
            style={{ animationDelay: `${i * 0.18}s` }}
          />
        ))}
      </div>
    </div>
  );
}

function Message({ msg }) {
  const isBot = msg.role === 'assistant';
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className={`flex items-end gap-2 ${isBot ? '' : 'flex-row-reverse'}`}
    >
      <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-bold ${isBot ? 'bg-brand-gradient text-white' : 'bg-primary/10 text-primary'}`}>
        {isBot ? '🤖' : '👤'}
      </div>
      <div
        className={`max-w-[75%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed whitespace-pre-line ${
          isBot
            ? 'rounded-bl-none bg-secondary-100 dark:bg-secondary-800 text-secondary-800 dark:text-slate-100'
            : 'rounded-br-none bg-brand-gradient text-white'
        }`}
        dangerouslySetInnerHTML={{
          __html: msg.text
            .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
            .replace(/\n/g, '<br/>'),
        }}
      />
    </motion.div>
  );
}

/* ── Main component ─────────────────────────────────────────────── */
export default function ChatBot() {
  const { t, i18n } = useTranslation();
  const user = useSelector((state) => state.auth.user);
  const role = user?.role ?? 'guest';
  const firstName = user?.name?.split(' ')[0] ?? '';

  const greeting = useMemo(
    () => t(`ai.greetings.${role}`, { name: firstName }),
    // Recompute only when role or user name changes (not on every render)
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [role, firstName],
  );

  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState(() => [
    { id: 0, role: 'assistant', text: greeting },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [unread, setUnread] = useState(0);
  const bottomRef = useRef(null);
  const inputRef = useRef(null);

  // When the user logs in / out or switches role, reset the chat with a fresh greeting
  const prevRoleRef = useRef(role);
  useEffect(() => {
    if (prevRoleRef.current !== role) {
      prevRoleRef.current = role;
      const newGreeting = t(`ai.greetings.${role}`, { name: user?.name?.split(' ')[0] ?? '' });
      setMessages([{ id: Date.now(), role: 'assistant', text: newGreeting }]);
      setUnread(0);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [role, user]);

  // If the viewer switches UI language before sending their first message, the
  // auto-greeting (baked into state at mount) would otherwise stay frozen in
  // whatever language was active at mount time — re-translate it live instead.
  useEffect(() => {
    setMessages((prev) => (
      prev.length === 1 && prev[0].role === 'assistant'
        ? [{ ...prev[0], text: t(`ai.greetings.${role}`, { name: firstName }) }]
        : prev
    ));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [i18n.language]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  useEffect(() => {
    if (open) {
      setTimeout(() => setUnread(0), 0);
      setTimeout(() => inputRef.current?.focus(), 150);
    }
  }, [open]);

  const quickQuestions = t(`ai.quickQuestions.${role}`, { returnObjects: true });

  const send = useCallback(
    async (text) => {
      const msg = (text || input).trim();
      if (!msg || loading) return;

      setInput('');
      const userMsg = { id: Date.now(), role: 'user', text: msg };
      setMessages((prev) => [...prev, userMsg]);
      setLoading(true);

      try {
        // Pass last 10 messages as history so Gemini maintains context.
        // The backend already receives the user's role and name via JWT,
        // so no manual role prefix is needed in the message body.
        const historySnapshot = [...messages, userMsg].slice(-10).map((m) => ({
          role: m.role,
          text: m.text,
        }));
        const { data } = await api.post('/chat', { message: msg, history: historySnapshot });
        setMessages((prev) => [
          ...prev,
          { id: Date.now() + 1, role: 'assistant', text: data.data.reply },
        ]);
        if (!open) setUnread((n) => n + 1);
      } catch {
        setMessages((prev) => [
          ...prev,
          {
            id: Date.now() + 1,
            role: 'assistant',
            text: t('errors.generic'),
          },
        ]);
      } finally {
        setLoading(false);
      }
    },
    [input, loading, open, messages],
  );

  const handleKey = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      send();
    }
  };

  const headerSubtitle = role === 'guest' ? t('ai.title') : t(`ai.roleLabel.${role}`);

  return (
    <>
      {/* Floating button */}
      <motion.button
        onClick={() => setOpen((o) => !o)}
        whileHover={{ scale: 1.08 }}
        whileTap={{ scale: 0.95 }}
        className="fixed bottom-6 right-6 z-50 flex h-14 w-14 items-center justify-center rounded-full bg-brand-gradient shadow-glow"
        aria-label={t('ai.openAssistant')}
      >
        <AnimatePresence mode="wait">
          {open ? (
            <motion.svg
              key="x"
              initial={{ rotate: -90, opacity: 0 }}
              animate={{ rotate: 0, opacity: 1 }}
              exit={{ rotate: 90, opacity: 0 }}
              transition={{ duration: 0.18 }}
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="none"
              stroke="white"
              strokeWidth="2.5"
              strokeLinecap="round"
            >
              <path d="M6 6l12 12M18 6 6 18" />
            </motion.svg>
          ) : (
            <motion.span
              key="icon"
              initial={{ scale: 0.7, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.7, opacity: 0 }}
              className="text-2xl"
            >
              🤖
            </motion.span>
          )}
        </AnimatePresence>
        {!open && unread > 0 && (
          <span className="absolute -top-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-white text-[10px] font-bold text-primary shadow">
            {unread}
          </span>
        )}
      </motion.button>

      {/* Chat panel */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.92 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 24, scale: 0.92 }}
            transition={{ type: 'spring', stiffness: 320, damping: 28 }}
            className="fixed bottom-24 right-6 z-50 flex w-[360px] flex-col rounded-3xl border border-white/20 bg-white/95 dark:bg-secondary-900/95 shadow-[0_24px_64px_rgba(0,0,0,0.25)] backdrop-blur-2xl overflow-hidden"
            style={{ maxHeight: '520px', height: '520px' }}
          >
            {/* Header */}
            <div className="flex items-center gap-3 bg-brand-gradient px-5 py-4">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-white/20 text-xl">🤖</div>
              <div>
                <p className="font-bold text-white text-sm">SmartFood AI</p>
                <p className="text-[11px] text-white/70">{headerSubtitle} · {t('ai.poweredBy')}</p>
              </div>
              <div className="ml-auto flex h-2.5 w-2.5 rounded-full bg-success shadow-[0_0_6px_#06D6A0]" />
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3">
              {messages.map((m) => (
                <Message key={m.id} msg={m} />
              ))}
              {loading && <TypingIndicator />}
              <div ref={bottomRef} />
            </div>

            {/* Quick questions (role-specific) */}
            <div className="flex gap-2 overflow-x-auto px-4 pb-2 no-scrollbar">
              {quickQuestions.map((q) => (
                <button
                  key={q}
                  onClick={() => send(q)}
                  disabled={loading}
                  className="shrink-0 rounded-full border border-primary/25 bg-primary/5 px-3 py-1.5 text-[11px] font-medium text-primary hover:bg-primary/15 transition-colors disabled:opacity-40 disabled:pointer-events-none"
                >
                  {q}
                </button>
              ))}
            </div>

            {/* Input */}
            <div className="flex items-end gap-2 border-t border-secondary-200 dark:border-white/10 px-4 py-3">
              <textarea
                ref={inputRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKey}
                placeholder={t('ai.placeholder')}
                rows={1}
                className="flex-1 resize-none rounded-xl border border-secondary-200 dark:border-white/10 bg-secondary-50 dark:bg-white/5 px-3 py-2.5 text-sm text-secondary-800 dark:text-white placeholder:text-secondary-400 outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all"
              />
              <button
                onClick={() => send()}
                disabled={!input.trim() || loading}
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-gradient text-white shadow-glow disabled:opacity-40 disabled:pointer-events-none transition-opacity"
                aria-label={t('ai.send')}
              >
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="m22 2-7 20-4-9-9-4 20-7Z" />
                  <path d="M22 2 11 13" />
                </svg>
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
