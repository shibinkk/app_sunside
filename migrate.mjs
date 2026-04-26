import fs from 'fs';
import path from 'path';

const APP_DIR = './app';
const SCREENS_DIR = './screens';

const mapping = {
  'weather.tsx': 'WeatherScreen.tsx',
  'index.tsx': 'SplashScreen.tsx',
  '(tabs)/search.tsx': 'SearchScreen.tsx',
  '(tabs)/center.tsx': 'ProfileScreen.tsx',
  '(tabs)/history.tsx': 'HistoryScreen.tsx',
  '(auth)/login.tsx': 'auth/LoginScreen.tsx',
  '(auth)/register.tsx': 'auth/RegisterScreen.tsx',
  '(auth)/forgot-password.tsx': 'auth/ForgotPasswordScreen.tsx',
  '(auth)/forgot-verification.tsx': 'auth/ForgotVerificationScreen.tsx',
  '(auth)/reset-password.tsx': 'auth/ResetPasswordScreen.tsx',
  '(auth)/verify.tsx': 'auth/VerifyScreen.tsx',
};

const HAPTICS_MOCK = "const Haptics = { selectionAsync: () => {}, impactAsync: () => {} };";
const BLUR_MOCK = "const BlurView = ({children, style}: any) => <View style={[{backgroundColor: 'rgba(255,255,255,0.8)'}, style]}>{children}</View>;";

