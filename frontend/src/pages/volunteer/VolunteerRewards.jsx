import { useEffect } from 'react';
import { Helmet } from 'react-helmet-async';
import { motion } from 'framer-motion';
import { useDispatch, useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import { Trophy, Star, Lock, Zap, Truck, CheckCircle2, Clock, Flame } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { fetchMyRewards, fetchBadges } from '../../store/slices/rewardsSlice';
import Spinner from '../../components/common/Spinner';

const TIER_COLORS = {
  bronze:   { bg: 'bg-amber-100 dark:bg-amber-900/30',  text: 'text-amber-700 dark:text-amber-400',  border: 'border-amber-300 dark:border-amber-700' },
  silver:   { bg: 'bg-slate-100 dark:bg-slate-800/30',  text: 'text-slate-600 dark:text-slate-300',  border: 'border-slate-300 dark:border-slate-600' },
  gold:     { bg: 'bg-yellow-100 dark:bg-yellow-900/30', text: 'text-yellow-700 dark:text-yellow-400', border: 'border-yellow-300 dark:border-yellow-700' },
  platinum: { bg: 'bg-purple-100 dark:bg-purple-900/30', text: 'text-purple-700 dark:text-purple-400', border: 'border-purple-300 dark:border-purple-700' },
  diamond:  { bg: 'bg-cyan-100 dark:bg-cyan-900/30',    text: 'text-cyan-700 dark:text-cyan-400',    border: 'border-cyan-300 dark:border-cyan-700' },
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
        {badge.tier}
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
        <p className="mt-2 text-[10px] text-secondary-400 dark:text-slate-500">{t('rewards.requiresPoints', { points: badge.xpRequired })}</p>
      )}
    </div>
  );
}

function ProgressBar({ current, target }) {
  const pct = Math.min(100, Math.round((current / Math.max(target, 1)) * 100));
  return (
    <div className="h-3 w-full overflow-hidden rounded-full bg-secondary-200 dark:bg-white/10">
      <motion.div
        initial={{ width: 0 }}
        animate={{ width: `${pct}%` }}
        transition={{ duration: 0.9, ease: 'easeOut' }}
        className="h-full rounded-full bg-gradient-to-r from-primary to-accent"
      />
    </div>
  );
}

