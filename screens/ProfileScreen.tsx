import React, { useState, useRef, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert, Easing, Switch, ScrollView, Animated, TouchableWithoutFeedback, Image, Modal, PermissionsAndroid, Platform, Linking, TextInput, Keyboard } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../context/AuthContext';
import { useLanguage, LANGUAGES } from '../context/LanguageContext';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useNavigation } from '@react-navigation/native';
import Svg, { Path } from 'react-native-svg';
import { launchCamera, launchImageLibrary, ImagePickerResponse } from 'react-native-image-picker';

const DEFAULT_ANIMAL_AVATARS = [
    require('../assets/avatars/beaver.png'),
    require('../assets/avatars/cat.png'),
    require('../assets/avatars/chameleon.png'),
    require('../assets/avatars/cheetah.png'),
    require('../assets/avatars/chicken.png'),
    require('../assets/avatars/cow.png'),
    require('../assets/avatars/dog.png'),
    require('../assets/avatars/duck.png'),
    require('../assets/avatars/eagle.png'),
    require('../assets/avatars/elephant.png'),
    require('../assets/avatars/fox.png'),
    require('../assets/avatars/giraffe.png'),
    require('../assets/avatars/goat.png'),
    require('../assets/avatars/gorilla.png'),
    require('../assets/avatars/hen.png'),
    require('../assets/avatars/hippopotamus.png'),
    require('../assets/avatars/horse.png'),
    require('../assets/avatars/kangaroo.png'),
    require('../assets/avatars/koala.png'),
    require('../assets/avatars/lion.png'),
    require('../assets/avatars/llama.png'),
    require('../assets/avatars/monkey.png'),
    require('../assets/avatars/owl.png'),
    require('../assets/avatars/panda.png'),
    require('../assets/avatars/penguin.png'),
    require('../assets/avatars/polar-bear.png'),
    require('../assets/avatars/puffer-fish.png'),
    require('../assets/avatars/rabbit.png'),
    require('../assets/avatars/rhinoceros.png'),
    require('../assets/avatars/sea-lion.png'),
    require('../assets/avatars/shark.png'),
    require('../assets/avatars/sloth.png'),
    require('../assets/avatars/weasel.png'),
    require('../assets/avatars/wild-boar.png'),
    require('../assets/avatars/zebra.png'),
];

const getDefaultAvatar = (userId: string) => {
    let hash = 0;
    if (!userId) return DEFAULT_ANIMAL_AVATARS[0];
    for (let i = 0; i < userId.length; i++) {
        hash = userId.charCodeAt(i) + ((hash << 5) - hash);
    }
    const index = Math.abs(hash) % DEFAULT_ANIMAL_AVATARS.length;
    return DEFAULT_ANIMAL_AVATARS[index];
};

const CustomSwitch = ({ value, onValueChange }: { value: boolean, onValueChange: (val: boolean) => void }) => {
    const anim = useRef(new Animated.Value(value ? 1 : 0)).current;

    useEffect(() => {
        Animated.spring(anim, {
            toValue: value ? 1 : 0,
            friction: 6,
            tension: 50,
            useNativeDriver: false,
        }).start();
    }, [value]);

    const translateX = anim.interpolate({
        inputRange: [0, 1],
        outputRange: [0, 22]
    });

    const backgroundColor = anim.interpolate({
        inputRange: [0, 1],
        outputRange: ['rgb(131, 131, 131)', 'rgb(0, 218, 80)']
    });

    const crossScale = anim.interpolate({
        inputRange: [0, 1],
        outputRange: [1, 0]
    });

    const checkScale = anim.interpolate({
        inputRange: [0, 1],
        outputRange: [0, 1]
    });

    return (
        <TouchableWithoutFeedback onPress={() => onValueChange(!value)}>
            <Animated.View style={[styles.switchContainer, { backgroundColor }]}>
                <Animated.View style={[styles.effectLine, { transform: [{ translateX }] }]} />
                <Animated.View style={[styles.switchThumb, { transform: [{ translateX }] }]}>
                    <Animated.View style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center', transform: [{ scale: crossScale }] }]}>
                        <Svg width={6} height={6} viewBox="0 0 365.696 365.696">
                            <Path fill="#838383" d="M243.188 182.86 356.32 69.726c12.5-12.5 12.5-32.766 0-45.247L341.238 9.398c-12.504-12.503-32.77-12.503-45.25 0L182.86 122.528 69.727 9.374c-12.5-12.5-32.766-12.5-45.247 0L9.375 24.457c-12.5 12.504-12.5 32.77 0 45.25l113.152 113.152L9.398 295.99c-12.503 12.503-12.503 32.769 0 45.25L24.48 356.32c12.5 12.5 32.766 12.5 45.247 0l113.132-113.132L295.99 356.32c12.503 12.5 32.769 12.5 45.25 0l15.081-15.082c12.5-12.504 12.5-32.77 0-45.25zm0 0" />
                        </Svg>
                    </Animated.View>
                    <Animated.View style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center', transform: [{ scale: checkScale }] }]}>
                        <Svg width={10} height={10} viewBox="0 0 24 24">
                            <Path fill="#00DA50" d="M9.707 19.121a.997.997 0 0 1-1.414 0l-5.646-5.647a1.5 1.5 0 0 1 0-2.121l.707-.707a1.5 1.5 0 0 1 2.121 0L9 14.171l9.525-9.525a1.5 1.5 0 0 1 2.121 0l.707.707a1.5 1.5 0 0 1 0 2.121z" />
                        </Svg>
                    </Animated.View>
                </Animated.View>
            </Animated.View>
        </TouchableWithoutFeedback>
    );
};

