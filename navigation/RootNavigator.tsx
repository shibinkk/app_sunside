import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { AppTabNavigator } from './AppTabNavigator';
import { AuthStack } from './AuthStack';
import WeatherScreen from '../screens/WeatherScreen';
import SplashScreen from '../screens/SplashScreen';

const Stack = createNativeStackNavigator();

export function RootNavigator() {
  return (
    <NavigationContainer>
      <Stack.Navigator screenOptions={{ headerShown: false, animation: 'none' }}>
        <Stack.Screen name="Splash" component={SplashScreen} />
        <Stack.Screen name="MainTabs" component={AppTabNavigator} />
        <Stack.Screen name="Weather" component={WeatherScreen} />
        <Stack.Screen name="Auth" component={AuthStack} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
