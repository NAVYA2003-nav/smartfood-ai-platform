import { useCallback, useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useTranslation } from 'react-i18next';
import { MapPin, Heart, Sparkles, Building2, Navigation, RefreshCcw } from 'lucide-react';
import Alert from '../../components/common/Alert';
import Spinner from '../../components/common/Spinner';
import { getNearbyNgos } from '../../services/donorService';
import { fetchFavoriteNgos, addFavorite, removeFavorite } from '../../store/slices/favoriteSlice';

const scoreTone = (score) => {
  if (score >= 70) return 'bg-success/15 text-success';
  if (score >= 40) return 'bg-warning/15 text-warning';
  return 'bg-secondary-200/60 text-secondary-500 dark:bg-white/10 dark:text-slate-400';
};

const Ngos = () => {
  const { t } = useTranslation();
  const dispatch = useDispatch();
  const { items: favorites, status: favStatus } = useSelector((state) => state.favorites);
  const [tab, setTab] = useState('nearby');
  const [nearby, setNearby] = useState([]);
  const [nearbyStatus, setNearbyStatus] = useState('idle');
  const [nearbyError, setNearbyError] = useState(null);
  const favoriteIds = new Set(favorites.map((f) => f._id));

  const loadNearby = useCallback((coords) => {
    setNearbyStatus('loading');
    setNearbyError(null);
    getNearbyNgos(coords ? { lat: coords.lat, lng: coords.lng } : {})
      .then((res) => { setNearby(res?.data?.ngos || []); setNearbyStatus('succeeded'); })
      .catch((err) => {
        setNearbyError(err?.response?.data?.message || t('donorNgosPage.loadError'));
        setNearbyStatus('failed');
      });
  }, [t]);

  const locateAndLoadNearby = useCallback(() => {
    if (!navigator.geolocation) { loadNearby(); return; }
    navigator.geolocation.getCurrentPosition(
      (pos) => loadNearby({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
      () => loadNearby()
    );
  }, [loadNearby]);

  useEffect(() => { dispatch(fetchFavoriteNgos()); }, [dispatch]);
  useEffect(() => { locateAndLoadNearby(); }, [locateAndLoadNearby]);

  const toggleFavorite = (ngoId, isFav) => {
    if (isFav) dispatch(removeFavorite(ngoId));
    else dispatch(addFavorite(ngoId)).then(() => dispatch(fetchFavoriteNgos()));
  };

  const list = tab === 'nearby' ? nearby : favorites;
  const isLoading = tab === 'nearby' ? nearbyStatus === 'loading' : favStatus === 'loading';

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-primary">
            <Building2 size={14} aria-hidden="true" /> {t('donorNgosPage.eyebrow')}
          </p>
          <h1 className="mt-1 text-2xl font-extrabold text-secondary-900 dark:text-white sm:text-3xl">{t('donorNgosPage.heading')}</h1>
          <p className="mt-2 text-sm text-secondary-500 dark:text-slate-400">{t('donorNgosPage.subheading')}</p>
        </div>
        {tab === 'nearby' && (
          <button type="button" onClick={locateAndLoadNearby} className="btn-secondary shrink-0 gap-1.5 text-sm">
            <Navigation size={16} aria-hidden="true" /> {t('donorNgosPage.useMyLocation')}
          </button>
        )}
      </div>

      <div className="flex gap-2 border-b border-secondary-200/70 dark:border-white/10">
        <button
          type="button"
          onClick={() => setTab('nearby')}
          className={`px-4 py-2.5 text-sm font-semibold transition-colors ${tab === 'nearby' ? 'border-b-2 border-primary text-primary' : 'text-secondary-500 dark:text-slate-400'}`}
        >
          {t('donorNgosPage.nearbyTab')}
        </button>
        <button
          type="button"
          onClick={() => setTab('favorites')}
          className={`px-4 py-2.5 text-sm font-semibold transition-colors ${tab === 'favorites' ? 'border-b-2 border-primary text-primary' : 'text-secondary-500 dark:text-slate-400'}`}
        >
          {t('donorNgosPage.favoritesTab')} {favorites.length > 0 && `(${favorites.length})`}
        </button>
      </div>

      {tab === 'nearby' && nearbyError && <Alert variant="error">{nearbyError}</Alert>}

      <div className="glass-card p-6">
        {isLoading ? (
          <div className="grid place-items-center py-14"><Spinner size={28} /></div>
        ) : list.length === 0 ? (
          <div className="grid place-items-center gap-3 rounded-xl border border-dashed border-secondary-200 px-6 py-14 text-center dark:border-white/10">
            <Building2 size={32} className="text-secondary-300 dark:text-slate-600" aria-hidden="true" />
            <p className="text-sm text-secondary-500 dark:text-slate-400">
              {tab === 'nearby' ? t('donorNgosPage.noNearby') : t('donorNgosPage.noFavorites')}
            </p>
          </div>
        ) : (
          <ul className="grid gap-4 sm:grid-cols-2">
            {list.map((ngo) => {
              const isFav = tab === 'favorites' ? true : favoriteIds.has(ngo._id);
              return (
                <li key={ngo._id} className="flex flex-col gap-3 rounded-xl border border-secondary-200/70 bg-white/50 p-4 dark:border-white/10 dark:bg-white/[0.02]">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-secondary-900 dark:text-white">{ngo.organizationName || ngo.name}</p>
                      {ngo.address && (
                        <p className="mt-0.5 flex items-center gap-1 truncate text-xs text-secondary-400 dark:text-slate-500">
                          <MapPin size={12} aria-hidden="true" /> {ngo.address}
                        </p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => toggleFavorite(ngo._id, isFav)}
                      aria-label={isFav ? t('donorNgosPage.removeFavorite') : t('donorNgosPage.addFavorite')}
                      className="shrink-0 rounded-full p-2 text-secondary-400 hover:bg-danger/10 hover:text-danger dark:text-slate-500"
                    >
                      <Heart size={18} fill={isFav ? 'currentColor' : 'none'} className={isFav ? 'text-danger' : ''} aria-hidden="true" />
                    </button>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    {typeof ngo.distanceKm === 'number' && (
                      <span className="rounded-full border border-secondary-200 bg-white/50 px-2.5 py-1 font-medium text-secondary-500 dark:border-white/10 dark:bg-white/[0.02] dark:text-slate-400">
                        {t('donorNgosPage.distanceAway', { km: ngo.distanceKm })}
                      </span>
                    )}
                    {typeof ngo.recommendationScore === 'number' && (
                      <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-bold ${scoreTone(ngo.recommendationScore)}`}>
                        <Sparkles size={11} aria-hidden="true" /> {t('donorNgosPage.matchScore', { score: ngo.recommendationScore })}
                      </span>
                    )}
                    {!!ngo.rating && (
                      <span className="rounded-full border border-secondary-200 bg-white/50 px-2.5 py-1 font-medium text-secondary-500 dark:border-white/10 dark:bg-white/[0.02] dark:text-slate-400">
                        ⭐ {ngo.rating.toFixed?.(1) ?? ngo.rating}
                      </span>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {tab === 'nearby' && !isLoading && (
        <button type="button" onClick={() => loadNearby()} className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline">
          <RefreshCcw size={14} aria-hidden="true" /> {t('common.refresh')}
        </button>
      )}
    </div>
  );
};

export default Ngos;
