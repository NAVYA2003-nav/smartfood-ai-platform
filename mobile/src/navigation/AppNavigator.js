import { useEffect } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useDispatch, useSelector } from 'react-redux';
import { loadMe } from '../store/authSlice';
import { getToken } from '../api/client';

import LoginScreen from '../screens/auth/LoginScreen';
import DonorDashboard from '../screens/donor/DonorDashboard';
import NgoDashboard from '../screens/ngo/NgoDashboard';
import VolunteerDashboard from '../screens/volunteer/VolunteerDashboard';

const Stack = createNativeStackNavigator();

const BRAND = '#E23744';

function RoleNavigator({ role }) {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      {role === 'donor' && <Stack.Screen name="DonorHome" component={DonorDashboard} />}
      {role === 'ngo'   && <Stack.Screen name="NgoHome"   component={NgoDashboard} />}
      {role === 'volunteer' && <Stack.Screen name="VolHome" component={VolunteerDashboard} />}
      {/* Admin uses web app */}
    </Stack.Navigator>
  );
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
        <ActivityIndicator color="#fff" size="large" />
      </View>
    );
  }

  return (
    <NavigationContainer>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        {!user ? (
          <Stack.Screen name="Login" component={LoginScreen} />
        ) : (
          <Stack.Screen name="App">
            {() => <RoleNavigator role={user.role} />}
          </Stack.Screen>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}
