import Geolocation, { GeolocationResponse, GeolocationError } from '@react-native-community/geolocation';
import { PermissionsAndroid, Platform } from 'react-native';
import { promptForEnableLocationIfNeeded } from 'react-native-android-location-enabler';

export const requestLocationPermission = async (): Promise<boolean> => {
  if (Platform.OS === 'android') {
    try {
      // Request Location FIRST, exclusively! 
      // This ensures Android 12+ shows the "Precise / Approximate" graphic popup like Google Maps.
      const locationPermissions = [
        PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
        PermissionsAndroid.PERMISSIONS.ACCESS_COARSE_LOCATION,
      ];
      
      const locGrantedInfo = await PermissionsAndroid.requestMultiple(locationPermissions);
      const fineGranted = locGrantedInfo[PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION] === PermissionsAndroid.RESULTS.GRANTED;
      const coarseGranted = locGrantedInfo[PermissionsAndroid.PERMISSIONS.ACCESS_COARSE_LOCATION] === PermissionsAndroid.RESULTS.GRANTED;
      const locationGranted = fineGranted || coarseGranted;

      // Ask for other permissions sequentially after location
      const otherPermissions = [PermissionsAndroid.PERMISSIONS.RECORD_AUDIO];
      if (Number(Platform.Version) >= 33) {
        otherPermissions.push(PermissionsAndroid.PERMISSIONS.READ_MEDIA_IMAGES);
      } else {
        otherPermissions.push(PermissionsAndroid.PERMISSIONS.READ_EXTERNAL_STORAGE);
        otherPermissions.push(PermissionsAndroid.PERMISSIONS.WRITE_EXTERNAL_STORAGE);
      }
      
      // We don't need to block on these or return their status
      PermissionsAndroid.requestMultiple(otherPermissions).catch(console.warn);

      if (locationGranted) {
        try {
          // Force prompt to enable GPS via prompt for accuracy
          await promptForEnableLocationIfNeeded({
            interval: 10000,
          });

        } catch (error) {
          console.log('Location Enabler Error:', error);
          // If the user denied or there's an error, we can still return true if they have permission
        }
      }
      return locationGranted;
    } catch (err) {
      console.warn(err);
      return false;
    }
  } else if (Platform.OS === 'ios') {
    // iOS permissions are handled in Info.plist
    return true;
  }
  return false;
};

export const getCurrentLocation = (): Promise<{latitude: number; longitude: number}> => {
  return new Promise((resolve, reject) => {
    Geolocation.getCurrentPosition(
      (position: GeolocationResponse) => {
        resolve({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
        });
      },
      (error: GeolocationError) => {
        // Fallback to low accuracy / networking instantly if GPS takes too long
        Geolocation.getCurrentPosition(
          (fallbackPos: GeolocationResponse) => {
            resolve({
              latitude: fallbackPos.coords.latitude,
              longitude: fallbackPos.coords.longitude,
            });
          },
          (err: GeolocationError) => reject(err),
          { enableHighAccuracy: false, timeout: 10000, maximumAge: 60000 }
        );
      },
      // Use 1 minute cache, and 3000ms timeout before falling back to network
      { enableHighAccuracy: true, timeout: 3000, maximumAge: 60000 }
    );
  });
};

export const watchLocation = (
  callback: (location: {latitude: number; longitude: number}) => void
): number => {
  const watchId = Geolocation.watchPosition(
    (position: GeolocationResponse) => {
      callback({
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
      });
    },
    (error: GeolocationError) => {
      console.error('Location watch error:', error);
    },
    { enableHighAccuracy: true, timeout: 20000, maximumAge: 1000 }
  );

  return watchId;
};

export const clearWatch = (watchId: number): void => {
  Geolocation.clearWatch(watchId);
};
