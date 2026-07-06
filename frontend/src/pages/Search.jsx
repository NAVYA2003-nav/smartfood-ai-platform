import { useCallback, useEffect, useRef, useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Search as SearchIcon, User, Package, Building2, Bike, X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useSelector } from 'react-redux';
import Navbar from '../components/common/Navbar';
import Footer from '../components/common/Footer';
import PageTransition from '../components/common/PageTransition';
import StatusBadge from '../components/dashboard/StatusBadge';
import Spinner from '../components/common/Spinner';
import api from '../services/api';

const TYPE_FILTERS = [
  { key: 'all', tKey: 'search.filters.all', icon: SearchIcon },
  { key: 'donation', tKey: 'search.filters.donations', icon: Package },
  { key: 'ngo', tKey: 'search.filters.ngos', icon: Building2 },
  { key: 'volunteer', tKey: 'search.filters.volunteers', icon: Bike },
  { key: 'user', tKey: 'search.filters.users', icon: User },
];

function SkeletonCard() {
  return (
    <div className="glass-card animate-pulse p-4">
      <div className="flex items-center gap-3">
        <div className="h-10 w-10 rounded-full bg-secondary-200 dark:bg-white/10" />
        <div className="flex-1 space-y-2">
          <div className="h-3 w-1/2 rounded bg-secondary-200 dark:bg-white/10" />
          <div className="h-2.5 w-1/3 rounded bg-secondary-100 dark:bg-white/5" />
        </div>
      </div>
    </div>
  );
}

function DonationResult({ t, item }) {
  return (
    <div className="glass-card flex items-center gap-4 p-4 hover:border-primary/40 transition-colors">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
        <Package size={18} aria-hidden="true" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate font-semibold text-secondary-900 dark:text-white">{item.foodName}</p>
        <p className="text-xs text-secondary-400 dark:text-slate-500 capitalize">
          {t(`donation.categories.${item.category}`, item.category?.replace('_', ' '))} · {item.estimatedMeals ?? '?'} {t('impact.meals')}
        </p>
      </div>
      <StatusBadge status={item.status} />
    </div>
  );
}