export default function VolunteerRewards() {
  const dispatch = useDispatch();
  const { t } = useTranslation();
  const { myRewards, badges, status } = useSelector((s) => s.rewards);
  const { user } = useSelector((s) => s.auth);

  useEffect(() => {
    dispatch(fetchMyRewards());
    dispatch(fetchBadges('volunteer'));
  }, [dispatch]);

  const loading = status === 'loading' || status === 'idle';
  const points = myRewards?.points ?? user?.volunteerProfile?.rewardsPoints ?? 0;
  const completedDeliveries = myRewards?.stats?.deliveries ?? user?.volunteerProfile?.completedDeliveries ?? 0;
  const rating = myRewards?.stats?.rating ?? user?.volunteerProfile?.rating ?? 0;
  const earnedBadges = myRewards?.badges ?? [];
  const earnedIds = new Set(earnedBadges.map((b) => b.badge?._id ?? b.badge));
  const nextTierIdx = TIER_ORDER.findIndex((t) => !earnedBadges.some((b) => b.badge?.tier === t));
  const nextTier = nextTierIdx >= 0 ? TIER_ORDER[nextTierIdx] : null;
  const nextTierBadge = badges.find((b) => b.tier === nextTier && b.category === 'volunteer');
  const nextTarget = nextTierBadge?.threshold || nextTierBadge?.xpRequired || 1;
  const activity = myRewards?.recentActivity ?? [];

  const bonusInfo = [
    { icon: Truck, label: t('rewards.perDelivery'),  value: '+50 pts', desc: t('rewards.perDeliveryDesc') },
    { icon: Zap,   label: t('rewards.onTimeBonus'),  value: '+25 pts', desc: t('rewards.onTimeBonusDesc') },
    { icon: Star,  label: t('rewards.highRating'),   value: '+10 pts', desc: t('rewards.highRatingDesc') },
    { icon: Flame, label: t('rewards.dailyStreak'),  value: 'x1.5 mult', desc: t('rewards.dailyStreakDesc') },
  ];

  return (
    <>
      <Helmet><title>My Rewards | SmartFood AI</title></Helmet>

      <div className="space-y-8">
        <div>
          <h1 className="text-3xl font-extrabold text-secondary-900 dark:text-white">
            🏆 <span className="gradient-text">{t('rewards.myRewards')}</span>
          </h1>
          <p className="mt-1 text-secondary-500 dark:text-slate-400">
            {t('rewards.deliveryActivityHint')}
          </p>
        </div>

        {loading ? (
          <div className="flex justify-center py-20"><Spinner size={32} /></div>
        ) : (
          <>
            {/* Stats row */}
            <div className="grid gap-4 sm:grid-cols-3">
              {[
                { label: t('rewards.points'), value: points.toLocaleString(), icon: Zap, color: 'text-primary' },
                { label: t('rewards.deliveriesLabel'), value: completedDeliveries, icon: Truck, color: 'text-success' },
                { label: t('rewards.avgRating'), value: `⭐ ${Number(rating).toFixed(1)}`, icon: Star, color: 'text-yellow-500' },
              ].map(({ label, value, icon: Icon, color }) => (
                <motion.div
                  key={label}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="glass-card flex items-center gap-4 p-5"
                >
                  <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-secondary-100 dark:bg-white/10 ${color}`}>
                    <Icon size={20} />
                  </span>
                  <div>
                    <p className="text-2xl font-extrabold text-secondary-900 dark:text-white">{value}</p>
                    <p className="text-xs text-secondary-500 dark:text-slate-400">{label}</p>
                  </div>
                </motion.div>
              ))}
            </div>

            {/* Progress to next tier */}
            {nextTier && (
              <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="glass-card p-6">
                <div className="mb-3 flex items-center justify-between text-sm">
                  <span className="text-secondary-500 dark:text-slate-400">{t('rewards.progressTo')} <strong className="capitalize">{nextTier}</strong></span>
                  <span className="font-bold text-secondary-700 dark:text-slate-200">{points} / {nextTarget} pts</span>
                </div>
                <ProgressBar current={points} target={nextTarget} />
                <div className="mt-3 flex items-center justify-between">
                  <Link to="/leaderboard" className="btn-primary gap-2 text-sm">
                    <Trophy size={14} /> {t('rewards.leaderboard')}
                  </Link>
                  <p className="text-xs text-secondary-400 dark:text-slate-500">
                    {t('rewards.pointsToTier', { points: Math.max(0, nextTarget - points), tier: nextTier })}
                  </p>
                </div>
              </motion.div>
            )}

            {/* How to earn */}
            <div>
              <h2 className="mb-4 text-lg font-bold text-secondary-900 dark:text-white">{t('rewards.howToEarn')}</h2>
              <div className="grid gap-3 sm:grid-cols-2">
                {bonusInfo.map(({ icon: Icon, label, value, desc }) => (
                  <div key={label} className="glass-card flex items-start gap-4 p-4">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                      <Icon size={18} />
                    </span>
                    <div>
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-bold text-secondary-800 dark:text-white">{label}</p>
                        <span className="rounded-full bg-success/10 px-2 py-0.5 text-xs font-bold text-success">{value}</span>
                      </div>
                      <p className="mt-0.5 text-xs text-secondary-500 dark:text-slate-400">{desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Earned badges */}
            <div>
              <h2 className="mb-4 flex items-center gap-2 text-lg font-bold text-secondary-900 dark:text-white">
                <Star size={18} className="text-yellow-500" /> {t('rewards.earnedBadges')}
              </h2>
              {earnedBadges.length === 0 ? (
                <div className="glass-card py-12 text-center">
                  <Truck size={36} className="mx-auto mb-3 text-secondary-300" />
                  <p className="font-semibold text-secondary-500 dark:text-slate-400">{t('rewards.noBadgesHint')}</p>
                </div>
              ) : (
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
                  {earnedBadges.map((eb) => (
                    <BadgeCard key={eb._id ?? eb.badge?._id} badge={eb.badge ?? eb} earned earnedAt={eb.earnedAt} />
                  ))}
                </div>
              )}
            </div>

            {/* All available badges */}
            {badges.filter((b) => b.category === 'volunteer').length > 0 && (
              <div>
                <h2 className="mb-4 flex items-center gap-2 text-lg font-bold text-secondary-900 dark:text-white">
                  <Lock size={18} className="text-secondary-400" /> {t('rewards.allBadges')}
                </h2>
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
                  {badges.filter((b) => b.category === 'volunteer').map((badge) => (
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
                  <Truck size={28} className="mx-auto mb-2 text-secondary-300" />
                  <p>{t('rewards.deliveryActivityHint')}</p>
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
