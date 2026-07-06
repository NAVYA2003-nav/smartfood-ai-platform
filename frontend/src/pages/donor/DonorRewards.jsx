import { useEffect } from 'react';
import { Helmet } from 'react-helmet-async';
import { motion } from 'framer-motion';
import { useDispatch, useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import { Trophy, Star, Lock, Zap, Heart, CheckCircle2, Clock } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { fetchMyRewards, fetchBadges } from '../../store/slices/rewardsSlice';
import Spinner from '../../components/common/Spinner';

const TIER_COLORS = {
  bronze:   { bg: 'bg-amber-100 dark:bg-amber-900/30',  text: 'text-amber-700 dark:text-amber-400',  border: 'border-amber-300 dark:border-amber-700',  hex: '#CD7F32' },
  silver:   { bg: 'bg-slate-100 dark:bg-slate-800/30',  text: 'text-slate-600 dark:text-slate-300',  border: 'border-slate-300 dark:border-slate-600',  hex: '#C0C0C0' },
  gold:     { bg: 'bg-yellow-100 dark:bg-yellow-900/30', text: 'text-yellow-700 dark:text-yellow-400', border: 'border-yellow-300 dark:border-yellow-700', hex: '#FFD700' },
  platinum: { bg: 'bg-purple-100 dark:bg-purple-900/30', text: 'text-purple-700 dark:text-purple-400', border: 'border-purple-300 dark:border-purple-700', hex: '#B680FF' },
  diamond:  { bg: 'bg-cyan-100 dark:bg-cyan-900/30',    text: 'text-cyan-700 dark:text-cyan-400',    border: 'border-cyan-300 dark:border-cyan-700',    hex: '#B9F2FF' },
};

const TIER_ORDER = ['bronze', 'silver', 'gold', 'platinum', 'diamond'];

function BadgeCard({ badge, earned, earnedAt }) {
  const { t } = useTranslation();
  const tier = TIER_COLORS[badge.tier] ?? TIER_COLORS.bronze;
  return (
    <div className={`relative flex flex-col items-center rounded-2xl border p-5 text-center transition-all ${
      earned
        ? `${tier.bg} ${tier.border}`
        : 'border-secondary-200 bg-secondary-50/50 opacity-60 dark:border-white/10 dark:bg-white/[0.02]'
    }`}>
      {!earned && <Lock size={14} className="absolute right-3 top-3 text-secondary-400" />}
      <span className="text-3xl">{badge.icon ?? '🏅'}</span>
      <p className={`mt-2 text-xs font-bold uppercase tracking-wider ${earned ? tier.text : 'text-secondary-400'}`}>
        {t(`rewards.tiers.${badge.tier}`, badge.tier)}
      </p>
      <p className="mt-1 text-sm font-semibold text-secondary-800 dark:text-white">{badge.name}</p>
      <p className="mt-1 text-xs text-secondary-500 dark:text-slate-400">{badge.criteria}</p>
      {earned && earnedAt && (
        <p className="mt-2 flex items-center gap-1 text-[10px] text-secondary-400 dark:text-slate-500">
          <CheckCircle2 size={10} className="text-success" />
          {new Date(earnedAt).toLocaleDateString()}
        </p>
      )}
      {!earned && badge.xpRequired && (
        <p className="mt-2 text-[10px] text-secondary-400 dark:text-slate-500">
          {t('rewards.requiresPts', { count: badge.xpRequired })}
        </p>
      )}
    </div>
  );
}

function ProgressBar({ current, target, color = '#863bff' }) {
  const pct = Math.min(100, Math.round((current / Math.max(target, 1)) * 100));
  return (
    <div className="h-3 w-full overflow-hidden rounded-full bg-secondary-200 dark:bg-white/10">
      <motion.div
        initial={{ width: 0 }}
        animate={{ width: `${pct}%` }}
        transition={{ duration: 0.9, ease: 'easeOut' }}
        className="h-full rounded-full"
        style={{ background: `linear-gradient(90deg, ${color}cc, ${color})` }}
      />
    </div>
  );
}

export default function DonorRewards() {
  const dispatch = useDispatch();
  const { t } = useTranslation();
  const { myRewards, badges, status, badgesStatus } = useSelector((s) => s.rewards);
  const { user } = useSelector((s) => s.auth);

  useEffect(() => {
    dispatch(fetchMyRewards());
    dispatch(fetchBadges('donor'));
  }, [dispatch]);

  const loading = status === 'loading' || status === 'idle';
  const points = myRewards?.points ?? user?.donorProfile?.impactScore ?? 0;
  const earnedBadges = myRewards?.badges ?? [];
  const earnedIds = new Set(earnedBadges.map((b) => b.badge?._id ?? b.badge));
  const nextTierIdx = TIER_ORDER.findIndex((t) => !earnedBadges.some((b) => b.badge?.tier === t));
  const nextTier = nextTierIdx >= 0 ? TIER_ORDER[nextTierIdx] : null;
  const nextTierBadge = badges.find((b) => b.tier === nextTier && b.category === 'donor');
  // threshold is the stat value required; xpRequired is optional display-only override
  const nextTarget = nextTierBadge?.threshold || nextTierBadge?.xpRequired || 1;
  const activity = myRewards?.recentActivity ?? [];

  return (
    <>
      <Helmet><title>My Rewards | SmartFood AI</title></Helmet>

      <div className="space-y-8">
        {/* Header */}
        <div>
          <h1 className="text-3xl font-extrabold text-secondary-900 dark:text-white">
            🏆 <span className="gradient-text">{t('rewards.myRewards')}</span>
          </h1>
          <p className="mt-1 text-secondary-500 dark:text-slate-400">
            {t('rewards.activityHint')}
          </p>
        </div>

        {loading ? (
          <div className="flex justify-center py-20"><Spinner size={32} /></div>
        ) : (
          <>
            {/* Points card */}
            <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="glass-card relative overflow-hidden p-8">
              <div className="absolute inset-0 bg-brand-gradient opacity-5" />
              <div className="relative flex flex-wrap items-center gap-8">
                <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-brand-gradient shadow-glow">
                  <Zap size={36} className="text-white" />
                </div>
                <div>
                  <p className="text-sm font-semibold uppercase tracking-widest text-primary">{t('rewards.impactPoints')}</p>
                  <p className="text-5xl font-extrabold text-secondary-900 dark:text-white">
                    {points.toLocaleString()}
                  </p>
                  <p className="mt-1 text-sm text-secondary-500 dark:text-slate-400">
                    {t('rewards.badgesEarnedCount', { count: earnedBadges.length })}
                  </p>
                </div>
                <div className="flex-1 min-w-[200px]">
                  {nextTier ? (
                    <>
                      <div className="mb-2 flex items-center justify-between text-sm">
                        <span className="text-secondary-500 dark:text-slate-400">{t('rewards.progressTo')} <strong>{nextTier}</strong></span>
                        <span className="font-semibold text-secondary-700 dark:text-slate-200">{points} / {nextTarget}</span>
                      </div>
                      <ProgressBar current={points} target={nextTarget} />
                    </>
                  ) : (
                    <p className="text-sm font-semibold text-yellow-500">🎉 {t('rewards.diamondAchieved')}</p>
                  )}
                </div>
                <Link to="/leaderboard" className="btn-primary gap-2 shrink-0">
                  <Trophy size={16} /> {t('rewards.leaderboard')}
                </Link>
              </div>
            </motion.div>

            {/* Earned badges */}
            <div>
              <h2 className="mb-4 flex items-center gap-2 text-lg font-bold text-secondary-900 dark:text-white">
                <Star size={18} className="text-yellow-500" /> {t('rewards.earnedBadges')}
              </h2>
              {earnedBadges.length === 0 ? (
                <div className="glass-card py-12 text-center">
                  <Star size={36} className="mx-auto mb-3 text-secondary-300" />
                  <p className="font-semibold text-secondary-500 dark:text-slate-400">{t('rewards.noBadgesYet')}</p>
                  <p className="mt-1 text-sm text-secondary-400">{t('rewards.noBadgesHint')}</p>
                </div>
              ) : (
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
                  {earnedBadges.map((eb) => (
                    <BadgeCard
                      key={eb._id ?? eb.badge?._id}
                      badge={eb.badge ?? eb}
                      earned
                      earnedAt={eb.earnedAt}
                    />
                  ))}
                </div>
              )}
            </div>

            {/* All available badges */}
            {badges.length > 0 && (
              <div>
                <h2 className="mb-4 flex items-center gap-2 text-lg font-bold text-secondary-900 dark:text-white">
                  <Lock size={18} className="text-secondary-400" /> {t('rewards.allBadges')}
                </h2>
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
                  {badges.filter((b) => b.category === 'donor').map((badge) => (
                    <BadgeCard
                      key={badge._id}
                      badge={badge}
                      earned={earnedIds.has(badge._id)}
                      earnedAt={earnedBadges.find((eb) => (eb.badge?._id ?? eb.badge) === badge._id)?.earnedAt}
                    />
                  ))}
                </div>
              </div>
            )}

            {/* Recent activity */}
            <div>
              <h2 className="mb-4 flex items-center gap-2 text-lg font-bold text-secondary-900 dark:text-white">
                <Clock size={18} className="text-primary" /> {t('rewards.recentActivity')}
              </h2>
              {activity.length === 0 ? (
                <div className="glass-card py-10 text-center text-secondary-400 dark:text-slate-500">
                  <Heart size={28} className="mx-auto mb-2 text-secondary-300" />
                  <p>{t('rewards.activityHint')}</p>
                </div>
              ) : (
                <div className="glass-card divide-y divide-secondary-100 dark:divide-white/10">
                  {activity.map((a, i) => (
                    <div key={i} className="flex items-center justify-between px-5 py-4">
                      <div>
                        <p className="text-sm font-semibold text-secondary-800 dark:text-white">{a.description}</p>
                        <p className="text-xs text-secondary-400 dark:text-slate-500">{new Date(a.date).toLocaleDateString()}</p>
                      </div>
                      <span className="rounded-full bg-success/10 px-3 py-1 text-sm font-bold text-success">
                        +{a.points} pts
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </>
  );
}
