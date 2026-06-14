import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Dimensions, ActivityIndicator, PanResponder, Image } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import { useNavigation, useRoute } from '@react-navigation/native';
import { StatusBar } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Geolocation from '@react-native-community/geolocation';

import { requestLocationPermission, getCurrentLocation } from '../utils/locationHelper';

const Location = {
    requestForegroundPermissionsAsync: async () => {
        const granted = await requestLocationPermission();
        return { status: granted ? 'granted' : 'denied' };
    },
    getCurrentPositionAsync: async (): Promise<{ coords: { latitude: number, longitude: number } }> => {
        const loc = await getCurrentLocation();
        return { coords: { latitude: loc.latitude, longitude: loc.longitude } };
    },
    reverseGeocodeAsync: async ({ latitude, longitude }: { latitude: number, longitude: number }) => {
        try {
            const res = await fetch(
                `https://nominatim.openstreetmap.org/reverse?lat=${latitude}&lon=${longitude}&format=json`,
                { headers: { 'User-Agent': 'SunsideWeatherApp/1.0 (contact@sunside.app)' } }
            );
            if (!res.ok) {
                console.warn('[Location Debug] Nominatim HTTP error:', res.status);
                return [];
            }
            const data = await res.json();
            const addr = data.address || {};
            const city = addr.city || addr.town || addr.village
                || addr.municipality || addr.county || addr.suburb
                || addr.hamlet || addr.locality || data.name
                || addr.state_district;
            console.log('[Location Debug] Nominatim address:', JSON.stringify(addr));
            console.log('[Location Debug] Resolved city:', city);
            return [{ city, country: addr.country, region: addr.state }];
        } catch (e) {
            console.warn('[Location Debug] Reverse geocode failed:', e);
            return [];
        }
    }
};
import LottieView from 'lottie-react-native';
import Svg, { Path, Circle, Defs, LinearGradient as SvgLinearGradient, Stop, G, Line, Text as SvgText, Rect } from 'react-native-svg';

const { width } = Dimensions.get('window');

// Weather icon mapping to Lottie files
const getWeatherLottieSource = (code: number) => {
    if (code === 0) return require('../assets/lottie/weather/clear-day.json');
    if (code >= 1 && code <= 2) return require('../assets/lottie/weather/partly-cloudy-day.json');
    if (code === 3) return require('../assets/lottie/weather/cloudy.json');
    if (code === 45 || code === 48) return require('../assets/lottie/weather/fog.json');
    if (code >= 51 && code <= 57) return require('../assets/lottie/weather/drizzle.json');
    if (code >= 61 && code <= 67) return require('../assets/lottie/weather/rain.json');
    if (code >= 71 && code <= 77) return require('../assets/lottie/weather/cloudy.json');
    if (code >= 80 && code <= 82) return require('../assets/lottie/weather/extreme-rain.json');
    if (code >= 85 && code <= 86) return require('../assets/lottie/weather/cloudy.json');
    if (code >= 95 && code <= 99) return require('../assets/lottie/weather/thunderstorms.json');
    return require('../assets/lottie/weather/overcast.json');
};

const humidityLottieSource = require('../assets/lottie/weather/humidity.json');
const windLottieSource = require('../assets/lottie/weather/wind.json');
const weatherLoaderLottie = require('../assets/lottie/1120ca72-1181-11ee-b0eb-277173653eda (1).json');

