import React, { useEffect, useState } from 'react';
import { View, StyleSheet, Text } from 'react-native';
import NetInfo from '@react-native-community/netinfo';
import LottieView from 'lottie-react-native';

export const NetworkOverlay = () => {
    const [isConnected, setIsConnected] = useState<boolean | null>(true);

    useEffect(() => {
        const unsubscribe = NetInfo.addEventListener(state => {
            setIsConnected(state.isConnected);
        });
        return () => unsubscribe();
    }, []);

    if (isConnected || isConnected === null) return null;

    return (
        <View style={styles.overlay}>
            <LottieView
                source={require('../assets/lottie/No Connection.json')}
                autoPlay
                loop
                style={styles.lottie}
            />
            <Text style={styles.text}>No Internet Connection</Text>
            <Text style={styles.subtext}>Waiting for network...</Text>
        </View>
    );
};

const styles = StyleSheet.create({
    overlay: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: '#FAFAF8',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 99999,
        elevation: 99999,
    },
    lottie: {
        width: 300,
        height: 300,
    },
    text: {
        fontSize: 22,
        fontWeight: '700',
        color: '#333',
        marginTop: 20,
    },
    subtext: {
        fontSize: 15,
        color: '#666',
        marginTop: 10,
    },
});
