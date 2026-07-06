import { useEffect } from 'react';
import { ActivityIndicator, View, StatusBar } from 'react-native';
import { NavigationContainer, createNavigationContainerRef } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useDispatch, useSelector } from 'react-redux';
import { loadMe } from '../store/authSlice';
import { getToken } from '../api/client';

import LoginScreen from '../screens/auth/LoginScreen';
import RegisterScreen from '../screens/auth/RegisterScreen';
import ForgotPasswordScreen from '../screens/auth/ForgotPasswordScreen';

import DonorDashboard from '../screens/donor/DonorDashboard';
import DonateFood from '../screens/donor/DonateFood';

import NgoDashboard from '../screens/ngo/NgoDashboard';
import AvailableFood from '../screens/ngo/AvailableFood';

import VolunteerDashboard from '../screens/volunteer/VolunteerDashboard';
import DeliveryDetail from '../screens/volunteer/DeliveryDetail';

const Stack = createNativeStackNavigator();
const BRAND = '#E23744';

// Shared ref so push-notification tap handlers (registered outside the React
// tree, in App.js) can navigate once the container is mounted.
export const navigationRef = createNavigationContainerRef();

const screenOptions = {
  headerShown: false,
  animation: 'slide_from_right',
};

function AuthStack() {
  return (
    <Stack.Navigator screenOptions={screenOptions}>
      <Stack.Screen name="Login" component={LoginScreen} />
      <Stack.Screen name="Register" component={RegisterScreen} />
      <Stack.Screen name="ForgotPassword" component={ForgotPasswordScreen} />
    </Stack.Navigator>
  );
}

function DonorStack() {
  return (
    <Stack.Navigator screenOptions={screenOptions}>
      <Stack.Screen name="DonorHome" component={DonorDashboard} />
      <Stack.Screen name="DonateFood" component={DonateFood} />
    </Stack.Navigator>
  );
}

function NgoStack() {
  return (
    <Stack.Navigator screenOptions={screenOptions}>
      <Stack.Screen name="NgoHome" component={NgoDashboard} />
      <Stack.Screen name="AvailableFood" component={AvailableFood} />
    </Stack.Navigator>
  );
}

function VolunteerStack() {
  return (
    <Stack.Navigator screenOptions={screenOptions}>
      <Stack.Screen name="VolHome" component={VolunteerDashboard} />
      <Stack.Screen name="DeliveryDetail" component={DeliveryDetail} />
    </Stack.Navigator>
  );
}

function RoleNavigator({ role }) {
  if (role === 'donor') return <DonorStack />;
  if (role === 'ngo') return <NgoStack />;
  if (role === 'volunteer') return <VolunteerStack />;
  return null; // admin uses web app
}

export default function AppNavigator() {
  const dispatch = useDispatch();
  const { user, bootstrapped } = useSelector((s) => s.auth);

  useEffect(() => {
    (async () => {
      const token = await getToken();
      if (token) dispatch(loadMe());
      else dispatch({ type: 'auth/loadMe/rejected' });
    })();
  }, [dispatch]);

  if (!bootstrapped) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: BRAND }}>
        <StatusBar barStyle="light-content" backgroundColor={BRAND} />
        <ActivityIndicator color="#fff" size="large" />
      </View>
    );
  }

  return (
    <NavigationContainer ref={navigationRef}>
      <StatusBar barStyle="dark-content" backgroundColor="#F8FAFC" />
      <Stack.Navigator screenOptions={{ headerShown: false, animation: 'fade' }}>
        {!user ? (
          <Stack.Screen name="Auth">
            {() => <AuthStack />}
          </Stack.Screen>
        ) : (
          <Stack.Screen name="App">
            {() => <RoleNavigator role={user.role} />}
          </Stack.Screen>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}