function UserResult({ t, item }) {
  const initials = item.name?.split(' ').map((w) => w[0]).join('').slice(0, 2).toUpperCase() || '?';
  const roleColors = {
    donor: 'bg-success/15 text-success',
    ngo: 'bg-blue-500/15 text-blue-500',
    volunteer: 'bg-primary/15 text-primary',
    admin: 'bg-danger/15 text-danger',
  };
  return (
    <div className="glass-card flex items-center gap-4 p-4">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-primary to-accent text-sm font-bold text-white">
        {initials}
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate font-semibold text-secondary-900 dark:text-white">{item.name}</p>
        <p className="text-xs text-secondary-400 dark:text-slate-500">{item.email}</p>
      </div>
      <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide ${roleColors[item.role] || 'bg-secondary-100 text-secondary-500'}`}>
        {t(`roles.${item.role}`, item.role)}
      </span>
    </div>
  );
}

const SECTION_CONFIG = {
  donations: { tKey: 'search.sectionDonations', icon: Package, component: DonationResult },
  users: { tKey: 'search.sectionUsers', icon: User, component: UserResult },
};

export default function Search() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { t } = useTranslation();
  const user = useSelector((s) => s.auth.user);

  const [query, setQuery] = useState(searchParams.get('q') || '');
  const [type, setType] = useState(searchParams.get('type') || 'all');
  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);

  const debounceRef = useRef(null);

  const doSearch = useCallback(async (q, typeFilter, p = 1, append = false) => {
    if (q.length < 2) { setResults(null); setLoading(false); return; }
    setLoading(true);
    setError(null);
    try {
      const { data } = await api.get('/search', { params: { q, type: typeFilter, page: p, limit: 20 } });
      const res = data.results ?? data.data ?? {};
      setResults((prev) => {
        if (!append) return res;
        return {
          donations: [...(prev?.donations || []), ...(res.donations || [])],
          users: [...(prev?.users || []), ...(res.users || [])],
        };
      });
      setHasMore(data.hasMore ?? false);
    } catch (err) {
      if (!user) {
        setError(t('search.signInRequired'));
      } else {
        setError(err.response?.data?.message || t('search.searchFailed'));
      }
      setResults(null);
    } finally {
      setLoading(false);
    }
  }, [user, t]);

  useEffect(() => {
    clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      setPage(1);
      setSearchParams({ q: query, type }, { replace: true });
      doSearch(query, type, 1, false);
    }, 300);
    return () => clearTimeout(debounceRef.current);
  }, [query, type, doSearch, setSearchParams]);

  const loadMore = () => {
    const next = page + 1;
    setPage(next);
    doSearch(query, type, next, true);
  };

  const totalResults = results
    ? (results.donations?.length || 0) + (results.users?.length || 0)
    : 0;

  return (
    <PageTransition>
      <Navbar />
      <main className="mx-auto max-w-3xl px-4 pb-28 pt-32">
        {/* Search bar */}
        <div className="relative mb-6">
          <SearchIcon size={20} className="absolute left-4 top-1/2 -translate-y-1/2 text-secondary-400 dark:text-slate-500" aria-hidden="true" />
          <input
            autoFocus
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('search.placeholder')}
            className="w-full rounded-2xl border border-secondary-200 bg-white/80 py-4 pl-12 pr-12 text-base text-secondary-900 placeholder:text-secondary-400 shadow-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 dark:border-white/10 dark:bg-white/5 dark:text-white dark:placeholder:text-slate-500"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              className="absolute right-4 top-1/2 -translate-y-1/2 rounded-lg p-1 text-secondary-400 hover:text-secondary-700 dark:text-slate-500"
            >
              <X size={18} aria-hidden="true" />
            </button>
          )}
        </div>

        {/* Type filters */}
        <div className="mb-6 flex flex-wrap gap-2">
          {TYPE_FILTERS.map(({ key, tKey, icon: Icon }) => (
            <button
              key={key}
              type="button"
              onClick={() => setType(key)}
              className={`inline-flex items-center gap-1.5 rounded-full border px-4 py-2 text-sm font-semibold transition-colors ${
                type === key
                  ? 'border-primary bg-primary text-white shadow-glow'
                  : 'border-secondary-200 text-secondary-600 hover:border-primary/40 hover:text-primary dark:border-white/10 dark:text-slate-300'
              }`}
            >
              <Icon size={14} aria-hidden="true" />
              {t(tKey)}
            </button>
          ))}
        </div>

        {/* Results */}
        <AnimatePresence mode="wait">
          {!query || query.length < 2 ? (
            <motion.div key="idle" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex flex-col items-center gap-3 py-16 text-center">
              <SearchIcon size={40} className="text-secondary-200 dark:text-slate-700" />
              <p className="text-secondary-400 dark:text-slate-500">{t('search.typeMinChars')}</p>
            </motion.div>
          ) : loading && !results ? (
            <motion.div key="loading" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-3">
              {[...Array(5)].map((_, i) => <SkeletonCard key={i} />)}
            </motion.div>
          ) : error ? (
            <motion.div key="error" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="glass-card p-8 text-center">
              <p className="text-secondary-500 dark:text-slate-400">{error}</p>
              {!user && (
                <Link to="/login" className="btn-primary mt-4 inline-flex">{t('auth.signIn')}</Link>
              )}
            </motion.div>
          ) : results && totalResults === 0 ? (
            <motion.div key="empty" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex flex-col items-center gap-3 py-16 text-center">
              <SearchIcon size={40} className="text-secondary-200 dark:text-slate-700" />
              <p className="font-semibold text-secondary-600 dark:text-slate-300">{t('search.noResults')}</p>
              <p className="text-sm text-secondary-400 dark:text-slate-500">{t('search.noResultsHint')}</p>
            </motion.div>
          ) : results ? (
            <motion.div key="results" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-8">
              <p className="text-sm text-secondary-400 dark:text-slate-500">
                {t('search.resultsFor', { count: totalResults, query })}
              </p>

              {results.donations?.length > 0 && (
                <section>
                  <h2 className="mb-3 flex items-center gap-2 text-sm font-bold uppercase tracking-widest text-primary">
                    <Package size={14} /> {t('search.donationsCount', { count: results.donations.length })}
                  </h2>
                  <div className="space-y-2">
                    {results.donations.map((item) => (
                      <motion.div key={item._id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
                        <DonationResult t={t} item={item} />
                      </motion.div>
                    ))}
                  </div>
                </section>
              )}

              {results.users?.length > 0 && (
                <section>
                  <h2 className="mb-3 flex items-center gap-2 text-sm font-bold uppercase tracking-widest text-primary">
                    <User size={14} /> {t('search.peopleCount', { count: results.users.length })}
                  </h2>
                  <div className="space-y-2">
                    {results.users.map((item) => (
                      <motion.div key={item._id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
                        <UserResult t={t} item={item} />
                      </motion.div>
                    ))}
                  </div>
                </section>
              )}

              {hasMore && (
                <div className="flex justify-center">
                  <button
                    type="button"
                    onClick={loadMore}
                    disabled={loading}
                    className="btn-secondary gap-2 disabled:opacity-60"
                  >
                    {loading ? <Spinner size={15} /> : null}
                    {t('search.showMore')}
                  </button>
                </div>
              )}
            </motion.div>
          ) : null}
        </AnimatePresence>
      </main>
      <Footer />
    </PageTransition>
  );
}
