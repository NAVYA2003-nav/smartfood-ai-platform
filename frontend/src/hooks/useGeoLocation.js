import { useEffect, useRef } from 'react';

export function useVolunteerGPS({ socket, deliveryId, userId, active }) {
  const intervalRef = useRef(null);

  useEffect(() => {
    clearInterval(intervalRef.current);

    if (!active || !socket || !deliveryId || !userId || !navigator.geolocation) return;

    const push = () => {
      navigator.geolocation.getCurrentPosition(
        ({ coords }) => {
          socket.emit('volunteer:location_update', {
            deliveryId,
            volunteerId: userId,
            latitude: coords.latitude,
            longitude: coords.longitude,
          });
        },
        (err) => console.warn('[GPS]', err.message),
        { enableHighAccuracy: true, timeout: 8000, maximumAge: 5000 }
      );
    };

    push();
    intervalRef.current = setInterval(push, 10_000);

    return () => clearInterval(intervalRef.current);
  }, [active, socket, deliveryId, userId]);
}

export function useOneTimeLocation(onResult) {
  useEffect(() => {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => onResult({ lat: coords.latitude, lng: coords.longitude }),
      (err) => console.warn('[GPS one-shot]', err.message),
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 30000 }
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}