function migrateFile(sourceRel, destRel) {
  const sourcePath = path.join(APP_DIR, sourceRel);
  const destPath = path.join(SCREENS_DIR, destRel);
  
  if (!fs.existsSync(sourcePath)) {
    console.log(`Skipping: ${sourcePath} (Not Found)`);
    return;
  }

  let code = fs.readFileSync(sourcePath, 'utf8');

  // Replace Expo Router imports
  code = code.replace(/import\s+{\s*useRouter\s*}\s+from\s+['"]expo-router['"];?/g, "import { useNavigation } from '@react-navigation/native';");
  code = code.replace(/const router = useRouter\(\);/g, "const navigation = useNavigation<any>();");
  
  // Navigation calls replacement
  code = code.replace(/router\.push\(\s*\{[^}]*pathname:\s*['"]\/['"][^}]*params:\s*(\{.*?\})\s*\}\s*\)/gs, "navigation.navigate('Home', $1)");
  code = code.replace(/router\.push\(\s*\{[^}]*pathname:\s*['"]\/\(tabs\)['"][^}]*params:\s*(\{.*?\})\s*\}\s*\)/gs, "navigation.navigate('Home', $1)");
  code = code.replace(/router\.push\(['"]\/(auth)\/register['"]\)/g, "navigation.navigate('Register')");
  code = code.replace(/router\.push\(['"]\/weather['"]\)/g, "navigation.navigate('Weather')");
  code = code.replace(/router\.push\(['"]\/(auth)\/forgot-password['"]\)/g, "navigation.navigate('ForgotPassword')");
  code = code.replace(/router\.replace\(['"]\/\(tabs\)['"]\)/g, "navigation.replace('MainTabs')");
  code = code.replace(/router\.replace\(['"]\/\(auth\)\/login['"]\)/g, "navigation.replace('Auth')");
  code = code.replace(/router\.back\(\)/g, "navigation.goBack()");
  code = code.replace(/router\.push\(\{[\s\S]*?pathname:\s*['"]\/verify['"],[\s\S]*?params:\s*\{\s*email\s*\}\s*\}\)/g, "navigation.navigate('Verify', { email })");
  code = code.replace(/router\.push\(\{[\s\S]*?pathname:\s*['"]\/forgot-verification['"],[\s\S]*?params:\s*\{\s*email\s*\}\s*\}\)/g, "navigation.navigate('ForgotVerification', { email })");
  code = code.replace(/router\.push\(\{[\s\S]*?pathname:\s*['"]\/reset-password['"],[\s\S]*?params:\s*\{\s*email,\s*code[\s\S]*?\}\s*\}\)/g, "navigation.navigate('ResetPassword', { email, code })");
  code = code.replace(/router\.replace\(['"]\/login['"]\)/g, "navigation.replace('Login')");


  // Vector icons
  code = code.replace(/import\s+{\s*Ionicons\s*(?:,\s*MaterialIcons\s*)?}\s+from\s+['"]@expo\/vector-icons['"];?/g, "import Ionicons from 'react-native-vector-icons/Ionicons';\nimport MaterialIcons from 'react-native-vector-icons/MaterialIcons';");
  code = code.replace(/import\s+{\s*MaterialIcons\s*}\s+from\s+['"]@expo\/vector-icons['"];?/g, "import MaterialIcons from 'react-native-vector-icons/MaterialIcons';");

  // Status Bar
  code = code.replace(/import\s+{\s*StatusBar\s*}\s+from\s+['"]expo-status-bar['"];?/g, "import { StatusBar } from 'react-native';");
  code = code.replace(/<StatusBar\s+style=["']dark["']\s*\/>/g, "<StatusBar barStyle=\"dark-content\" backgroundColor=\"transparent\" translucent={true} />");
  code = code.replace(/<StatusBar\s+style=["']light["']\s*\/>/g, "<StatusBar barStyle=\"light-content\" backgroundColor=\"transparent\" translucent={true} />");

  // Location
  if (code.includes('expo-location')) {
    code = code.replace(/import\s+\*\s+as\s+Location\s+from\s+['"]expo-location['"];?/g, `import Geolocation from '@react-native-community/geolocation';\n\nconst Location = {\n  requestForegroundPermissionsAsync: async () => ({ status: 'granted' }),\n  getCurrentPositionAsync: () => new Promise(res => Geolocation.getCurrentPosition(pos => res({ coords: { latitude: pos.coords.latitude, longitude: pos.coords.longitude } }), err => console.log(err), { enableHighAccuracy: true })),\n  reverseGeocodeAsync: async ({latitude, longitude}) => {\n    try {\n      const res = await fetch(\`https://nominatim.openstreetmap.org/reverse?lat=\${latitude}&lon=\${longitude}&format=json\`);\n      const data = await res.json();\n      return [{ city: data.address.city || data.address.town || data.address.village, country: data.address.country, region: data.address.state }];\n    } catch (e) { return []; }\n  }\n};`);
  }

  // Audio (Splash Screen)
  code = code.replace(/import\s+{\s*Audio\s*}\s+from\s+['"]expo-av['"];?/g, "");
  code = code.replace(/await\s+Audio\.requestPermissionsAsync\(\);/g, "// Audio permission skipped");

  // Expo Blur
  if (code.includes('expo-blur')) {
    code = code.replace(/import\s+{\s*BlurView\s*}\s+from\s+['"]expo-blur['"];?/g, "");
    code = `${BLUR_MOCK}\n` + code;
  }

  // Expo Haptics
  if (code.includes('expo-haptics')) {
    code = code.replace(/import\s+\*\s+as\s+Haptics\s+from\s+['"]expo-haptics['"];?/g, "");
    code = `${HAPTICS_MOCK}\n` + code;
  }
  
  // Expo Image
  code = code.replace(/import\s+{\s*Image\s*}\s+from\s+['"]expo-image['"];?/g, "");
  // Using React Native Image instead is already available if not imported but we can just use normal basic tag replacement
  // react native image is imported or we can just append it
  if (code.includes('<Image') && !code.includes('import { Image') && !code.includes('import {Image')) {
        code = code.replace(/import\s+{\s*(.*?)?\s*}\s+from\s+['"]react-native['"];/g, "import { $1, Image } from 'react-native';");
  }

  // Add React import if missing
  if (!code.includes('import React')) {
    code = `import React from 'react';\n` + code;
  }
  
  // Fix Firebase Auth Helper path if needed
  code = code.replace(/\.\.\/\.\.\/config/g, '../../config');
  code = code.replace(/\.\.\/config/g, '../config');

  fs.mkdirSync(path.dirname(destPath), { recursive: true });
  fs.writeFileSync(destPath, code);
  console.log(`Migrated: ${sourceRel} -> ${destRel}`);
}

for (const [key, value] of Object.entries(mapping)) {
  migrateFile(key, value);
}

console.log("Migration script finished.");