// --- Overview Graph Component ---
const OverviewGraph = ({ data, activeTab }: { data: number[], activeTab: string }) => {
    const getCurrentDayIndex = () => (new Date().getDay() + 6) % 7;
    const [activeIndex, setActiveIndex] = useState(getCurrentDayIndex());
    const graphWidth = width - 48;
    const graphHeight = 240;
    const paddingLeft = 45;
    const paddingRight = 20;
    const paddingTop = 40;
    const paddingBottom = 40;

    useEffect(() => {
        setActiveIndex(getCurrentDayIndex());
    }, [activeTab]);

    const minVal = activeTab === 'Humidity' ? 0 : Math.min(...data);
    const maxVal = activeTab === 'Humidity' ? 100 : Math.max(...data, 1);
    const range = maxVal - minVal;

    const points = data.map((val, i) => {
        const x = (i / (data.length - 1)) * (graphWidth - paddingLeft - paddingRight) + paddingLeft;
        const innerHeight = graphHeight - paddingTop - paddingBottom;
        const y = graphHeight - paddingBottom - ((val - minVal) / (range || 1)) * innerHeight;
        return { x, y };
    });

    const panResponder = PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderMove: (evt) => {
            const touchX = evt.nativeEvent.locationX;
            const step = (graphWidth - paddingLeft - paddingRight) / (data.length - 1);
            const index = Math.round((touchX - paddingLeft) / step);
            if (index >= 0 && index < data.length) {
                setActiveIndex(index);
            }
        },
    });

    let d = `M ${points[0].x} ${points[0].y}`;
    for (let i = 0; i < points.length - 1; i++) {
        const curr = points[i];
        const next = points[i + 1];
        const cp1x = curr.x + (next.x - curr.x) / 2;
        const cp1y = curr.y;
        const cp2x = curr.x + (next.x - curr.x) / 2;
        const cp2y = next.y;
        d += ` C ${cp1x} ${cp1y}, ${cp2x} ${cp2y}, ${next.x} ${next.y}`;
    }

    const fillD = `${d} L ${points[points.length - 1].x} ${graphHeight - paddingBottom} L ${points[0].x} ${graphHeight - paddingBottom} Z`;
    const labels = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    const activePoint = points[activeIndex];

    return (
        <View style={{ height: 280, marginTop: 0, alignItems: 'center' }} {...panResponder.panHandlers}>
            <Svg width={graphWidth} height={graphHeight} style={{ overflow: 'visible' }}>
                <Defs>
                    <SvgLinearGradient id="lineGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                        <Stop offset="0%" stopColor="#3B82F6" stopOpacity="0.4" />
                        <Stop offset="50%" stopColor="#3B82F6" stopOpacity="1" />
                        <Stop offset="100%" stopColor="#3B82F6" stopOpacity="0.4" />
                    </SvgLinearGradient>
                    <SvgLinearGradient id="fillGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                        <Stop offset="0%" stopColor="#3B82F6" stopOpacity="0.12" />
                        <Stop offset="100%" stopColor="#3B82F6" stopOpacity="0" />
                    </SvgLinearGradient>
                </Defs>

                {[0, 0.2, 0.4, 0.6, 0.8, 1].map((p, i) => {
                    const y = paddingTop + (1 - p) * (graphHeight - paddingTop - paddingBottom);
                    return (
                        <G key={i}>
                            <Line x1={paddingLeft} y1={y} x2={graphWidth - paddingRight} y2={y} stroke="#F1F5F9" strokeWidth="1" />
                            <SvgText x="0" y={y + 4} fill="#94A3B8" fontSize="10" fontWeight="700">
                                {activeTab === 'Humidity' ? `${Math.round(p * 100)}%` : Math.round(minVal + p * range).toString()}
                            </SvgText>
                        </G>
                    );
                })}

                <Path d={fillD} fill="url(#fillGrad)" />
                <Path d={d} fill="none" stroke="url(#lineGrad)" strokeWidth="3" strokeLinecap="round" />
                <Line x1={activePoint.x} y1={paddingTop} x2={activePoint.x} y2={graphHeight - paddingBottom} stroke="#3B82F6" strokeWidth="1" strokeDasharray="4 4" opacity="0.2" />
                <Circle cx={activePoint.x} cy={activePoint.y} r="5" fill="#FFFFFF" stroke="#3B82F6" strokeWidth="2.5" />

                {labels.map((l, i) => (
                    <SvgText key={i} x={(i / (labels.length - 1)) * (graphWidth - paddingLeft - paddingRight) + paddingLeft} y={graphHeight - 5} fill="#94A3B8" fontSize="10" fontWeight="700" textAnchor="middle">{l}</SvgText>
                ))}
            </Svg>

            <View style={[styles.graphTooltip, { left: activePoint.x - 45, top: activePoint.y - 45 }]}>
                <Ionicons name={activeTab === 'Humidity' ? 'water' : activeTab === 'Rainfall' ? 'umbrella' : 'speedometer'} size={10} color="#3B82F6" style={{ marginRight: 4 }} />
                <Text style={styles.graphTooltipText}>
                    {activeTab === 'Humidity' ? 'Humidity' : 'Avg'} {Math.round(data[activeIndex])}{activeTab === 'Humidity' ? '%' : activeTab === 'Wind' ? ' km/h' : 'mm'}
                </Text>
                <View style={styles.tooltipArrow} />
            </View>
        </View>
    );
};

