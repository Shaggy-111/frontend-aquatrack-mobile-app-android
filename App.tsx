import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { StatusBar } from 'react-native';

// Import all your screens
import LoginScreen from './screens/LoginScreen';
import CustomerAuthScreen from './screens/CustomerAuthScreen';
import DeliveryPartnerAuthScreen from './screens/DeliveryPartnerAuthScreen';
import DeliveryPartnerDashboard from './screens/DeliveryPartnerDashboard';

import PartnerScreen from './screens/PartnerScreen';
import SuperAdminScreen from './screens/SuperAdminScreen'; 
import SuperAdminDashboard from './screens/SuperAdminDashboard'; 
import CustomerDashboard from './screens/CustomerDashboard'; 
import PartnerDashboard from './screens/PartnerDashboard'; // Import the new partner dashboard
import ForgotPasswordScreen from './screens/ForgotPasswordScreen';

// Define a type for your navigation stack parameters and EXPORT it.
export type RootStackParamList = {
  Login: undefined;
  CustomerAuth: undefined;
  DeliveryPartnerAuth: undefined;
  DeliveryPartnerDashboard: undefined;
  PartnerScreen: undefined;
  SuperAdminScreen: undefined; 
  SuperAdminDashboard: undefined; 
  CustomerDashboard: undefined;
  PartnerDashboard: undefined; // Add the new partner dashboard screen
  ForgotPassword: { userType: string };
};

const Stack = createNativeStackNavigator<RootStackParamList>();

export default function App() {
  return (
    <NavigationContainer>
      <StatusBar barStyle="dark-content" />
      <Stack.Navigator initialRouteName="Login">
        <Stack.Screen
          name="Login"
          component={LoginScreen}
          options={{ headerShown: false }}
        />
        <Stack.Screen
          name="CustomerAuth"
          component={CustomerAuthScreen}
          options={{ headerShown: false }}
        />
        <Stack.Screen
          name="DeliveryPartnerAuth"
          options={{ headerShown: false }}
        >
          {({ navigation }) => (
            <DeliveryPartnerAuthScreen onSuccess={() => navigation.navigate('DeliveryPartnerDashboard')} />
          )}
        </Stack.Screen>
        <Stack.Screen
          name="DeliveryPartnerDashboard"
          component={DeliveryPartnerDashboard}
          options={{ headerShown: false }}
        />
        <Stack.Screen
          name="PartnerScreen"
          component={PartnerScreen}
          options={{ headerShown: false }}
        />
        <Stack.Screen
          name="SuperAdminScreen"
          component={SuperAdminScreen}
          options={{ headerShown: false }}
        />
        <Stack.Screen
          name="SuperAdminDashboard"
          component={SuperAdminDashboard}
          options={{ headerShown: false }}
        />
        <Stack.Screen
          name="CustomerDashboard"
          component={CustomerDashboard}
          options={{ headerShown: false }}
        />
        <Stack.Screen
          name="PartnerDashboard"
          component={PartnerDashboard}
          options={{ headerShown: false }}
        />
        <Stack.Screen
          name="ForgotPassword"
          component={ForgotPasswordScreen}
          options={{ headerShown: false }}
        />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
