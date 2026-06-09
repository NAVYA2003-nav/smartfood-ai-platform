import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { loadCurrentUser, markBootstrapped } from '../store/slices/authSlice';
import { getStoredAccessToken } from '../services/api';

/**
 * On first mount, if a persisted access token exists, validates the session
 * by fetching the current user — keeps the user logged in across page reloads.
 */
const useAuthBootstrap = () => {
  const dispatch = useDispatch();
  const bootstrapped = useSelector((state) => state.auth.bootstrapped);

  useEffect(() => {
    if (bootstrapped) return;

    if (getStoredAccessToken()) {
      dispatch(loadCurrentUser());
    } else {
      dispatch(markBootstrapped());
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
};

export default useAuthBootstrap;