// --- Sunrise & Sunset Component ---
const SunriseSunset = ({ sunrise, sunset }: { sunrise: string, sunset: string }) => {
    const riseTime = new Date(sunrise);
    const setTime = new Date(sunset);
    const now = new Date();
    const totalDuration = setTime.getTime() - riseTime.getTime();
    const currentProgress = Math.max(0, Math.min(1, (now.getTime() - riseTime.getTime()) / totalDuration));
    const radius = 35;
    const centerX = 50;
    const centerY = 50;
    const arcPath = `M ${centerX - radius} ${centerY} A ${radius} ${radius} 0 0 1 ${centerX + radius} ${centerY}`;
    const angle = Math.PI + (currentProgress * Math.PI);
    const sunX = centerX + radius * Math.cos(angle);
    const sunY = centerY + radius * Math.sin(angle);

    return (
        <View style={styles.detailCardContent}>
            <Svg width="100" height="60" viewBox="0 0 100 60">
                <Path d={arcPath} stroke="#E2E8F0" strokeWidth="2" strokeDasharray="2 2" fill="none" />
                <Path d={`M ${centerX - radius} ${centerY} A ${radius} ${radius} 0 0 1 ${sunX} ${sunY}`} stroke="#FFB800" strokeWidth="2" fill="none" />
                <Circle cx={sunX} cy={sunY} r="4" fill="#FFB800" />
                <Line x1="0" y1={centerY} x2="100" y2={centerY} stroke="#F1F5F9" strokeWidth="1" />
            </Svg>
            <View style={styles.sunRow}>
                <View><Text style={styles.sunLabel}>Sunrise</Text><Text style={styles.sunTime}>{riseTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</Text></View>
                <View style={{ alignItems: 'flex-end' }}><Text style={styles.sunLabel}>Sunset</Text><Text style={styles.sunTime}>{setTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</Text></View>
            </View>
        </View>
    );
};

// --- UV Index Component ---
const UVIndex = ({ value }: { value: number }) => {
    const getUVStatus = (val: number) => {
        if (val <= 2) {
            return {
                label: 'Low Risk',
                color: '#10B981',
                image: require('../assets/images/good_uv.png')
            };
        }
        if (val <= 5) {
            return {
                label: 'Moderate',
                color: '#F59E0B',
                image: require('../assets/images/medium_uv.png')
            };
        }
        return {
            label: 'High Risk',
            color: '#EF4444',
            image: require('../assets/images/high_uv.png')
        };
    };

    const status = getUVStatus(value);

    const radius = 45;
    const centerX = 70; // Centered for 140 width
    const centerY = 70; // Moved down to provide top room
    const normalizedValue = Math.min(12, value);
    const progress = normalizedValue / 12;
    const angle = progress * Math.PI;

    const gaugePath = `M ${centerX - radius} ${centerY} A ${radius} ${radius} 0 0 1 ${centerX + radius} ${centerY}`;

    // Calculate arc point for progress
    const arcX = centerX - radius * Math.cos(angle);
    const arcY = centerY - radius * Math.sin(angle);
    const progressPath = `M ${centerX - radius} ${centerY} A ${radius} ${radius} 0 0 1 ${arcX} ${arcY}`;

    // Scale markers
    const scalePoints = [0, 3, 6, 9, 12];

    return (
        <View style={styles.uvContainer}>
            <View style={styles.uvLeftSection}>
                <View style={{ height: 95, width: 140, alignItems: 'center', justifyContent: 'center' }}>
                    <Svg width="140" height="95" viewBox="0 0 140 95">
                        <Path d={gaugePath} stroke="#F1F5F9" strokeWidth="6" fill="none" strokeLinecap="round" />
                        <Path d={progressPath} stroke={status.color} strokeWidth="6" fill="none" strokeLinecap="round" />

                        {scalePoints.map((val, i) => {
                            const p = val / 12;
                            const a = Math.PI + (p * Math.PI);
                            const tx = centerX + (radius + 12) * Math.cos(a);
                            const ty = centerY + (radius + 12) * Math.sin(a);
                            return (
                                <SvgText key={i} x={tx} y={ty} textAnchor="middle" fontSize="8" fontWeight="bold" fill="#94A3B8">{val}</SvgText>
                            );
                        })}

                        <SvgText x={centerX} y={centerY + 5} textAnchor="middle" fontSize="20" fontWeight="900" fill="#1E293B">{value.toFixed(1)}</SvgText>
                        <SvgText x={centerX} y={centerY + 19} textAnchor="middle" fontSize="8" fontWeight="bold" fill="#94A3B8">UV INDEX</SvgText>
                    </Svg>
                </View>
                <View style={styles.uvStatusRow}>
                    <Ionicons name="sunny" size={12} color={status.color} style={{ marginRight: 4 }} />
                    <Text style={[styles.uvStatusText, { color: status.color }]} numberOfLines={1}>
                        {status.label}
                    </Text>
                </View>
            </View>
            <View style={styles.uvImageSection}>
                <Image source={status.image} style={styles.uvClipart} resizeMode="contain" />
            </View>
        </View>
    );
};

// --- Air Quality Component ---
const AirQuality = ({ aqi, pm25 }: { aqi: number, pm25: number }) => {
    const getAQIStatus = (val: number) => {
        if (val <= 50) {
            return {
                label: 'Good',
                color: '#10B981',
                image: require('../assets/images/good.png')
            };
        }
        if (val <= 100) {
            return {
                label: 'Moderate',
                color: '#F59E0B',
                image: require('../assets/images/low.png')
            };
        }
        if (val <= 150) {
            return {
                label: 'Poor',
                color: '#EF4444',
                image: require('../assets/images/very_low.png')
            };
        }
        return {
            label: 'Hazardous',
            color: '#7E1F27',
            image: require('../assets/images/high.png')
        };
    };

    const status = getAQIStatus(aqi);

    return (
        <View style={styles.aqiContainer}>
            <View style={styles.aqiTextSection}>
                <View style={styles.aqiTopRow}>
                    <Text style={styles.aqiVal}>{aqi}</Text>
                    <View style={[styles.aqiBadge, { backgroundColor: status.color }]}>
                        <Text style={styles.aqiBadgeText}>AQI</Text>
                    </View>
                </View>
                <Text style={[styles.aqiDesc, { color: status.color }]}>{status.label}</Text>
                <View style={styles.aqiBarBg}>
                    <View style={[styles.aqiBarFill, { width: `${Math.min(100, (aqi / 200) * 100)}%`, backgroundColor: status.color }]} />
                </View>
                <Text style={styles.aqiPM}>PM 2.5: {pm25.toFixed(1)}</Text>
            </View>
            <View style={styles.aqiImageSection}>
                <Image source={status.image} style={styles.aqiClipart} resizeMode="contain" />
            </View>
        </View>
    );
};

// --- Card Wrapper ---
const DetailCard = ({ title, children, icon, isFullWidth }: { title: string, children: React.ReactNode, icon?: string, isFullWidth?: boolean }) => (
    <View style={[styles.detailCard, isFullWidth && styles.detailCardFullWidth]}>
        <View style={styles.detailCardHeader}>
            <Ionicons name={icon as any} size={14} color="#3B82F6" style={{ marginRight: 6 }} />
            <Text style={styles.detailCardTitle}>{title}</Text>
        </View>
        <View style={{ flex: 1, justifyContent: 'center' }}>
            {children}
        </View>
    </View>
);

export default function WeatherScreen() {
    const navigation = useNavigation<any>();
    const route = useRoute<any>();
    const insets = useSafeAreaInsets();
    const [loading, setLoading] = useState(true);
    const [weatherData, setWeatherData] = useState<any>(null);
    const [locationName, setLocationName] = useState({ city: 'Loading...', country: '' });
    const [activeOverviewTab, setActiveOverviewTab] = useState<'Humidity' | 'Rainfall' | 'Wind'>('Humidity');

    const getWeatherCondition = (code: number) => {
        if (code === 0) return 'Sunny';
        if (code === 1) return 'Clear';
        if (code === 2) return 'Partly Cloudy';
        if (code === 3) return 'Cloudy';
        if (code === 45 || code === 48) return 'Foggy';
        if (code >= 51 && code <= 55) return 'Drizzle';
        if (code >= 56 && code <= 57) return 'Freezing Drizzle';
        if (code >= 61 && code <= 63) return 'Rainy';
        if (code === 65) return 'Heavy Rain';
        if (code >= 66 && code <= 67) return 'Freezing Rain';
        if (code >= 71 && code <= 75) return 'Snowy';
        if (code === 77) return 'Snow Grains';
        if (code >= 80 && code <= 82) return 'Showers';
        if (code >= 85 && code <= 86) return 'Snow Showers';
        if (code === 95) return 'Thunderstorm';
        if (code === 96 || code === 99) return 'Thunderstorm';
        return 'Overcast';
    };

    const fetchWeather = async () => {
        try {
            setWeatherData(null);
            setLoading(true);

            let latitude = route.params?.latitude || 10.8505;
            let longitude = route.params?.longitude || 76.2711;
            let city = 'Local Area';
            let country = 'India';

            const isDefaultKochi = Math.abs(latitude - 10.8505) < 0.0001 && Math.abs(longitude - 76.2711) < 0.0001;
            const gpsFetched = !!(route.params?.latitude && route.params?.longitude) && !isDefaultKochi;

            if (!gpsFetched) {
                let resolved = false;
                try {
                    let { status } = await Location.requestForegroundPermissionsAsync();
                    if (status === 'granted') {
                        const location = await Location.getCurrentPositionAsync();
                        latitude = location.coords.latitude;
                        longitude = location.coords.longitude;
                        resolved = true;
                        // Don't set city here — let reverse geocoding resolve the actual name below
                    }
                } catch (locErr) {
                    console.warn('Native GPS retrieval failed:', locErr);
                }

                if (!resolved) {
                    try {
                        const res = await fetch('https://ip-api.com/json/');
                        const data = await res.json();
                        if (data && typeof data.lat === 'number' && typeof data.lon === 'number') {
                            latitude = data.lat;
                            longitude = data.lon;
                            city = data.city || 'Local Area';
                            country = data.country || 'India';
                            resolved = true;
                        }
                    } catch (ipErr1) {
                        console.warn('ip-api.com fallback failed:', ipErr1);
                    }
                }

                if (!resolved) {
                    try {
                        const res = await fetch('https://ipapi.co/json/');
                        const data = await res.json();
                        if (data && typeof data.latitude === 'number' && typeof data.longitude === 'number') {
                            latitude = data.latitude;
                            longitude = data.longitude;
                            city = data.city || 'Local Area';
                            country = data.country_name || 'India';
                            resolved = true;
                        }
                    } catch (ipErr2) {
                        console.warn('ipapi.co fallback failed:', ipErr2);
                    }
                }
            } else if (isDefaultKochi) {
                city = 'Kochi';
                country = 'India';
            }

            const weatherUrl = `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m&hourly=temperature_2m,weather_code,relative_humidity_2m,surface_pressure,precipitation,uv_index,wind_speed_10m&daily=sunrise,sunset,uv_index_max&timezone=auto&forecast_days=7&models=gfs_seamless`;
            const aqiUrl = `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${latitude}&longitude=${longitude}&current=european_aqi,pm2_5&timezone=auto`;

            const [weatherResponse, aqiResponse, geocode] = await Promise.all([
                fetch(weatherUrl),
                fetch(aqiUrl),
                Location.reverseGeocodeAsync({ latitude, longitude }).catch(err => {
                    console.warn('Geocoding failed:', err);
                    return [];
                })
            ]);

            const [wData, aData] = await Promise.all([
                weatherResponse.json(),
                aqiResponse.json()
            ]);

            if (geocode && geocode.length > 0 && geocode[0].city) {
                city = geocode[0].city;
                country = geocode[0].country || country;
            } else {
                let resolvedCity = false;
                try {
                    const res = await fetch('https://ip-api.com/json/');
                    const data = await res.json();
                    if (data && data.city) {
                        city = data.city;
                        country = data.country || country;
                        resolvedCity = true;
                    }
                } catch (e) {
                    console.warn('IP geocode fallback 1 failed:', e);
                }

                if (!resolvedCity) {
                    try {
                        const res = await fetch('https://ipapi.co/json/');
                        const data = await res.json();
                        if (data && data.city) {
                            city = data.city;
                            country = data.country_name || country;
                            resolvedCity = true;
                        }
                    } catch (e) {
                        console.warn('IP geocode fallback 2 failed:', e);
                    }
                }

                if (!resolvedCity && (city === 'Local Area' || city === 'Current Location')) {
                    city = 'Current Location';
                }
            }

            setLocationName({ city, country });
            setWeatherData({ ...wData, aqi: aData });
        } catch (error) {
            console.error('Error fetching weather:', error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => { fetchWeather(); }, []);

    if (loading || !weatherData) {
        return (
            <View style={styles.loadingContainer}>
                <LottieView
                    source={weatherLoaderLottie}
                    autoPlay
                    loop
                    style={styles.loadingLottie}
                />
                <Text style={styles.loadingText}>Fetching Weather...</Text>
            </View>
        );
    }

    const current = weatherData.current;
    // Use the hourly weather_code for the current hour — more accurate than the
    // interpolated "current" field which can report thunderstorm when it's partly cloudy
    const currentHourIndex = weatherData.hourly.time.findIndex((t: string) => {
        const hourTime = new Date(t);
        const now = new Date();
        return hourTime.getHours() === now.getHours() && hourTime.getDate() === now.getDate();
    });
    const currentWeatherCode = currentHourIndex >= 0
        ? weatherData.hourly.weather_code[currentHourIndex]
        : current.weather_code;
    console.log('[Weather Debug] current.weather_code:', current.weather_code, '| hourly weather_code:', currentHourIndex >= 0 ? weatherData.hourly.weather_code[currentHourIndex] : 'N/A', '| using:', currentWeatherCode, '→', getWeatherCondition(currentWeatherCode));
    console.log('[Weather Debug] coordinates used:', weatherData.latitude, weatherData.longitude);
    let nextHourIndex = weatherData.hourly.time.findIndex((t: string) => new Date(t) > new Date());
    if (nextHourIndex === -1) nextHourIndex = 0;
    const nextHours = weatherData.hourly.time.slice(nextHourIndex, nextHourIndex + 12).map((time: string, index: number) => {
        const dataIndex = nextHourIndex + index;
        return {
            time: new Date(time).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit', hour12: true }),
            temp: `${Math.round(weatherData.hourly.temperature_2m[dataIndex])}°`,
            weatherCode: weatherData.hourly.weather_code[dataIndex],
        };
    });

    return (
        <View style={styles.container}>
            <StatusBar barStyle="dark-content" backgroundColor="transparent" translucent={true} />
            <View style={[styles.header, { paddingTop: insets.top + 10 }]}>
                <TouchableOpacity onPress={() => navigation.goBack()} style={styles.headerBtn}><Ionicons name="chevron-back" size={20} color="#0B132B" /></TouchableOpacity>
                <TouchableOpacity onPress={fetchWeather} style={styles.headerBtn}><Ionicons name="reload" size={20} color="#0B132B" /></TouchableOpacity>
            </View>
            <ScrollView style={{ flex: 1 }} showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
                <View style={styles.todayCard}>
                    <View style={styles.cardTopRow}><Text style={styles.cardTodayLabel}>Today</Text><Text style={styles.cardDateLabel}>{new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'short', weekday: 'short' })}</Text></View>
                    <View style={styles.mainWeatherRow}>
                        <View><Text style={styles.itConditionText}>It's {getWeatherCondition(currentWeatherCode)}</Text><View style={styles.tempContainer}><Text style={styles.bigTempText}>{Math.round(current.temperature_2m)}</Text><View style={styles.degWrap}><Text style={styles.degText}>O</Text><Text style={styles.cText}>C</Text></View></View></View>
                        <View style={styles.iconWrap}><LottieView source={getWeatherLottieSource(currentWeatherCode)} autoPlay loop style={{ width: 100, height: 100 }} /></View>
                    </View>
                    <View style={styles.locationContainer}><Ionicons name="location" size={14} color="#FFB800" /><Text style={styles.locationText}>{locationName.city}, {locationName.country}</Text></View>
                </View>
                <View style={styles.miniStatsRow}>
                    <View style={[styles.miniStatItem, { flex: 1.6 }]}>
                        <LottieView source={getWeatherLottieSource(currentWeatherCode)} autoPlay loop style={{ width: 22, height: 22 }} />
                        <Text style={styles.miniStatText} numberOfLines={1}>{getWeatherCondition(currentWeatherCode)}</Text>
                    </View>
                    <View style={styles.miniStatItem}>
                        <LottieView source={windLottieSource} autoPlay loop style={{ width: 22, height: 22 }} />
                        <Text style={styles.miniStatText} numberOfLines={1}>{Math.round(current.wind_speed_10m)}k/h</Text>
                    </View>
                    <View style={styles.miniStatItem}>
                        <Ionicons name="water" size={18} color="#3B82F6" style={{ marginRight: 4 }} />
                        <Text style={styles.miniStatText} numberOfLines={1}>{current.relative_humidity_2m}%</Text>
                    </View>
                </View>
                <View style={styles.hourlyHeader}><Text style={styles.hourlyTitle}>Today</Text><TouchableOpacity style={styles.next15Btn}><Text style={styles.next15Text}>Next 15 days</Text><Ionicons name="chevron-forward" size={12} color="#FFB800" /></TouchableOpacity></View>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.hourlyList}>
                    {nextHours.map((item: any, index: number) => (
                        <View key={index} style={styles.hourCard}><Text style={styles.hourTime}>{item.time}</Text><View style={{ marginVertical: 6 }}><LottieView source={getWeatherLottieSource(item.weatherCode)} autoPlay loop style={{ width: 28, height: 28 }} /></View><Text style={styles.hourTemp}>{item.temp}</Text></View>
                    ))}
                </ScrollView>
                <View style={styles.overviewContainer}>
                    <View style={styles.overviewTopRow}>
                        <View style={styles.tabContainer}>
                            {(['Humidity', 'Rainfall', 'Wind'] as const).map(tab => (
                                <TouchableOpacity
                                    key={tab}
                                    onPress={() => setActiveOverviewTab(tab)}
                                    style={[styles.tabBtn, activeOverviewTab === tab && styles.tabBtnActive]}
                                >
                                    <Ionicons
                                        name={tab === 'Humidity' ? 'water' : tab === 'Rainfall' ? 'umbrella' : 'speedometer'}
                                        size={12}
                                        color={activeOverviewTab === tab ? '#3B82F6' : '#94A3B8'}
                                        style={{ marginRight: 4 }}
                                    />
                                    <Text style={[styles.tabText, activeOverviewTab === tab && styles.tabTextActive]}>
                                        {tab}
                                    </Text>
                                </TouchableOpacity>
                            ))}
                        </View>
                    </View>
                    <OverviewGraph activeTab={activeOverviewTab} data={(() => {
                        const dailyBuckets: number[][] = Array.from({ length: 7 }, () => []);
                        weatherData.hourly.time.forEach((t: any, i: any) => {
                            const dIdx = Math.floor(i / 24);
                            if (dIdx < 7) {
                                dailyBuckets[dIdx].push(
                                    activeOverviewTab === 'Humidity'
                                        ? weatherData.hourly.relative_humidity_2m[i]
                                        : activeOverviewTab === 'Wind'
                                            ? weatherData.hourly.wind_speed_10m[i]
                                            : weatherData.hourly.precipitation[i]
                                );
                            }
                        });
                        return dailyBuckets.map(b => b.length ? b.reduce((a, b) => a + b) / b.length : 0);
                    })()} />
                </View>
                <View style={styles.detailsColumn}>
                    <DetailCard title="UV Index" icon="shield-outline" isFullWidth={true}>
                        <UVIndex value={weatherData.hourly.uv_index[new Date().getHours()]} />
                    </DetailCard>

                    <DetailCard title="Air Quality" icon="leaf-outline" isFullWidth={true}>
                        <AirQuality
                            aqi={weatherData.aqi.current.european_aqi}
                            pm25={weatherData.aqi.current.pm2_5}
                        />
                    </DetailCard>
                </View>
            </ScrollView>
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#FFFFFF' },
    loadingContainer: { flex: 1, backgroundColor: '#FFFFFF', justifyContent: 'center', alignItems: 'center', },
    loadingLottie: { width: 300, height: 300, alignSelf: 'center', transform: [{ translateX: -90 }] },
    loadingText: { marginTop: -20, color: '#64748B', fontSize: 16, fontWeight: '700', letterSpacing: 0.5 },
    header: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 20 },
    headerBtn: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center', backgroundColor: '#F1F5F9', borderRadius: 18 },
    scrollContent: { paddingBottom: 40 },
    todayCard: { margin: 12, backgroundColor: '#F8FAFC', borderRadius: 24, padding: 16, borderWidth: 1, borderColor: '#F1F5F9' },
    cardTopRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
    cardTodayLabel: { fontSize: 16, fontWeight: '700', color: '#0F172A' },
    cardDateLabel: { fontSize: 11, color: '#64748B', fontWeight: '500' },
    mainWeatherRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    itConditionText: { fontSize: 18, fontWeight: '700', color: '#0F172A', marginBottom: 4 },
    tempContainer: { flexDirection: 'row', alignItems: 'flex-start' },
    bigTempText: { fontSize: 48, fontWeight: '900', color: '#0F172A', letterSpacing: -2 },
    degWrap: { flexDirection: 'row', marginTop: 8, marginLeft: 2 },
    degText: { fontSize: 14, fontWeight: 'bold', color: '#FFB800', lineHeight: 14 },
    cText: { fontSize: 18, fontWeight: 'bold', color: '#0F172A', marginLeft: -2 },
    iconWrap: { alignItems: 'center', justifyContent: 'center' },
    locationContainer: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginTop: 12 },
    locationText: { color: '#64748B', marginLeft: 4, fontSize: 11, fontWeight: '600' },
    miniStatsRow: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 16, marginVertical: 10, gap: 8 },
    miniStatItem: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: '#F8FAFC', paddingHorizontal: 6, paddingVertical: 12, borderRadius: 20, borderWidth: 1, borderColor: '#F1F5F9' },
    miniStatText: { color: '#0F172A', marginLeft: 4, fontSize: 12, fontWeight: '800' },
    hourlyHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16, marginTop: 8 },
    hourlyTitle: { fontSize: 15, fontWeight: '700', color: '#0F172A' },
    next15Btn: { flexDirection: 'row', alignItems: 'center' },
    next15Text: { fontSize: 11, color: '#FFB800', fontWeight: '700', marginRight: 3 },
    hourlyList: { paddingHorizontal: 10, marginTop: 12 },
    hourCard: { backgroundColor: '#F8FAFC', width: 60, borderRadius: 30, paddingVertical: 12, alignItems: 'center', marginHorizontal: 4, borderWidth: 1, borderColor: '#F1F5F9' },
    hourTime: { color: '#64748B', fontSize: 9, fontWeight: '700' },
    hourTemp: { color: '#0F172A', fontSize: 13, fontWeight: '800' },
    overviewContainer: { margin: 12, backgroundColor: '#FFFFFF', borderRadius: 24, paddingVertical: 20, paddingHorizontal: 12, borderWidth: 1, borderColor: '#F1F5F9', shadowColor: '#64748B', shadowOffset: { width: 0, height: 10 }, shadowOpacity: 0.05, shadowRadius: 20, elevation: 5 },
    overviewTopRow: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', marginBottom: 15, width: '100%' },
    overviewTitle: { fontSize: 18, fontWeight: '800', color: '#1E293B' },
    tabContainer: { flexDirection: 'row', backgroundColor: '#F1F5F9', borderRadius: 20, padding: 4, width: '100%', justifyContent: 'space-between' },
    tabBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 9, borderRadius: 16, flex: 1 },
    tabBtnActive: { backgroundColor: '#FFFFFF', shadowColor: '#3B82F6', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 4, elevation: 3 },
    tabText: {
        fontSize: 10,
        color: '#94A3B8',
        fontWeight: '600',
    },
    tabTextActive: {
        color: '#3B82F6',
        fontWeight: '800',
    },
    graphTooltip: { position: 'absolute', width: 90, height: 28, backgroundColor: '#FFFFFF', borderRadius: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: '#F1F5F9', shadowColor: '#3B82F6', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.1, shadowRadius: 8, elevation: 4 },
    graphTooltipText: { fontSize: 10, color: '#1E293B', fontWeight: 'bold' },
    tooltipArrow: { position: 'absolute', bottom: -5, left: 40, width: 10, height: 10, backgroundColor: '#FFFFFF', transform: [{ rotate: '45deg' }], borderRightWidth: 1, borderBottomWidth: 1, borderColor: '#F1F5F9' },
    detailsRow: {
        flexDirection: 'row',
        paddingHorizontal: 12,
        justifyContent: 'center',
        gap: 12, // Tighter gap
        marginBottom: 20,
    },
    detailsColumn: {
        flexDirection: 'column',
        paddingHorizontal: 12,
        gap: 15,
        marginBottom: 20,
    },
    detailCardFullWidth: {
        maxWidth: width - 24,
        width: width - 24,
        minHeight: 195,
    },
    aqiContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        width: '100%',
        flex: 1,
    },
    aqiTextSection: {
        flex: 1,
        paddingRight: 10,
    },
    aqiImageSection: {
        flex: 1.3,
        alignItems: 'center',
        justifyContent: 'center',
        alignSelf: 'stretch',
    },
    aqiClipart: {
        width: '100%',
        height: '100%',
        transform: [{ scale: 1.25 }],
    },
    uvContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        width: '100%',
        flex: 1,
    },
    uvLeftSection: {
        flex: 1.2,
        alignItems: 'center',
        justifyContent: 'center',
    },
    uvImageSection: {
        flex: 1.3,
        alignItems: 'center',
        justifyContent: 'center',
        alignSelf: 'stretch',
    },
    uvClipart: {
        width: '100%',
        height: '100%',
        transform: [{ scale: 1.0 }],
    },
    detailCard: {
        flex: 1, // Let them expand naturally with gap
        maxWidth: (width - 36) / 2, // Limit width
        backgroundColor: '#FFFFFF',
        borderRadius: 24,
        padding: 16,
        minHeight: 150,
        borderWidth: 1,
        borderColor: '#F1F5F9',
        shadowColor: '#64748B',
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.05,
        shadowRadius: 15,
        elevation: 3,
    },
    detailCardHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 12,
    },
    detailCardTitle: {
        fontSize: 10,
        fontWeight: '800',
        color: '#64748B',
        textTransform: 'uppercase',
        letterSpacing: 0.5,
    },
    detailCardContent: { alignItems: 'center', justifyContent: 'center' },
    sunRow: { flexDirection: 'row', justifyContent: 'space-between', width: '100%', marginTop: 5 },
    sunLabel: { fontSize: 7, color: '#94A3B8', fontWeight: '700' },
    sunTime: { fontSize: 8, color: '#1E293B', fontWeight: '800' },
    uvStatusRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: 8,
        width: '100%',
        justifyContent: 'center',
    },
    uvStatusText: {
        fontSize: 10,
        fontWeight: '800',
        color: '#3B82F6',
    },
    aqiTopRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        width: '100%',
        marginBottom: 4,
    },
    aqiVal: {
        fontSize: 24,
        fontWeight: '900',
        color: '#1E293B',
    },
    aqiBadge: {
        paddingHorizontal: 6,
        paddingVertical: 2,
        borderRadius: 6,
    },
    aqiBadgeText: {
        fontSize: 8,
        color: '#FFFFFF',
        fontWeight: '900',
    },
    aqiDesc: {
        fontSize: 12,
        fontWeight: '800',
        color: '#1E293B',
        alignSelf: 'flex-start',
        marginVertical: 4,
    },
    aqiBarBg: {
        height: 6,
        width: '100%',
        backgroundColor: '#F1F5F9',
        borderRadius: 3,
        marginVertical: 8,
    },
    aqiBarFill: {
        height: 6,
        borderRadius: 3,
    },
    aqiPM: {
        fontSize: 10,
        color: '#64748B',
        fontWeight: '700',
        alignSelf: 'flex-start',
        marginTop: 4,
    },
});
