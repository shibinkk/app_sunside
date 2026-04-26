import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

export type LanguageCode = 'en-US' | 'en-UK' | 'fr' | 'de' | 'ja' | 'ko' | 'pt' | 'es' | 'ar' | 'zh' | 'it';

export const LANGUAGES = [
  { code: 'en-US', name: 'English (US)', flag: '🇺🇸', countryCode: 'us' },
  { code: 'en-UK', name: 'English (UK)', flag: '🇬🇧', countryCode: 'gb' },
  { code: 'fr', name: 'French', flag: '🇫🇷', countryCode: 'fr' },
  { code: 'de', name: 'German', flag: '🇩🇪', countryCode: 'de' },
  { code: 'ja', name: 'Japanese', flag: '🇯🇵', countryCode: 'jp' },
  { code: 'ko', name: 'Korean', flag: '🇰🇷', countryCode: 'kr' },
  { code: 'pt', name: 'Portuguese', flag: '🇵🇹', countryCode: 'pt' },
  { code: 'es', name: 'Spanish', flag: '🇪🇸', countryCode: 'es' },
  { code: 'ar', name: 'Arabic', flag: '🇸🇦', countryCode: 'sa' },
  { code: 'zh', name: 'Chinese', flag: '🇨🇳', countryCode: 'cn' },
  { code: 'it', name: 'Italian', flag: '🇮🇹', countryCode: 'it' },
] as const;

interface LanguageContextType {
  language: LanguageCode;
  changeLanguage: (lang: LanguageCode) => Promise<void>;
  t: (key: string) => string;
}

const translations: Partial<Record<LanguageCode, Record<string, string>>> = {
  'en-US': {
    'profile.title': 'My Profile',
    'profile.logout': 'Log out',
    'profile.account': 'MY ACCOUNT',
    'profile.name': 'Name',
    'profile.language': 'Language',
    'profile.darkMode': 'Dark Mode',
    'profile.notifications': 'Notifications',
    'profile.info': 'INFORMATION',
    'profile.appVersion': 'App Version',
    'profile.privacyPolicy': 'Privacy Policy',
    'profile.contactUs': 'Contact Us',
    'profile.editName': 'Edit Name',
    'profile.updateNameDesc': 'Update your display name.',
    'profile.save': 'Save',
    'profile.cancel': 'Cancel',
    'profile.saving': 'Saving...',
    'profile.photoTitle': 'Change Profile Photo',
    'profile.photoSub': 'Choose how you\'d like to update your avatar.',
    'profile.photoGallery': 'Choose from Gallery',
    'profile.photoCamera': 'Take Photo',
    'lang.en-US': 'English (US)',
    'lang.es': 'Spanish',
    'lang.fr': 'French',
  },
  es: {
    'profile.title': 'Mi Perfil',
    'profile.logout': 'Cerrar sesión',
    'profile.account': 'MI CUENTA',
    'profile.name': 'Nombre',
    'profile.language': 'Idioma',
    'profile.darkMode': 'Modo Oscuro',
    'profile.notifications': 'Notificaciones',
    'profile.info': 'INFORMACIÓN',
    'profile.appVersion': 'Versión de la App',
    'profile.privacyPolicy': 'Política de Privacidad',
    'profile.contactUs': 'Contáctenos',
    'profile.editName': 'Editar Nombre',
    'profile.updateNameDesc': 'Actualiza tu nombre de visualización.',
    'profile.save': 'Guardar',
    'profile.cancel': 'Cancelar',
    'profile.saving': 'Guardando...',
    'profile.photoTitle': 'Cambiar Foto de Perfil',
    'profile.photoSub': 'Elige cómo actualizar tu avatar.',
    'profile.photoGallery': 'Elegir de la Galería',
    'profile.photoCamera': 'Tomar Foto',
    'lang.en': 'Inglés',
    'lang.es': 'Español',
    'lang.fr': 'Francés',
  },
  fr: {
    'profile.title': 'Mon Profil',
    'profile.logout': 'Déconnexion',
    'profile.account': 'MON COMPTE',
    'profile.name': 'Nom',
    'profile.language': 'Langue',
    'profile.darkMode': 'Mode Sombre',
    'profile.notifications': 'Notifications',
    'profile.info': 'INFORMATION',
    'profile.appVersion': 'Version de l\'App',
    'profile.privacyPolicy': 'Politique de Confidentialité',
    'profile.contactUs': 'Nous Contacter',
    'profile.editName': 'Modifier le Nom',
    'profile.updateNameDesc': 'Mettez à jour votre nom d\'affichage.',
    'profile.save': 'Enregistrer',
    'profile.cancel': 'Annuler',
    'profile.saving': 'Enregistrement...',
    'profile.photoTitle': 'Changer la Photo',
    'profile.photoSub': 'Choisissez comment mettre à jour votre avatar.',
    'profile.photoGallery': 'Choisir depuis la Galerie',
    'profile.photoCamera': 'Prendre une Photo',
    'lang.en': 'Anglais',
    'lang.es': 'Espagnol',
    'lang.fr': 'Français',
  }
};

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

export const LanguageProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [language, setLanguage] = useState<LanguageCode>('en-US');

  useEffect(() => {
    // Load language from storage on init
    const loadLang = async () => {
      try {
        const storedLang = await AsyncStorage.getItem('@app_language');
        if (storedLang && LANGUAGES.map(l => l.code).includes(storedLang as LanguageCode)) {
          setLanguage(storedLang as LanguageCode);
        }
      } catch (e) {
        console.warn('Failed to load language', e);
      }
    };
    loadLang();
  }, []);

  const changeLanguage = async (lang: LanguageCode) => {
    try {
      setLanguage(lang);
      await AsyncStorage.setItem('@app_language', lang);
    } catch (e) {
      console.warn('Failed to save language', e);
    }
  };

  const t = (key: string): string => {
    // Fallback to English (US) if key doesn't exist in current language
    return translations[language]?.[key] || translations['en-US']?.[key] || key;
  };

  return (
    <LanguageContext.Provider value={{ language, changeLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = () => {
  const context = useContext(LanguageContext);
  if (context === undefined) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
};
