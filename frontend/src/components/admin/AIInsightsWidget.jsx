import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Sparkles, TrendingUp, TrendingDown, Minus, RefreshCw } from 'lucide-react';
import api from '../../services/api';

function generateInsights(analytics) {
  if (!analytics) return [];

  const insights = [];
  const trends = analytics.donationTrends || [];
  const summary = analytics.summary || {};

  // Trend direction
  if (trends.length >= 2) {
    const last = trends[trends.length - 1];
    const prev = trends[trends.length - 2];
    const pct = prev.donations > 0
      ? Math.round(((last.donations - prev.donations) / prev.donations) * 100)
      : 0;
    if (pct > 10) {
      insights.push({
        type: 'positive',
        icon: TrendingUp,
        text: `Donations up **${pct}%** vs last month — strong growth momentum.`,
      });
    } else if (pct < -10) {
      insights.push({
        type: 'warning',
        icon: TrendingDown,
        text: `Donations dropped **${Math.abs(pct)}%** vs last month — consider re-engagement campaigns.`,
      });
    } else {
      insights.push({
        type: 'neutral',
        icon: Minus,
        text: `Donation volume is stable (${pct >= 0 ? '+' : ''}${pct}% vs last month).`,
      });
    }
  }

  // Completion rate
  const delivered = summary.totalDelivered || 0;
  const total = summary.totalDonations || 1;
  const rate = Math.round((delivered / total) * 100);
  if (rate >= 80) {
    insights.push({ type: 'positive', icon: TrendingUp, text: `**${rate}%** delivery completion rate — excellent operational efficiency.` });
  } else if (rate >= 60) {
    insights.push({ type: 'neutral', icon: Minus, text: `**${rate}%** delivery completion rate — room to improve volunteer coverage.` });
  } else {
    insights.push({ type: 'warning', icon: TrendingDown, text: `**${rate}%** completion rate — investigate delivery bottlenecks and NGO capacity.` });
  }

  // NGO utilisation
  const activeNGOs = summary.activeNGOs || 0;
  const totalNGOs = summary.totalNGOs || 1;
  const ngoUtil = Math.round((activeNGOs / totalNGOs) * 100);
  insights.push({
    type: ngoUtil >= 70 ? 'positive' : 'neutral',
    icon: ngoUtil >= 70 ? TrendingUp : Minus,
    text: `**${ngoUtil}%** of approved NGOs are active this period (${activeNGOs} of ${totalNGOs}).`,
  });

  // Pending donations alert
  const pending = summary.pendingDonations || 0;
  if (pending > 10) {
    insights.push({ type: 'warning', icon: TrendingDown, text: `**${pending} donations** waiting for NGO match — consider expanding NGO network or lowering match radius.` });
  } else if (pending > 0) {
    insights.push({ type: 'neutral', icon: Minus, text: `${pending} donations pending match — within normal range.` });
  }

  return insights.slice(0, 4);
}

const TYPE_STYLES = {
  positive: 'border-success/20 bg-success/5 text-success',
  warning: 'border-orange-400/20 bg-orange-400/5 text-orange-500',
  neutral: 'border-secondary-200/60 bg-white/40 text-secondary-400 dark:border-white/10 dark:bg-white/[0.03] dark:text-slate-400',
};

function renderBold(text) {
  return text.split(/(\*\*[^*]+\*\*)/).map((part, i) =>
    part.startsWith('**') ? <strong key={i} className="font-bold">{part.slice(2, -2)}</strong> : part
  );
}

export default function AIInsightsWidget({ analytics }) {
  const [insights, setInsights] = useState([]);
  const [geminiInsight, setGeminiInsight] = useState(null);
  const [loading, setLoading] = useState(false);
  const [lastFetched, setLastFetched] = useState(null);

  useEffect(() => {
    const timer = setTimeout(() => setInsights(generateInsights(analytics)), 0);
    return () => clearTimeout(timer);
  }, [analytics]);

  const fetchGeminiInsight = async () => {
    setLoading(true);
    try {
      const summary = analytics?.summary || {};
      const prompt = `As a food redistribution platform analyst, give me ONE sharp, actionable insight (2 sentences max) based on: Total donations: ${summary.totalDonations || 0}, delivered: ${summary.totalDelivered || 0}, pending: ${summary.pendingDonations || 0}, active NGOs: ${summary.activeNGOs || 0}, volunteers: ${summary.totalVolunteers || 0}. Focus on the most impactful next action.`;
      const { data } = await api.post('/chat', { message: prompt });
      setGeminiInsight(data.data.reply);
      setLastFetched(new Date());
    } catch {
      setGeminiInsight(null);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="glass-card p-5">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="inline-flex items-center gap-2 text-base font-bold text-secondary-900 dark:text-white">
          <Sparkles size={16} className="text-primary" aria-hidden="true" /> AI Insights
        </h2>
        <button
          onClick={fetchGeminiInsight}
          disabled={loading}
          className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1.5 text-xs font-semibold text-primary hover:bg-primary/20 disabled:opacity-50 transition-colors"
        >
          <RefreshCw size={11} className={loading ? 'animate-spin' : ''} aria-hidden="true" />
          {loading ? 'Asking AI…' : 'Ask AI'}
        </button>
      </div>

      {/* Static rule-based insights */}
      <div className="space-y-2">
        {insights.map((ins, i) => {
          const Icon = ins.icon;
          return (
            <div key={i} className={`flex items-start gap-2.5 rounded-xl border px-3.5 py-2.5 ${TYPE_STYLES[ins.type]}`}>
              <Icon size={14} className="mt-0.5 shrink-0" aria-hidden="true" />
              <p className="text-sm leading-snug text-secondary-800 dark:text-slate-100">
                {renderBold(ins.text)}
              </p>
            </div>
          );
        })}
      </div>

      {/* Gemini AI insight */}
      <AnimatePresence>
        {geminiInsight && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="mt-3 rounded-xl border border-primary/20 bg-primary/5 px-3.5 py-3"
          >
            <p className="mb-1 text-[10px] font-bold uppercase tracking-wider text-primary">
              Gemini AI · {lastFetched?.toLocaleTimeString()}
            </p>
            <p className="text-sm leading-snug text-secondary-800 dark:text-slate-100">{geminiInsight}</p>
          </motion.div>
        )}
      </AnimatePresence>

      {!analytics && (
        <p className="py-4 text-center text-sm text-secondary-400 dark:text-slate-500">
          Loading analytics…
        </p>
      )}
    </div>
  );
}
