import React from 'react';
import { useEffect, useRef } from 'react';
import { View, StyleSheet, Text, Animated, Platform } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { StatusBar } from 'react-native';
import { useAuth } from '../context/AuthContext';
import Geolocation from '@react-native-community/geolocation';

const Location = {
  requestForegroundPermissionsAsync: async () => ({ status: 'granted' }),
  getCurrentPositionAsync: () => new Promise(res => Geolocation.getCurrentPosition(pos => res({ coords: { latitude: pos.coords.latitude, longitude: pos.coords.longitude } }), err => console.log(err), { enableHighAccuracy: true })),
  reverseGeocodeAsync: async ({latitude, longitude}: {latitude: number, longitude: number}) => {
    try {
      const res = await fetch(`https://nominatim.openstreetmap.org/reverse?lat=${latitude}&lon=${longitude}&format=json`);
      const data = await res.json();
      return [{ city: data.address.city || data.address.town || data.address.village, country: data.address.country, region: data.address.state }];
    } catch (e) { return []; }
  }
};



export default function SplashScreen() {
    const navigation = useNavigation<any>();
    const { user, isLoading } = useAuth();
    const fadeAnim = useRef(new Animated.Value(0)).current;

    const requestPermissions = async () => {
        try {
            // Request Location
            await Location.requestForegroundPermissionsAsync();

            // Request Microphone
            // Audio permission skipped

            // Request Notifications - Handle Expo Go SDK 53+ limitations gracefully
            try {
                // Defer requiring notifications to avoid global side-effects on import
                const Notifications = require('expo-notifications');
                if (Notifications && typeof Notifications.requestPermissionsAsync === 'function') {
                    await Notifications.requestPermissionsAsync();
                }
            } catch (notifyError) {
                console.warn('Notifications permission skip (likely Expo Go):', notifyError);
            }
        } catch (error) {
            console.error('Error requesting permissions:', error);
        }
    };

    useEffect(() => {
        requestPermissions();

        // Fade in animation
        Animated.timing(fadeAnim, {
            toValue: 1,
            duration: 1000,
            useNativeDriver: true,
        }).start();

        // Navigate after 3 seconds to give time for permissions and branding
        if (!isLoading) {
            const timer = setTimeout(() => {
                if (user) {
                    navigation.replace('MainTabs');
                } else {
                    navigation.replace('Auth');
                }
            }, 2000);

            return () => clearTimeout(timer);
        }
    }, [isLoading, user]);


    return (
        <View style={styles.container}>
            <StatusBar barStyle="light-content" backgroundColor="transparent" translucent={true} />
            <Animated.Text style={[styles.logo, { opacity: fadeAnim }]}>
                Sunside
            </Animated.Text>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#000000',
        alignItems: 'center',
        justifyContent: 'center',
    },
    logo: {
        fontSize: 48,
        color: '#FFFFFF',
        letterSpacing: 2,
        fontFamily: 'NicoMoji',
    },
});