export default function ProfileScreen() {
    const { user, signOut, updateUserName } = useAuth();
    const { language, changeLanguage, t } = useLanguage();
    const navigation = useNavigation();
    const [isDarkMode, setIsDarkMode] = useState(false);
    const [isNotificationsEnabled, setIsNotificationsEnabled] = useState(true);
    const [profileImage, setProfileImage] = useState<string | null>(null);
    const [selectedAnimalAvatar, setSelectedAnimalAvatar] = useState<number | null>(null);
    const [isAnimalModalVisible, setAnimalModalVisible] = useState(false);
    const [isImagePickerModalVisible, setImagePickerModalVisible] = useState(false);

    const getAvatarSource = () => {
        if (profileImage) return { uri: profileImage };
        if (selectedAnimalAvatar !== null) return selectedAnimalAvatar;
        return getDefaultAvatar(user?.id || 'defaultUser');
    };
    const [isNameModalVisible, setNameModalVisible] = useState(false);
    const [newName, setNewName] = useState('');
    const [isUpdatingName, setIsUpdatingName] = useState(false);
    const [isLanguageModalVisible, setLanguageModalVisible] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const [tempLanguage, setTempLanguage] = useState(language);
    const [isKeyboardVisible, setKeyboardVisible] = useState(false);

    useEffect(() => {
        const keyboardDidShowListener = Keyboard.addListener(
            'keyboardDidShow',
            () => setKeyboardVisible(true)
        );
        const keyboardDidHideListener = Keyboard.addListener(
            'keyboardDidHide',
            () => setKeyboardVisible(false)
        );

        return () => {
            keyboardDidHideListener.remove();
            keyboardDidShowListener.remove();
        };
    }, []);

    useEffect(() => {
        if (isLanguageModalVisible) {
            setTempLanguage(language);
            setSearchQuery('');
        }
    }, [isLanguageModalVisible, language]);

    const handleContinueLanguage = async () => {
        await changeLanguage(tempLanguage);
        setLanguageModalVisible(false);
    };

    const translate = (key: string, fallback: string) => {
        const val = t(key);
        return val === key ? fallback : val;
    };

    const filteredLanguages = LANGUAGES.filter(l => 
        l.name.toLowerCase().includes((searchQuery || '').toLowerCase()) || 
        (t(`lang.${l.code}`) !== `lang.${l.code}` && t(`lang.${l.code}`).toLowerCase().includes((searchQuery || '').toLowerCase()))
    );

    const selectedLanguageObj = LANGUAGES.find(l => l.code === tempLanguage) || LANGUAGES[0];

    const checkPermissions = async (type: 'camera' | 'gallery') => {
        if (Platform.OS === 'android') {
            try {
                if (type === 'camera') {
                    const granted = await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.CAMERA);
                    return granted === PermissionsAndroid.RESULTS.GRANTED;
                } else {
                    if (Number(Platform.Version) >= 33) {
                        const granted = await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.READ_MEDIA_IMAGES);
                        return granted === PermissionsAndroid.RESULTS.GRANTED;
                    } else {
                        const granted = await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.READ_EXTERNAL_STORAGE);
                        return granted === PermissionsAndroid.RESULTS.GRANTED;
                    }
                }
            } catch (err) {
                console.warn(err);
                return false;
            }
        }
        return true;
    };

    const handleProfileImageChange = () => {
        setImagePickerModalVisible(true);
    };

    const onTakePhoto = async () => {
        const hasPermission = await checkPermissions('camera');
        if (!hasPermission) {
            Alert.alert(
                'Permission Denied', 
                'Camera permission is required to take a photo. Would you like to enable it in Settings?',
                [
                    { text: 'Cancel', style: 'cancel' },
                    { text: 'Open Settings', onPress: () => Linking.openSettings() }
                ]
            );
            return;
        }
        launchCamera({ mediaType: 'photo', quality: 0.8 }, (response: ImagePickerResponse) => {
            setImagePickerModalVisible(false);
            if (response.didCancel) return;
            if (response.errorCode) {
                console.log('Camera error: ', response.errorMessage);
                return;
            }
            if (response.assets && response.assets.length > 0) {
                setProfileImage(response.assets[0].uri || null);
            }
        });
    };

    const onChooseGallery = async () => {
        const hasPermission = await checkPermissions('gallery');
        if (!hasPermission) {
            Alert.alert(
                'Permission Denied', 
                'Storage permission is required to select a photo. Would you like to enable it in Settings?',
                [
                    { text: 'Cancel', style: 'cancel' },
                    { text: 'Open Settings', onPress: () => Linking.openSettings() }
                ]
            );
            return;
        }
        launchImageLibrary({ mediaType: 'photo', quality: 0.8 }, (response: ImagePickerResponse) => {
            setImagePickerModalVisible(false);
            if (response.didCancel) return;
            if (response.errorCode) {
                console.log('Gallery error: ', response.errorMessage);
                return;
            }
            if (response.assets && response.assets.length > 0) {
                setProfileImage(response.assets[0].uri || null);
            }
        });
    };

    const handleEditNameClick = () => {
        setNewName(user?.name || '');
        setNameModalVisible(true);
    };

    const handleSaveName = async () => {
        if (!newName.trim()) {
            Alert.alert("Error", "Name cannot be empty");
            return;
        }
        setIsUpdatingName(true);
        try {
            await updateUserName(newName.trim());
            setNameModalVisible(false);
        } catch (error) {
            Alert.alert("Error", "Failed to update name");
        } finally {
            setIsUpdatingName(false);
        }
    };

    const handleLogout = () => {
        Alert.alert(
            'Log out',
            'Are you sure you want to log out?',
            [
                { text: 'Cancel', style: 'cancel' },
                { 
                    text: 'Log out', 
                    style: 'destructive',
                    onPress: async () => {
                        await signOut();
                    }
                }
            ]
        );
    };

    return (
        <SafeAreaView style={styles.safeArea} edges={['top']}>
            <ScrollView style={styles.container} contentContainerStyle={styles.contentContainer} showsVerticalScrollIndicator={false}>
                <View style={styles.header}>
                    <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
                        <Ionicons name="arrow-back" size={24} color="#000" />
                    </TouchableOpacity>
                    <Text style={styles.headerTitle}>{t('profile.title')}</Text>
                    <TouchableOpacity onPress={handleLogout}>
                        <Text style={styles.headerLogoutText}>{t('profile.logout')}</Text>
                    </TouchableOpacity>
                </View>

                <TouchableOpacity style={styles.profileCard} onPress={handleEditNameClick}>
                    <Image 
                        source={getAvatarSource()} 
                        style={styles.profileCardAvatar} 
                    />
                    <View style={styles.profileCardTextContainer}>
                        <Text style={styles.profileCardName}>{user?.name || 'Adrien M.'}</Text>
                        <Text style={styles.profileCardEmail}>{user?.email || '@username'}</Text>
                    </View>
                    <Ionicons name="chevron-forward" size={20} color="#CCC" />
                </TouchableOpacity>

                <View style={[styles.section, { marginTop: 10 }]}>
                    <View style={styles.card}>
                        <TouchableOpacity style={styles.row}>
                            <View style={styles.rowLeft}>
                                <Ionicons name="time-outline" size={22} color="#000" />
                                <Text style={styles.rowText}>My Activity</Text>
                            </View>
                            <View style={styles.rowRight}>
                                <Ionicons name="chevron-forward" size={20} color="#CCC" />
                            </View>
                        </TouchableOpacity>

                        <View style={styles.divider} />

                        <TouchableOpacity style={styles.row}>
                            <View style={styles.rowLeft}>
                                <Ionicons name="bookmark-outline" size={22} color="#000" />
                                <Text style={styles.rowText}>Saved Locations</Text>
                            </View>
                            <View style={styles.rowRight}>
                                <Ionicons name="chevron-forward" size={20} color="#CCC" />
                            </View>
                        </TouchableOpacity>
                    </View>
                </View>

                <View style={styles.section}>
                    <View style={styles.card}>
                        <TouchableOpacity style={styles.row} onPress={() => setLanguageModalVisible(true)}>
                            <View style={styles.rowLeft}>
                                <Ionicons name="language-outline" size={22} color="#000" />
                                <Text style={styles.rowText}>{t('profile.language')}</Text>
                            </View>
                            <View style={styles.rowRight}>
                                <Text style={styles.rowValue}>{t(`lang.${language}`)}</Text>
                                <Ionicons name="chevron-forward" size={20} color="#CCC" />
                            </View>
                        </TouchableOpacity>

                        <View style={styles.divider} />

                        <View style={styles.row}>
                            <View style={styles.rowLeft}>
                                <Ionicons name="moon-outline" size={22} color="#000" />
                                <Text style={styles.rowText}>{t('profile.darkMode')}</Text>
                            </View>
                            <CustomSwitch
                                value={isDarkMode}
                                onValueChange={setIsDarkMode}
                            />
                        </View>

                        <View style={styles.divider} />

                        <View style={styles.row}>
                            <View style={styles.rowLeft}>
                                <Ionicons name="notifications-outline" size={22} color="#000" />
                                <Text style={styles.rowText}>{t('profile.notifications')}</Text>
                            </View>
                            <CustomSwitch
                                value={isNotificationsEnabled}
                                onValueChange={setIsNotificationsEnabled}
                            />
                        </View>
                    </View>
                </View>

                <View style={styles.section}>
                    <View style={styles.card}>
                        <TouchableOpacity style={styles.row}>
                            <View style={styles.rowLeft}>
                                <Ionicons name="help-circle-outline" size={22} color="#000" />
                                <Text style={styles.rowText}>FAQ</Text>
                            </View>
                            <View style={styles.rowRight}>
                                <Ionicons name="chevron-forward" size={20} color="#CCC" />
                            </View>
                        </TouchableOpacity>

                        <View style={styles.divider} />

                        <TouchableOpacity style={styles.row}>
                            <View style={styles.rowLeft}>
                                <Ionicons name="document-text-outline" size={22} color="#000" />
                                <Text style={styles.rowText}>Terms of Service</Text>
                            </View>
                            <View style={styles.rowRight}>
                                <Ionicons name="chevron-forward" size={20} color="#CCC" />
                            </View>
                        </TouchableOpacity>

                        <View style={styles.divider} />

                        <TouchableOpacity style={styles.row}>
                            <View style={styles.rowLeft}>
                                <Ionicons name="shield-checkmark-outline" size={22} color="#000" />
                                <Text style={styles.rowText}>{t('profile.privacyPolicy')}</Text>
                            </View>
                            <View style={styles.rowRight}>
                                <Ionicons name="chevron-forward" size={20} color="#CCC" />
                            </View>
                        </TouchableOpacity>
                    </View>
                </View>
            </ScrollView>

            <Modal visible={isImagePickerModalVisible} transparent animationType="fade">
                <TouchableOpacity style={styles.modalOverlay} activeOpacity={1} onPress={() => setImagePickerModalVisible(false)}>
                    <TouchableWithoutFeedback>
                        <View style={styles.modalContent}>
                            <Text style={styles.modalTitle}>{t('profile.photoTitle')}</Text>
                            <Text style={styles.modalSubtitle}>{t('profile.photoSub')}</Text>
                            
                            <TouchableOpacity style={styles.modalBtn} onPress={onChooseGallery}>
                                <Ionicons name="image-outline" size={20} color="#000" />
                                <Text style={styles.modalBtnText}>{t('profile.photoGallery')}</Text>
                            </TouchableOpacity>

                            <TouchableOpacity style={styles.modalBtn} onPress={onTakePhoto}>
                                <Ionicons name="camera-outline" size={20} color="#000" />
                                <Text style={styles.modalBtnText}>{t('profile.photoCamera')}</Text>
                            </TouchableOpacity>

                            <TouchableOpacity style={styles.modalCancelBtn} onPress={() => setImagePickerModalVisible(false)}>
                                <Ionicons name="close-outline" size={20} color="#FF3B30" />
                                <Text style={styles.modalCancelText}>{t('profile.cancel')}</Text>
                            </TouchableOpacity>
                        </View>
                    </TouchableWithoutFeedback>
                </TouchableOpacity>
            </Modal>

            <Modal visible={isNameModalVisible} transparent={false} animationType="slide">
                <SafeAreaView style={{ flex: 1, backgroundColor: '#FFF' }}>
                    <View style={styles.newTopBar}>
                        <TouchableOpacity style={styles.newBackButton} onPress={() => !isUpdatingName && setNameModalVisible(false)}>
                            <Ionicons name="chevron-back" size={20} color="#000" />
                        </TouchableOpacity>
                        <Text style={styles.newTitle}>Edit Profile</Text>
                        <View style={{ width: 40 }} />
                    </View>

                    <ScrollView style={{ flex: 1 }} showsVerticalScrollIndicator={false}>
                        <View style={styles.editProfileAvatarSection}>
                            <View style={styles.editProfileAvatarContainer}>
                                <TouchableOpacity onPress={() => setAnimalModalVisible(true)}>
                                    <Image 
                                        source={getAvatarSource()} 
                                        style={styles.editProfileAvatar} 
                                    />
                                </TouchableOpacity>
                                <TouchableOpacity style={styles.editProfileCameraIcon} onPress={handleProfileImageChange}>
                                    <Ionicons name="camera" size={16} color="#FFF" />
                                </TouchableOpacity>
                            </View>
                        </View>

                        <View style={styles.editProfileForm}>
                            <View style={styles.editProfileInputGroup}>
                                <Text style={styles.editProfileInputLabel}>Full name</Text>
                                <TextInput 
                                    style={styles.editProfileInput}
                                    value={newName}
                                    onChangeText={setNewName}
                                    placeholder="Your Name"
                                    placeholderTextColor="#999"
                                />
                            </View>

                            <View style={styles.editProfileInputGroup}>
                                <Text style={styles.editProfileInputLabel}>Phone number</Text>
                                <TextInput 
                                    style={styles.editProfileInput}
                                    placeholder="0000-0000-0000"
                                    placeholderTextColor="#999"
                                    keyboardType="phone-pad"
                                />
                            </View>

                            <View style={styles.editProfileInputGroup}>
                                <Text style={styles.editProfileInputLabel}>Email</Text>
                                <TextInput 
                                    style={styles.editProfileInput}
                                    value={user?.email || ''}
                                    placeholder="youremail@email.com"
                                    placeholderTextColor="#999"
                                    editable={false}
                                />
                            </View>

                            <View style={styles.editProfileInputGroup}>
                                <Text style={styles.editProfileInputLabel}>Username</Text>
                                <TextInput 
                                    style={styles.editProfileInput}
                                    placeholder="@yourname"
                                    placeholderTextColor="#999"
                                />
                            </View>
                        </View>

                        <View style={{ paddingHorizontal: 20, paddingBottom: 40, marginTop: 30 }}>
                            <TouchableOpacity 
                                style={styles.editProfileSaveBtn} 
                                onPress={handleSaveName}
                                disabled={isUpdatingName}
                            >
                                <Text style={styles.editProfileSaveBtnText}>
                                    {isUpdatingName ? 'Saving...' : 'Save Changes'}
                                </Text>
                            </TouchableOpacity>

                            <TouchableOpacity style={styles.editProfileDeleteBtn}>
                                <Text style={styles.editProfileDeleteBtnText}>Delete Account</Text>
                            </TouchableOpacity>
                        </View>
                    </ScrollView>
                </SafeAreaView>
            </Modal>

            <Modal visible={isAnimalModalVisible} transparent={true} animationType="fade">
                <TouchableOpacity style={styles.modalOverlay} activeOpacity={1} onPress={() => setAnimalModalVisible(false)}>
                    <TouchableWithoutFeedback>
                        <View style={styles.animalModalContent}>
                            <Text style={styles.modalTitle}>Choose Avatar</Text>
                            <ScrollView style={{ width: '100%', marginTop: 10 }} showsVerticalScrollIndicator={false}>
                                <View style={styles.animalGrid}>
                                    {DEFAULT_ANIMAL_AVATARS.slice().sort((a, b) => {
                                        const aSelected = selectedAnimalAvatar === a || (!selectedAnimalAvatar && !profileImage && getDefaultAvatar(user?.id || 'defaultUser') === a);
                                        const bSelected = selectedAnimalAvatar === b || (!selectedAnimalAvatar && !profileImage && getDefaultAvatar(user?.id || 'defaultUser') === b);
                                        return (aSelected === bSelected) ? 0 : aSelected ? -1 : 1;
                                    }).map((animal, idx) => {
                                        const isSelected = selectedAnimalAvatar === animal || (!selectedAnimalAvatar && !profileImage && getDefaultAvatar(user?.id || 'defaultUser') === animal);
                                        return (
                                            <TouchableOpacity 
                                                key={idx} 
                                                style={styles.animalGridItem}
                                                onPress={() => {
                                                    setSelectedAnimalAvatar(animal);
                                                    setProfileImage(null);
                                                    setAnimalModalVisible(false);
                                                }}
                                            >
                                                <View style={{ position: 'relative' }}>
                                                    <Image source={animal} style={styles.animalGridImage} />
                                                    {isSelected && (
                                                        <View style={styles.animalSelectedTick}>
                                                            <Ionicons name="checkmark" size={12} color="#FFF" />
                                                        </View>
                                                    )}
                                                </View>
                                            </TouchableOpacity>
                                        );
                                    })}
                                </View>
                            </ScrollView>
                        </View>
                    </TouchableWithoutFeedback>
                </TouchableOpacity>
            </Modal>

            <Modal visible={isLanguageModalVisible} transparent={false} animationType="slide">
                <SafeAreaView style={{ flex: 1, backgroundColor: '#FFF' }}>
                    <View style={styles.newTopBar}>
                        <TouchableOpacity style={styles.newBackButton} onPress={() => setLanguageModalVisible(false)}>
                            <Ionicons name="chevron-back" size={20} color="#000" />
                        </TouchableOpacity>
                        <Text style={styles.newTitle}>{translate('profile.chooseLangTitle', 'Language')}</Text>
                        <TouchableOpacity onPress={handleContinueLanguage} style={styles.newSaveButton}>
                            <Text style={styles.newSaveButtonText}>{translate('profile.save', 'Save')}</Text>
                        </TouchableOpacity>
                    </View>

                    <ScrollView style={styles.newContent} showsVerticalScrollIndicator={false}>
                        <Text style={styles.newSectionHeading}>Recent Language</Text>
                        <View style={styles.newListContainer}>
                            {LANGUAGES.filter(l => l.code === language).map((langItem) => {
                                const isSelected = tempLanguage === langItem.code;
                                return (
                                    <TouchableOpacity 
                                        key={langItem.code}
                                        style={styles.newLangItem}
                                        onPress={() => setTempLanguage(langItem.code)}
                                    >
                                        <View style={styles.langItemLeft}>
                                            <Image 
                                                source={{ uri: `https://flagcdn.com/w80/${langItem.countryCode}.png` }} 
                                                style={styles.circleFlagImage} 
                                            />
                                            <Text style={styles.langName}>{t(`lang.${langItem.code}`) !== `lang.${langItem.code}` ? t(`lang.${langItem.code}`) : langItem.name}</Text>
                                        </View>
                                        {isSelected ? (
                                            <View style={styles.newCheckCircleFilled}>
                                                <Ionicons name="checkmark" size={14} color="#FFF" />
                                            </View>
                                        ) : (
                                            <View style={styles.newCheckCircleEmpty} />
                                        )}
                                    </TouchableOpacity>
                                );
                            })}
                        </View>

                        <Text style={[styles.newSectionHeading, { marginTop: 10 }]}>All Language</Text>
                        <View style={styles.newListContainer}>
                            {LANGUAGES.filter(l => l.code !== language).map((langItem) => {
                                const isSelected = tempLanguage === langItem.code;
                                return (
                                    <TouchableOpacity 
                                        key={langItem.code}
                                        style={styles.newLangItem}
                                        onPress={() => setTempLanguage(langItem.code)}
                                    >
                                        <View style={styles.langItemLeft}>
                                            <Image 
                                                source={{ uri: `https://flagcdn.com/w80/${langItem.countryCode}.png` }} 
                                                style={styles.circleFlagImage} 
                                            />
                                            <Text style={styles.langName}>{t(`lang.${langItem.code}`) !== `lang.${langItem.code}` ? t(`lang.${langItem.code}`) : langItem.name}</Text>
                                        </View>
                                        {isSelected ? (
                                            <View style={styles.newCheckCircleFilled}>
                                                <Ionicons name="checkmark" size={14} color="#FFF" />
                                            </View>
                                        ) : (
                                            <View style={styles.newCheckCircleEmpty} />
                                        )}
                                    </TouchableOpacity>
                                );
                            })}
                        </View>
                    </ScrollView>
                </SafeAreaView>
            </Modal>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    safeArea: {
        flex: 1,
        backgroundColor: '#F5F5F7',
    },
    container: {
        flex: 1,
    },
    contentContainer: {
        paddingBottom: 40,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 15,
        paddingVertical: 15,
    },
    backButton: {
        padding: 5,
    },
    headerTitle: {
        fontSize: 18,
        fontWeight: '600',
        color: '#000',
    },
    headerLogoutText: {
        fontSize: 14,
        fontWeight: '600',
        color: '#FF3B30',
    },
    profileInfo: {
        alignItems: 'center',
        marginTop: 10,
        marginBottom: 35,
    },
    avatarContainer: {
        position: 'relative',
    },
    avatarCircle: {
        width: 100,
        height: 100,
        borderRadius: 50,
        backgroundColor: '#E5E5EA',
        justifyContent: 'center',
        alignItems: 'center',
    },
    cameraIconContainer: {
        position: 'absolute',
        bottom: 0,
        right: 0,
        backgroundColor: '#333',
        width: 32,
        height: 32,
        borderRadius: 16,
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 3,
        borderColor: '#F5F5F7',
    },
    profileNameText: {
        marginTop: 12,
        fontSize: 20,
        fontWeight: 'bold',
        color: '#000',
    },
    section: {
        paddingHorizontal: 16,
        marginBottom: 25,
    },
    sectionTitle: {
        fontSize: 12,
        fontWeight: '600',
        color: '#8E8E93',
        marginBottom: 8,
        marginLeft: 10,
        letterSpacing: 0.5,
    },
    card: {
        backgroundColor: '#FFF',
        borderRadius: 16,
        borderWidth: 1,
        borderColor: '#EAEAEA',
        overflow: 'hidden',
    },
    row: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingVertical: 14,
        paddingHorizontal: 16,
    },
    rowLeft: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    rowText: {
        fontSize: 16,
        color: '#000',
        marginLeft: 12,
        fontWeight: '400',
    },
    rowRight: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    rowValue: {
        fontSize: 15,
        color: '#8E8E93',
        marginRight: 8,
    },
    divider: {
        height: 1,
        backgroundColor: '#EAEAEA',
        marginLeft: 50,
    },
    switchContainer: {
        width: 46,
        height: 24,
        borderRadius: 12,
        justifyContent: 'center',
        position: 'relative',
    },
    switchThumb: {
        width: 18,
        height: 18,
        borderRadius: 9,
        backgroundColor: '#FFF',
        position: 'absolute',
        left: 3,
        shadowColor: '#929292',
        shadowOffset: { width: 1, height: 1 },
        shadowOpacity: 0.45,
        shadowRadius: 2,
        elevation: 2,
        zIndex: 1,
    },
    effectLine: {
        position: 'absolute',
        width: 9,
        height: 3.5,
        left: 7.5,
        backgroundColor: '#FFF',
        borderRadius: 1,
    },
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0, 0, 0, 0.4)',
        justifyContent: 'center',
        alignItems: 'center',
        padding: 20,
    },
    modalContent: {
        backgroundColor: '#F5F5F7',
        borderRadius: 20,
        padding: 24,
        width: '100%',
        maxWidth: 340,
        alignItems: 'center',
    },
    nameInput: {
        width: '100%',
        backgroundColor: '#FFF',
        borderWidth: 1,
        borderColor: '#EAEAEA',
        borderRadius: 12,
        paddingHorizontal: 16,
        paddingVertical: 14,
        fontSize: 16,
        color: '#000',
        marginBottom: 20,
    },
    modalTitle: {
        fontSize: 18,
        fontWeight: '700',
        color: '#000',
        marginBottom: 8,
    },
    modalSubtitle: {
        fontSize: 14,
        color: '#666',
        textAlign: 'center',
        marginBottom: 20,
        paddingHorizontal: 10,
    },
    modalBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#FFF',
        paddingVertical: 14,
        borderRadius: 12,
        width: '100%',
        marginBottom: 10,
        borderWidth: 1,
        borderColor: '#EAEAEA',
    },
    modalBtnText: {
        fontSize: 15,
        fontWeight: '600',
        color: '#000',
        marginLeft: 10,
    },
    modalCancelBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 14,
        width: '100%',
        marginTop: 5,
    },
    modalCancelText: {
        fontSize: 15,
        fontWeight: '600',
        color: '#FF3B30',
        marginLeft: 6,
    },
    newTopBar: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 20,
        paddingVertical: 16,
    },
    newBackButton: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: '#F5F5F5',
        alignItems: 'center',
        justifyContent: 'center',
    },
    newTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        color: '#000',
    },
    newSaveButton: {
        paddingHorizontal: 10,
        paddingVertical: 5,
    },
    newSaveButtonText: {
        fontSize: 16,
        fontWeight: 'bold',
        color: '#00c534ff',
    },
    newContent: {
        flex: 1,
        paddingHorizontal: 20,
    },
    newSectionHeading: {
        fontSize: 14,
        fontWeight: 'bold',
        color: '#333',
        marginTop: 20,
        marginBottom: 10,
    },
    newListContainer: {
        backgroundColor: '#FFF',
    },
    newLangItem: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingVertical: 16,
        borderBottomWidth: 1,
        borderBottomColor: '#F0F0F0',
    },
    circleFlagImage: {
        width: 32,
        height: 32,
        borderRadius: 16,
        marginRight: 16,
        borderWidth: 1,
        borderColor: '#F0F0F0',
        backgroundColor: '#F5F5F5',
    },
    langItemLeft: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    langName: {
        fontSize: 16,
        color: '#333',
        fontWeight: '500',
    },
    newCheckCircleFilled: {
        width: 24,
        height: 24,
        borderRadius: 12,
        backgroundColor: '#00DA50',
        alignItems: 'center',
        justifyContent: 'center',
    },
    newCheckCircleEmpty: {
        width: 24,
        height: 24,
        borderRadius: 12,
        backgroundColor: '#E0E0E0',
    },
    profileCard: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#FFF',
        borderRadius: 16,
        padding: 16,
        marginHorizontal: 16,
        marginBottom: 10,
        borderWidth: 1,
        borderColor: '#EAEAEA',
    },
    profileCardAvatar: {
        width: 50,
        height: 50,
        borderRadius: 25,
        backgroundColor: '#E5E5EA',
    },
    profileCardTextContainer: {
        flex: 1,
        marginLeft: 16,
    },
    profileCardName: {
        fontSize: 18,
        fontWeight: 'bold',
        color: '#000',
    },
    profileCardEmail: {
        fontSize: 14,
        color: '#666',
        marginTop: 2,
    },
    editProfileAvatarSection: {
        alignItems: 'center',
        marginTop: 20,
        marginBottom: 30,
    },
    editProfileAvatarContainer: {
        position: 'relative',
    },
    editProfileAvatar: {
        width: 100,
        height: 100,
        borderRadius: 50,
        backgroundColor: '#E5E5EA',
    },
    editProfileCameraIcon: {
        position: 'absolute',
        bottom: 0,
        right: 0,
        backgroundColor: '#000000ff',
        width: 32,
        height: 32,
        borderRadius: 16,
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 3,
        borderColor: '#FFF',
    },
    editProfileForm: {
        paddingHorizontal: 20,
        backgroundColor: '#FFF',
        borderRadius: 16,
        marginHorizontal: 16,
        borderWidth: 1,
        borderColor: '#EAEAEA',
    },
    editProfileInputGroup: {
        borderBottomWidth: 1,
        borderBottomColor: '#F0F0F0',
        paddingVertical: 12,
    },
    editProfileInputLabel: {
        fontSize: 12,
        color: '#666',
        marginBottom: 4,
    },
    editProfileInput: {
        fontSize: 16,
        color: '#000',
        paddingVertical: 4,
    },
    editProfileSaveBtn: {
        backgroundColor: '#000000ff',
        borderRadius: 24,
        paddingVertical: 16,
        alignItems: 'center',
        marginBottom: 16,
    },
    editProfileSaveBtnText: {
        color: '#FFF',
        fontSize: 16,
        fontWeight: 'bold',
    },
    editProfileDeleteBtn: {
        backgroundColor: '#F5F5F5',
        borderRadius: 24,
        paddingVertical: 16,
        alignItems: 'center',
    },
    editProfileDeleteBtnText: {
        color: '#FF3B30',
        fontSize: 16,
        fontWeight: 'bold',
    },
    animalModalContent: {
        width: '85%',
        maxHeight: '60%',
        backgroundColor: '#FFF',
        borderRadius: 20,
        padding: 24,
        alignItems: 'center',
    },
    animalGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        justifyContent: 'center',
        marginTop: 10,
    },
    animalGridItem: {
        padding: 10,
        position: 'relative',
        width: '33.33%',
        alignItems: 'center',
    },
    animalGridImage: {
        width: 60,
        height: 60,
        borderRadius: 30,
        backgroundColor: '#F5F5F5',
    },
    animalSelectedTick: {
        position: 'absolute',
        bottom: 0,
        right: 0,
        backgroundColor: '#00c534ff',
        width: 20,
        height: 20,
        borderRadius: 10,
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 2,
        borderColor: '#FFF',
    },
});
