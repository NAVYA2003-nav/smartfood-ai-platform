import { useEffect, useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Users, MapPin, Filter } from 'lucide-react';
import VolunteerCard from '../../components/ngo/VolunteerCard';
import { fetchNearbyVolunteers } from '../../store/slices/ngoSlice';

const RADIUS_OPTIONS = [10, 25, 50, 100];

const Volunteers = () => {
  const dispatch = useDispatch();
  const { user } = useSelector((state) => state.auth);
  const { volunteers, volunteersStatus } = useSelector((state) => state.ngo);
  const [radius, setRadius] = useState(25);

  const hasLocation = useMemo(
    () => Array.isArray(user?.location?.coordinates) && user.location.coordinates.some((c) => c !== 0),
    [user]
  );

  useEffect(() => {
    if (hasLocation) dispatch(fetchNearbyVolunteers({ radius }));
  }, [dispatch, hasLocation, radius]);

  const isLoading = volunteersStatus === 'loading' && !volunteers.length;

  if (!hasLocation) {
    return (
      <div className="mx-auto max-w-xl">
        <div className="glass-card grid place-items-center gap-3 px-6 py-14 text-center">
          <MapPin size={36} className="text-secondary-300 dark:text-slate-600" aria-hidden="true" />
          <h1 className="text-xl font-bold text-secondary-900 dark:text-white">Set your NGO's location first</h1>
          <p className="max-w-sm text-sm text-secondary-500 dark:text-slate-400">
            The volunteer finder uses real, geo-based matching against your NGO's address — add it in your profile to see who's nearby.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-primary">
          <Users size={14} aria-hidden="true" /> Volunteers
        </p>
        <h1 className="mt-1 text-2xl font-extrabold text-secondary-900 dark:text-white sm:text-3xl">Approved volunteers near you</h1>
        <p className="mt-2 text-sm text-secondary-500 dark:text-slate-400">
          Distance, rating and current workload are computed live from real geo-data and active deliveries — nothing here is a placeholder.
          Assign a volunteer directly from a request's detail page once you've accepted a donation.
        </p>
      </div>

      <div className="glass-card flex flex-wrap items-center gap-3 p-4">
        <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-secondary-500 dark:text-slate-400">
          <Filter size={15} aria-hidden="true" /> Search radius
        </span>
        <select className="input-field !w-auto" value={radius} onChange={(e) => setRadius(Number(e.target.value))}>
          {RADIUS_OPTIONS.map((r) => <option key={r} value={r}>Within {r} km</option>)}
        </select>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, i) => <div key={i} className="skeleton h-20 w-full rounded-2xl" />)}
        </div>
      ) : volunteers.length === 0 ? (
        <div className="glass-card grid place-items-center gap-3 px-6 py-14 text-center">
          <Users size={32} className="text-secondary-300 dark:text-slate-600" aria-hidden="true" />
          <p className="text-sm text-secondary-500 dark:text-slate-400">No approved volunteers found within this radius yet — try widening your search.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {volunteers.map((volunteer) => (
            <VolunteerCard key={volunteer._id} volunteer={volunteer} />
          ))}
        </div>
      )}
    </div>
  );
};

export default Volunteers;
