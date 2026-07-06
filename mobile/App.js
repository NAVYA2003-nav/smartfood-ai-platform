import { useEffect, useRef } from 'react';
import { Platform } from 'react-native';
import { Provider, useSelector, useDispatch } from 'react-redux';
import * as Notifications from 'expo-notifications';
import store from './src/store/store';
import AppNavigator, { navigationRef } from './src/navigation/AppNavigator';
import client from './src/api/client';
import { setPushToken } from './src/store/authSlice';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
  }),
});

async function registerForPushNotifications() {
  try {
    const { status: existing } = await Notifications.getPermissionsAsync();
    let finalStatus = existing;

    if (existing !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }

    if (finalStatus !== 'granted') return null;

    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('default', {
        name: 'SmartFood AI',
        importance: Notifications.AndroidImportance.MAX,
        vibrationPattern: [0, 250, 250, 250],
        lightColor: '#E23744',
      });
    }

    const { data: token } = await Notifications.getExpoPushTokenAsync();
    return token;
  } catch {
    // Simulators and some configs don't support push — silently skip
    return null;
  }
}

function PushSetup() {
  const dispatch = useDispatch();
  const user = useSelector((s) => s.auth.user);
  const notifListener = useRef();
  const responseListener = useRef();
  const userId = user?._id;

  useEffect(() => {
    if (!userId) return;

    registerForPushNotifications().then((token) => {
      if (!token) return;
      dispatch(setPushToken(token));
      client.post('/push/register', { token, platform: 'expo' }).catch(() => {});
    });

    notifListener.current = Notifications.addNotificationReceivedListener((n) => {
      console.log('[push] received:', n.request.content.title);
    });

    responseListener.current = Notifications.addNotificationResponseReceivedListener((r) => {
      const data = r.notification.request.content.data || {};
      if (!navigationRef.isReady()) return;

      try {
        if (data.deliveryId) {
          navigationRef.navigate('DeliveryDetail', { deliveryId: data.deliveryId });
        } else if (data.screen) {
          navigationRef.navigate(data.screen, data.params || {});
        }
      } catch (err) {
        console.warn('[push] navigation failed:', err.message);
      }
    });

    return () => {
      Notifications.removeNotificationSubscription(notifListener.current);
      Notifications.removeNotificationSubscription(responseListener.current);
    };
  }, [userId]);

  return null;
}

function Root() {
  return (
    <>
      <PushSetup />
      <AppNavigator />
    </>
  );
}

export default function App() {
  return (
    <Provider store={store}>
      <Root />
    </Provider>
  );
}
