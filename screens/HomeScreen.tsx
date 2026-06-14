import React, { useState, useEffect, useRef } from 'react';
import { View, StyleSheet, TouchableOpacity, Text, Alert, Animated, Keyboard, PanResponder, ScrollView, Easing } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import LottieView from 'lottie-react-native';
import { getCurrentLocation, requestLocationPermission, watchLocation, clearWatch } from '../utils/locationHelper';
import MaterialCommunityIcon from 'react-native-vector-icons/MaterialCommunityIcons';
import Ionicons from 'react-native-vector-icons/Ionicons';
import Svg, { Path, Circle, Text as SvgText, G } from 'react-native-svg';
import { analyzeSunExposure } from '../utils/sunPath';
import MapLibreGL from '@maplibre/maplibre-react-native';
import CompassHeading from 'react-native-compass-heading';

MapLibreGL.setAccessToken(null);

const DEFAULT_CAMERA_SETTINGS = {
  centerCoordinate: [76.2711, 10.8505],
  zoomLevel: 12,
};


const CustomMoonIcon = ({ size = 18 }: { size?: number }) => (
  <Svg width={size} height={size} viewBox="0 0 100 100">
    <Circle cx="50" cy="50" r="48" fill="#1A2B48" />
    <Circle cx="45" cy="55" r="28" fill="#F8E7B0" />
    <Circle cx="35" cy="45" r="6" fill="#E8D790" opacity="0.4" />
    <Circle cx="50" cy="65" r="4" fill="#E8D790" opacity="0.4" />
    <Circle cx="72" cy="28" r="2" fill="#FFF" />
    <Circle cx="60" cy="35" r="1.5" fill="#FFF" />
    <Circle cx="82" cy="52" r="1.5" fill="#FFF" />
  </Svg>
);

export default function HomeScreen({ navigation, route }: any) {
  const insets = useSafeAreaInsets();
  const [location, setLocation] = useState<any>(null);
  const [routeCoordinates, setRouteCoordinates] = useState<any[]>([]);
  const [sunStats, setSunStats] = useState<any>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [isLocating, setIsLocating] = useState(false);
  const [mapHeading, setMapHeading] = useState(0);
  const [deviceHeading, setDeviceHeading] = useState(0);

  useEffect(() => {
    CompassHeading.start(3, ({ heading }: { heading: number; accuracy?: number }) => setDeviceHeading(heading));
    return () => { CompassHeading.stop(); };
  }, []);

  const cameraRef = useRef<any>(null);
  const isRouteActiveRef = useRef(false);

  const isPopupExpandedRef = useRef(true);
  const popupAnim = useRef(new Animated.Value(1)).current;
  const animatedHeading = useRef(new Animated.Value(0)).current;
  const locateScale = useRef(new Animated.Value(1)).current;
  const weatherScale = useRef(new Animated.Value(1)).current;
  const loadingSpin = useRef(new Animated.Value(0)).current;
  const popupVisibility = useRef(new Animated.Value(0)).current;
  const rotationAnim = useRef(new Animated.Value(0)).current;
  const rotationLoop = useRef<Animated.CompositeAnimation | null>(null);
  
  const sunSpinAnim = useRef(new Animated.Value(0)).current;
  const windAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    sunSpinAnim.setValue(0);
    windAnim.setValue(0);

    Animated.loop(
      Animated.timing(sunSpinAnim, {
        toValue: 1,
        duration: 8000,
        easing: Easing.linear,
        useNativeDriver: true,
      })
    ).start();

    Animated.loop(
      Animated.timing(windAnim, {
        toValue: 1,
        duration: 1500,
        easing: Easing.linear,
        useNativeDriver: true,
      })
    ).start();
  }, [sunSpinAnim, windAnim]);

  const panY = useRef(new Animated.Value(0)).current;
  const popupTranslateY = Animated.add(
    popupAnim.interpolate({
      inputRange: [0, 1],
      outputRange: [200, 0]
    }),
    panY
  );

  const buttonsTranslateY = Animated.multiply(
    popupVisibility,
    Animated.add(
      panY,
      popupAnim.interpolate({
        inputRange: [0, 1],
        outputRange: [-105, -290]
      })
    )
  );

  const togglePopup = () => {
    const newVal = !isPopupExpandedRef.current;
    isPopupExpandedRef.current = newVal;

    const toValue = newVal ? 1 : 0;
    Animated.spring(popupAnim, {
      toValue,
      useNativeDriver: true,
      friction: 8,
      tension: 40
    }).start();
  };

  const closeSunStats = () => {
    Animated.parallel([
      Animated.timing(panY, {
        toValue: 600,
        duration: 350,
        useNativeDriver: true
      }),
      Animated.timing(popupVisibility, {
        toValue: 0,
        duration: 350,
        useNativeDriver: true
      })
    ]).start(() => {
      setSunStats(null);
      setRouteCoordinates([]);
      setSearchQuery('');
      isRouteActiveRef.current = false;
      if (route.params) {
        route.params.routeSource = null;
        route.params.routeDest = null;
        route.params.t = null;
      }
      panY.setValue(0);
      popupAnim.setValue(1);
      isPopupExpandedRef.current = true;
    });
  };

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => false,
      onMoveShouldSetPanResponder: (_, gestureState) => Math.abs(gestureState.dy) > 10,
      onPanResponderMove: (_, gestureState) => {
        if (gestureState.dy < 0 && isPopupExpandedRef.current) {
          panY.setValue(gestureState.dy * 0.3);
        } else {
          panY.setValue(gestureState.dy);
        }
      },
      onPanResponderRelease: (_, gestureState) => {
        if (gestureState.dy > 60 || gestureState.vy > 0.4) {
          if (isPopupExpandedRef.current) {
            togglePopup();
            Animated.spring(panY, { toValue: 0, useNativeDriver: true }).start();
          } else {
            closeSunStats();
          }
        } else if (gestureState.dy < -60 || gestureState.vy < -0.4) {
          if (!isPopupExpandedRef.current) {
            togglePopup();
          }
          Animated.spring(panY, { toValue: 0, useNativeDriver: true }).start();
        } else {
          Animated.spring(panY, { toValue: 0, useNativeDriver: true }).start();
        }
      }
    })
  ).current;

  useEffect(() => {
    if (isLocating) {
      Animated.loop(
        Animated.timing(loadingSpin, {
          toValue: 1,
          duration: 1000,
          useNativeDriver: true,
        })
      ).start();
    } else {
      loadingSpin.setValue(0);
    }
  }, [isLocating, loadingSpin]);

  useEffect(() => {
    if (sunStats) {
      isPopupExpandedRef.current = true;

      panY.setValue(300);
      popupAnim.setValue(1);

      Animated.parallel([
        Animated.spring(panY, {
          toValue: 0,
          useNativeDriver: true,
          friction: 8,
          tension: 30
        }),
        Animated.spring(popupVisibility, {
          toValue: 1,
          useNativeDriver: true,
          friction: 8,
          tension: 40
        })
      ]).start();

      rotationLoop.current = Animated.loop(
        Animated.timing(rotationAnim, {
          toValue: 1,
          duration: 10000,
          useNativeDriver: true,
        })
      );
      rotationLoop.current.start();
    } else {
      rotationLoop.current?.stop();
      rotationAnim.setValue(0);
    }

    return () => {
      rotationLoop.current?.stop();
    };
  }, [sunStats, panY, popupAnim, popupVisibility, rotationAnim]);

  const spin = loadingSpin.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  useEffect(() => {
    Animated.spring(animatedHeading, {
      toValue: -mapHeading,
      useNativeDriver: true,
      friction: 8,
      tension: 40,
    }).start();
  }, [mapHeading, animatedHeading]);

  const clearSearch = () => {
    setSearchQuery('');
    setRouteCoordinates([]);
    if (sunStats) {
      closeSunStats();
    }
  };

  const handleWeatherPress = () => {
    Animated.sequence([
      Animated.timing(weatherScale, {
        toValue: 0.8,
        duration: 100,
        useNativeDriver: true,
      }),
      Animated.spring(weatherScale, {
        toValue: 1,
        friction: 4,
        useNativeDriver: true,
      }),
    ]).start(() => {
      navigation.navigate('Weather', {
        latitude: location?.latitude,
        longitude: location?.longitude,
      });
    });
  };

  const getLocation = async () => {
    Animated.sequence([
      Animated.timing(locateScale, {
        toValue: 0.8,
        duration: 100,
        useNativeDriver: true,
      }),
      Animated.spring(locateScale, {
        toValue: 1,
        friction: 4,
        useNativeDriver: true,
      }),
    ]).start();

    try {
      setIsLocating(true);
      const hasPermission = await requestLocationPermission();
      if (!hasPermission) {
        setIsLocating(false);
        Alert.alert('Permission Denied', 'We need location permission to show your position.');
        return;
      }

      const loc = await getCurrentLocation();
      setLocation(loc);
      
      if (cameraRef.current && !isRouteActiveRef.current) {
        cameraRef.current.setCamera({
          centerCoordinate: [loc.longitude, loc.latitude],
          zoomLevel: 12,
          animationDuration: 1000,
        });
      }
    } catch (error: any) {
      console.log('Error getting location:', error);
      Alert.alert('Error', 'Could not get your location. Make sure location services are enabled.');
    } finally {
      setIsLocating(false);
    }
  };

  const getRoute = async (
    start: { latitude: number, longitude: number },
    end: { latitude: number, longitude: number },
    date?: Date
  ) => {
    try {
      const startLoc = `${start.longitude},${start.latitude}`;
      const endLoc = `${end.longitude},${end.latitude}`;

      const response = await fetch(
        `https://router.project-osrm.org/route/v1/driving/${startLoc};${endLoc}?overview=full&geometries=geojson`
      );
      const data = await response.json();

      if (data.routes && data.routes.length > 0) {
        const coords = data.routes[0].geometry.coordinates.map((coord: any) => ({
          latitude: coord[1],
          longitude: coord[0],
        }));
        setRouteCoordinates(coords);

        const tripDate = date || new Date();
        const analysis = analyzeSunExposure(coords, tripDate);

        const durationSeconds = data.routes[0].duration;
        const totalMinutes = Math.round(durationSeconds / 60);
        const hours = Math.floor(totalMinutes / 60);
        const mins = totalMinutes % 60;
        const timeStr = hours > 0 ? `${hours}h ${mins}m` : `${mins}m`;

        setSunStats({ ...analysis, averageTime: timeStr });
      }
    } catch (error) {
      console.error('Error fetching route:', error);
      Alert.alert("Route Error", "Could not calculate the route. Please try again.");
    }
  };

  useEffect(() => {
    getLocation();
  }, []);

  // Listen to navigation parameters passed from TripFindScreen
  useEffect(() => {
    if (route.params?.routeSource && route.params?.routeDest) {
      try {
        const start = JSON.parse(route.params.routeSource);
        const end = JSON.parse(route.params.routeDest);
        const sourceName = route.params.sourceName || '';
        const destName = route.params.destName || '';
        const tripDateStr = route.params.tripDate;
        const tripDate = tripDateStr ? new Date(tripDateStr) : new Date();

        isRouteActiveRef.current = true;
        setSearchQuery('');
        
        // Fetch and show the route
        getRoute(start, end, tripDate);

        // Center map camera to fit both points
        if (cameraRef.current) {
          cameraRef.current.setCamera({
            centerCoordinate: [start.longitude, start.latitude],
            zoomLevel: 10,
            animationDuration: 1000,
          });
        }
      } catch (err) {
        console.error('Error parsing route params:', err);
      }
    }
  }, [route.params?.routeSource, route.params?.routeDest, route.params?.t]);

  // Listen to search screen selections
  useEffect(() => {
    if (route.params?.selectedPlace) {
      try {
        const place = JSON.parse(route.params.selectedPlace);
        const [lon, lat] = place.geometry.coordinates;
        setSearchQuery(place.properties.name || place.properties.city || '');
        if (cameraRef.current) {
          cameraRef.current.setCamera({
            centerCoordinate: [lon, lat],
            zoomLevel: 15,
            animationDuration: 1000,
          });
        }
      } catch (err) {
        console.error('Error parsing selectedPlace:', err);
      }
    }
  }, [route.params?.selectedPlace]);

  return (
    <SafeAreaView style={styles.container}>
      {/* Map Area - Show current location and route info */}
      <View style={styles.mapContainer}>
        <MapLibreGL.MapView
          style={StyleSheet.absoluteFillObject}
          mapStyle="https://basemaps.cartocdn.com/gl/positron-gl-style/style.json"
          logoEnabled={false}
          attributionEnabled={false}
          compassEnabled={false}
          onRegionIsChanging={(e: any) => setMapHeading(e.properties.heading || 0)}
          onRegionDidChange={(e: any) => setMapHeading(e.properties.heading || 0)}
        >
          <MapLibreGL.Camera
            ref={cameraRef}
            defaultSettings={DEFAULT_CAMERA_SETTINGS}
            followUserLocation={false}
          />
          
          <MapLibreGL.UserLocation
            visible={true}
            showsUserHeadingIndicator={true}
            onUpdate={(loc) => {
              if (loc && loc.coords) {
                setLocation({
                  latitude: loc.coords.latitude,
                  longitude: loc.coords.longitude,
                });
              }
            }}
          />
          
          {routeCoordinates.length > 0 && (
            <MapLibreGL.ShapeSource
              id="routeSource"
              shape={{
                type: 'FeatureCollection',
                features: [
                  {
                    type: 'Feature',
                    properties: {},
                    geometry: {
                      type: 'LineString',
                      coordinates: routeCoordinates.map((c) => [c.longitude, c.latitude]),
                    },
                  },
                ],
              }}
            >
              <MapLibreGL.LineLayer
                id="routeFill"
                style={{
                  lineColor: '#000',
                  lineWidth: 5,
                }}
              />
            </MapLibreGL.ShapeSource>
          )}
        </MapLibreGL.MapView>
      </View>

      {/* Header Search Bar */}
      <View style={[styles.searchContainer, { top: insets.top + 10 }]}>
        <TouchableOpacity
          style={styles.searchBar}
          activeOpacity={0.9}
          onPress={() => navigation.navigate('Search')}
        >
          <View style={styles.searchIcon}>
            <Svg width={24} height={24} viewBox="0 0 24 24" fill="none" stroke="#000000ff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <Circle cx="11" cy="11" r="8" />
              <Path d="M21 21l-4.35-4.35" />
            </Svg>
          </View>
          <Text style={[styles.searchInput, { color: searchQuery ? '#000' : '#999' }]}>
            {searchQuery || "Search here"}
          </Text>
          <TouchableOpacity
            style={styles.voiceButton}
            onPress={(e: any) => {
              if (searchQuery.length > 0) {
                e.stopPropagation();
                clearSearch();
              }
            }}
          >
            {searchQuery.length > 0 ? (
              <Ionicons name="close" size={24} color="#FFF" />
            ) : (
              <MaterialCommunityIcon name="microphone" size={24} color="#FFF" />
            )}
          </TouchableOpacity>
        </TouchableOpacity>
      </View>

      {/* Sun Stats Bottom Sheet */}
      {sunStats && (
        <Animated.View
          {...panResponder.panHandlers}
          style={[
            styles.sunStatsCard,
            {
              transform: [{ translateY: popupTranslateY }],
              opacity: popupVisibility.interpolate({
                inputRange: [0, 0.1, 1],
                outputRange: [0, 1, 1]
              })
            }
          ]}
        >
          <TouchableOpacity
            activeOpacity={0.9}
            onPress={togglePopup}
            style={styles.popupHandleArea}
          >
            <View style={styles.popupHandleBar} />
          </TouchableOpacity>
          <View style={styles.sunStatsHeader}>
            <View>
              <Text style={styles.sunStatsTitle}>Trip Analysis</Text>
              <Text style={styles.sunStatsSubtitle}>Best side to avoid sun</Text>
            </View>
            <View style={styles.bestSideBadge}>
              <Text style={styles.bestSideText}>{sunStats.bestSide === 'Left' ? 'LEFT' : sunStats.bestSide === 'Right' ? 'RIGHT' : 'ANY'}</Text>
            </View>
          </View>

          {/* Detailed Side Analysis */}
          <View style={styles.exposureDetails}>
            <View style={styles.exposureRow}>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                {sunStats.leftSunPercentage === 0 ? (
                  <View style={{ marginRight: 8 }}>
                    <CustomMoonIcon size={20} />
                  </View>
                ) : (
                  <Ionicons name="sunny" size={20} color="#FFA500" style={{ marginRight: 8 }} />
                )}
                <Text style={styles.exposureLabel}>Left Side Sun:</Text>
              </View>
              <Text style={styles.exposureValue}>{sunStats.leftSunPercentage}%</Text>
            </View>
            <View style={styles.exposureRow}>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                {sunStats.rightSunPercentage === 0 ? (
                  <View style={{ marginRight: 8 }}>
                    <CustomMoonIcon size={20} />
                  </View>
                ) : (
                  <Ionicons name="sunny" size={20} color="#FFA500" style={{ marginRight: 8 }} />
                )}
                <Text style={styles.exposureLabel}>Right Side Sun:</Text>
              </View>
              <Text style={styles.exposureValue}>{sunStats.rightSunPercentage}%</Text>
            </View>
          </View>

          <View style={styles.statsRow}>
            <View style={styles.statItem}>
              <Ionicons name="resize" size={18} color="#666" />
              <View style={{ marginLeft: 5 }}>
                <Text style={styles.statLabel}>Distance</Text>
                <Text style={styles.statValue} numberOfLines={1}>{sunStats.totalDistance} km</Text>
              </View>
            </View>

            <View style={styles.statDivider} />

            <View style={styles.statItem}>
              <Ionicons name="time-outline" size={18} color="#666" />
              <View style={{ marginLeft: 5 }}>
                <Text style={styles.statLabel}>Time</Text>
                <Text style={styles.statValue} numberOfLines={1}>{sunStats.averageTime}</Text>
              </View>
            </View>

            <View style={styles.statDivider} />

            <View style={styles.statItem}>
              <Animated.View style={{
                transform: [
                  {
                    rotate: rotationAnim.interpolate({
                      inputRange: [0, 1],
                      outputRange: ['0deg', '360deg']
                    })
                  }
                ]
              }}>
                <Ionicons name="sunny" size={18} color="#FFA500" />
              </Animated.View>
              <View style={{ marginLeft: 5 }}>
                <Text style={styles.statLabel}>Exposure</Text>
                <Text style={styles.statValue} numberOfLines={1}>{sunStats.sunExposurePercentage}%</Text>
              </View>
            </View>
          </View>
        </Animated.View>
      )}

      {/* Floating Buttons */}
      <Animated.View
        style={[
          styles.floatingButtons,
          { transform: [{ translateY: buttonsTranslateY }] }
        ]}
      >
        <TouchableOpacity style={styles.floatingButton} onPress={() => cameraRef.current?.setCamera({ heading: 0, animationDuration: 500 })}>
          <View style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}>
            {/* Background Dial */}
            <Svg width="44" height="44" viewBox="0 0 100 100" pointerEvents="none">
              <Circle cx="50" cy="50" r="45" stroke="#000" strokeWidth="2" fill="none" />
              <Circle cx="50" cy="50" r="40" stroke="#F0F0F0" strokeWidth="1" fill="none" />
              <SvgText x="50" y="18" fill="#000" fontSize="12" fontWeight="bold" textAnchor="middle">N</SvgText>
              <SvgText x="50" y="90" fill="#000" fontSize="12" fontWeight="bold" textAnchor="middle">S</SvgText>
              <SvgText x="85" y="55" fill="#000" fontSize="12" fontWeight="bold" textAnchor="middle">E</SvgText>
              <SvgText x="15" y="55" fill="#000" fontSize="12" fontWeight="bold" textAnchor="middle">W</SvgText>
            </Svg>

            {/* Rotating Needle */}
            <Animated.View
              pointerEvents="none"
              style={{
                position: 'absolute',
                width: 44,
                height: 44,
                alignItems: 'center',
                justifyContent: 'center',
                transform: [{
                  rotate: animatedHeading.interpolate({
                    inputRange: [-360, 360],
                    outputRange: ['-360deg', '360deg']
                  })
                }]
              }}
            >
              <Svg width="44" height="44" viewBox="0 0 100 100">
                <Path d="M50 20 L60 50 L40 50 Z" fill="#FF0000" />
                <Path d="M50 80 L60 50 L40 50 Z" fill="#000000" />
                <Circle cx="50" cy="50" r="5" fill="#FFF" stroke="#000" strokeWidth="1" />
              </Svg>
            </Animated.View>
          </View>
        </TouchableOpacity>
        <TouchableOpacity style={styles.floatingButton} onPress={getLocation}>
          <Animated.View style={{ transform: [{ scale: locateScale }] }}>
            {isLocating ? (
              <Animated.View style={{ transform: [{ rotate: spin }] }}>
                <Svg width="28" height="28" viewBox="0 0 24 24">
                  {/* Rotating Gradient-like Dash */}
                  <Circle cx="12" cy="12" r="9" stroke="#E0E0E0" strokeWidth="2" fill="none" />
                  <Path
                    d="M12 3 A9 9 0 0 1 21 12"
                    stroke="#FF0000"
                    strokeWidth="3"
                    strokeLinecap="round"
                    fill="none"
                  />
                  <Circle cx="12" cy="12" r="3" fill="#FF0000" />
                </Svg>
              </Animated.View>
            ) : (
              <Svg width="30" height="30" viewBox="0 0 24 24">
                {/* Outer Ring */}
                <Circle cx="12" cy="12" r="8" stroke="#000" strokeWidth="1.5" fill="none" />

                {/* Crosshairs */}
                <Path d="M12 2v2M12 20v2M2 12h2M20 12h2" stroke="#000" strokeWidth="1.5" strokeLinecap="round" />

                {/* Red Center Stroke Circle */}
                <Circle cx="12" cy="12" r="3.5" stroke="#FF0000" strokeWidth="1.5" fill="none" />
              </Svg>
            )}
          </Animated.View>
        </TouchableOpacity>
        <TouchableOpacity style={styles.floatingButton} onPress={handleWeatherPress}>
          <Animated.View style={{ width: 32, height: 32, transform: [{ scale: weatherScale }] }}>
            {/* Wind Layer */}
            <Animated.View style={[
              StyleSheet.absoluteFill,
              {
                opacity: windAnim.interpolate({
                  inputRange: [0, 0.2, 0.8, 1],
                  outputRange: [0, 1, 1, 0]
                }),
                transform: [{
                  translateX: windAnim.interpolate({
                    inputRange: [0, 1],
                    outputRange: [-4, 4]
                  })
                }]
              }
            ]}>
              <Svg width="32" height="32" viewBox="418 21 700 700">
                <Path d="M607.80038,586.60892h29.97563l17.50918,-0.00273c6.46471,0.00547 14.33087,-0.75244 19.5777,3.63635c3.13372,2.64038 5.07146,6.42995 5.37572,10.51776c0.7445,9.79542 -6.33392,15.87514 -15.56705,16.62485c-15.99143,0.30097 -33.00071,0.04104 -49.07504,0.04104h-15.43682c-6.67511,-0.00273 -13.13599,0.85915 -18.60829,-3.58982c-3.16792,-2.54188 -5.16312,-6.26305 -5.52511,-10.30709c-0.38798,-4.32586 1.02715,-8.61888 3.91132,-11.86394c3.46589,-3.87439 7.23794,-4.66239 12.08394,-5.01262c5.00797,-0.17784 10.68877,-0.0438 15.77883,-0.0438z" fill="#000000" />
                <Path d="M666.42077,532.81349c6.8661,0.43232 16.08884,-0.79895 22.77325,0.52807c2.03926,0.41043 3.97288,1.23127 5.68162,2.41875c3.38844,2.31751 5.65726,5.94566 6.26141,10.0061c0.63971,4.05771 -0.36937,8.20025 -2.80236,11.50552c-2.69374,3.6254 -6.18371,5.51882 -10.61682,6.22747c-4.63942,0.22984 -24.82618,0.46241 -28.53586,-0.29277c-2.13803,-0.42957 -4.16113,-1.30789 -5.93662,-2.57472c-3.40843,-2.4297 -5.5035,-5.9265 -6.1142,-10.0745c-0.58444,-4.2 0.53847,-8.45744 3.11702,-11.82291c2.86529,-3.76221 6.40479,-5.20963 10.91067,-5.73224c1.52759,-0.1368 3.74278,-0.28453 5.26189,-0.18877z" fill="#000000" />
                <Path d="M823.32341,651.38182l-0.51167,-0.19153c-1.52404,-0.54996 -4.15074,-1.04795 -5.73224,-1.37354c-18.0586,-3.69928 -34.0979,-17.12557 -41.22011,-34.0897c-1.45017,-3.45576 -2.82371,-6.97718 -2.49263,-10.8461c0.39126,-5.37654 3.70748,-10.40285 8.63255,-12.63827c3.78683,-1.7101 8.09626,-1.8469 11.9816,-0.37759c8.94721,3.40925 8.18383,10.1347 12.81613,16.69872c13.1308,18.60856 41.62232,14.92297 49.98673,-6.09889c2.71427,-6.78292 2.45432,-15.30329 -0.53354,-21.94941c-3.16572,-7.07022 -9.0594,-12.5562 -16.3403,-15.20479c-7.18513,-2.6185 -28.60372,-1.67999 -37.43601,-1.67999l-56.12229,0.01095c-6.13718,0 -16.09293,0.71413 -22.00468,-0.61563c-13.55873,-3.05081 -15.24912,-23.10405 -2.63901,-28.63654c5.69912,-2.50085 18.3976,-1.5596 25.26069,-1.55413l34.1633,-0.00547l32.35771,-0.01095c13.05143,-0.0082 24.63357,-0.79347 37.12409,4.05223c14.80804,5.68026 26.71851,17.06812 33.05544,31.60802c6.25211,14.39216 6.55035,30.67498 0.82906,45.28603c-5.88546,14.85457 -17.47033,26.7404 -32.16893,33.00346c-2.56103,1.11088 -4.54748,1.81954 -7.21522,2.53094c-2.10684,0.56091 -6.78839,1.22852 -8.55048,2.08222z" fill="#000000" />
              </Svg>
            </Animated.View>

            {/* Static Sun Body Layer */}
            <View style={StyleSheet.absoluteFill}>
              <Svg width="32" height="32" viewBox="418 21 700 700">
                <Path d="M951.67623,202.67175c18.92595,22.92704 27.906,52.46677 24.94001,82.04813c-2.93042,30.60986 -18.01756,56.77238 -41.57581,76.16102c-1.91258,-2.04856 -3.72937,-4.46841 -5.80337,-6.65869c-6.55308,-6.95804 -14.02551,-12.98878 -22.20934,-17.92562c-11.407,-6.85215 -24.03161,-11.43273 -37.17607,-13.48922c-5.47503,-0.80853 -10.00062,-0.99268 -15.50577,-1.33032c-1.96456,-5.52675 -3.06995,-9.10974 -5.52154,-14.68876c-13.53301,-30.81699 -36.24305,-56.70809 -65.03283,-74.14119c-4.80469,-2.89265 -12.44127,-7.11372 -17.61533,-9.1278c20.08334,-37.349 52.51494,-58.71094 94.98274,-61.23779c5.39296,-0.12943 10.13743,-0.06539 15.53584,0.44764c29.27681,2.92276 56.21968,17.2755 74.98147,39.9426z" fill="#f90d0d" />
              </Svg>
            </View>

            {/* Rotating Sun Rays Layer */}
            <Animated.View style={[
              StyleSheet.absoluteFill,
              {
                transform: [
                  { translateX: 4.48 },
                  { translateY: -5.31 },
                  {
                    rotate: sunSpinAnim.interpolate({
                      inputRange: [0, 1],
                      outputRange: ['0deg', '360deg']
                    })
                  },
                  { translateX: -4.48 },
                  { translateY: 5.31 }
                ]
              }
            ]}>
              <Svg width="32" height="32" viewBox="418 21 700 700">
                <G>
                  {[0, 45, 90, 135, 180, 225, 270, 315].map((angle) => (
                    <G key={angle} rotation={angle} originX={866} originY={255}>
                      <Path d="M866.0183,91.01819c10.59984,2.62715 13.98447,7.46066 13.34967,18.60319c-0.44052,7.70371 0.63205,16.54074 -0.13955,24.13959c-0.14502,1.56343 -0.52261,3.09649 -1.1273,4.54666c-3.15477,7.41935 -11.42617,10.11281 -18.60856,6.56868c-3.1329,-1.5585 -5.48598,-4.33871 -6.50382,-7.68612c-1.40638,-4.6914 -0.57185,-27.38383 -0.56365,-33.59361c0,-1.37184 1.00143,-4.39478 1.76481,-5.64525c2.79909,-4.58688 6.25211,-5.61397 10.97743,-6.93314z" fill="#f90d0d" />
                    </G>
                  ))}
                </G>
              </Svg>
            </Animated.View>

            {/* Cloud Layer (Static Foreground) */}
            <View style={StyleSheet.absoluteFill}>
              <Svg width="32" height="32" viewBox="418 21 700 700">
                <Path d="M656.53287,249.0711c31.1943,-12.20461 65.96776,-11.46693 96.61622,2.04992c32.22392,14.33332 57.42113,40.8956 70.03752,73.82873c3.74579,9.72265 6.35882,19.84421 7.79257,30.16469c5.89366,-1.30296 10.47125,-2.36322 16.51541,-2.86721c15.97365,-1.19049 31.90625,2.80619 45.42831,11.39606c16.20622,10.312 27.62417,26.67144 31.71471,45.44144c9.31933,43.25034 -21.66758,86.43773 -64.02592,95.43966c-8.44102,1.79217 -19.36647,2.01382 -28.10573,2.39413l-25.7335,1.22307c-58.3402,2.60481 -116.75948,2.91673 -175.12348,0.93577l-31.61758,-1.19843c-9.03805,-0.32014 -22.72839,-0.70865 -31.36832,-2.1342c-13.01586,-2.14515 -25.41938,-7.05927 -36.37274,-14.4113c-20.83981,-13.8504 -36.68097,-36.56319 -41.99216,-61.19948c-0.42636,-1.97823 -1.64157,-10.34812 -2.29818,-11.39059v-18.4827c1.19124,-2.75531 1.34674,-6.88141 2.02344,-9.88846c0.67868,-3.01524 1.43532,-5.85262 2.40179,-8.78852c7.70207,-23.21788 24.70957,-42.1898 46.95147,-52.37429c14.147,-6.46114 28.2866,-8.82354 43.75461,-8.02321c14.52076,-33.15229 39.44977,-58.84995 73.40156,-72.11508z" fill="#000000" />
              </Svg>
            </View>
          </Animated.View>
        </TouchableOpacity>
      </Animated.View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  mapContainer: {
    flex: 1,
    backgroundColor: '#F5F5F5',
    justifyContent: 'center',
    alignItems: 'center',
  },
  mapInfo: {
    backgroundColor: '#FFFFFF',
    padding: 20,
    borderRadius: 16,
    width: '85%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 5,
  },
  mapTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#000',
    marginTop: 12,
    marginBottom: 4,
  },
  mapDetail: {
    fontSize: 13,
    color: '#666',
    marginBottom: 2,
  },
  searchContainer: {
    position: 'absolute',
    top: 15,
    left: 20,
    right: 20,
    zIndex: 1,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 30,
    height: 55,
    paddingHorizontal: 15,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 5,
  },
  searchIcon: {
    marginRight: 10,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    color: '#000',
  },
  voiceButton: {
    width: 38,
    height: 38,
    backgroundColor: '#101010ff',
    borderRadius: 19,
    justifyContent: 'center',
    alignItems: 'center',
  },
  floatingButtons: {
    position: 'absolute',
    bottom: 110,
    right: 20,
    gap: 15,
    zIndex: 15,
  },
  floatingButton: {
    width: 56,
    height: 56,
    backgroundColor: '#FFFFFF',
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 5,
  },
  sunStatsCard: {
    position: 'absolute',
    bottom: 95,
    left: 20,
    right: 20,
    backgroundColor: '#FFF',
    borderRadius: 24,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.1,
    shadowRadius: 20,
    elevation: 8,
    zIndex: 10,
  },
  sunStatsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  sunStatsTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#000',
  },
  sunStatsSubtitle: {
    fontSize: 13,
    color: '#666',
    marginTop: 2,
  },
  bestSideBadge: {
    backgroundColor: '#000',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 12,
  },
  bestSideText: {
    color: '#FFF',
    fontWeight: '800',
    fontSize: 14,
    letterSpacing: 0.5,
  },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F8F9FA',
    borderRadius: 16,
    paddingVertical: 15,
    paddingHorizontal: 10,
  },
  statItem: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 2,
  },
  statDivider: {
    width: 1,
    height: 25,
    backgroundColor: '#E0E0E0',
    marginHorizontal: 5,
  },
  statLabel: {
    fontSize: 10,
    color: '#999',
    fontWeight: '600',
    marginBottom: 1,
  },
  statValue: {
    fontSize: 13,
    fontWeight: '700',
    color: '#000',
  },
  exposureDetails: {
    marginBottom: 15,
    backgroundColor: '#F8F9FA',
    borderRadius: 16,
    padding: 10,
  },
  exposureRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  exposureLabel: {
    fontSize: 14,
    color: '#666',
    fontWeight: '500',
  },
  exposureValue: {
    fontSize: 14,
    color: '#000',
    fontWeight: '700',
  },
  popupHandleArea: {
    width: '100%',
    height: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: -10,
    marginBottom: 5,
  },
  popupHandleBar: {
    width: 40,
    height: 5,
    borderRadius: 2.5,
    backgroundColor: '#E0E0E0',
  },
});
