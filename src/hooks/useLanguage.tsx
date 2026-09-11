import { createContext, useContext, useState, ReactNode } from "react";

export type Language = "en" | "fr" | "es";

export const languageLabels: Record<Language, string> = {
  en: "English",
  fr: "Français",
  es: "Español",
};

// Basic translation keys used in settings
const translations: Record<Language, Record<string, string>> = {
  en: {
    settings: "Settings",
    account: "Account",
    editProfile: "Edit Profile",
    email: "Email",
    notifications: "Notifications",
    pushNotifications: "Push Notifications",
    emailNotifications: "Email Notifications",
    playback: "Playback",
    autoplayVideos: "Autoplay Videos",
    downloadWifiOnly: "Download on Wi-Fi Only",
    soundEffects: "Sound Effects",
    appearance: "Appearance",
    darkMode: "Dark Mode",
    language: "Language",
    support: "Support",
    helpCenter: "Help Center",
    termsOfService: "Terms of Service",
    privacyPolicy: "Privacy Policy",
    notSignedIn: "Not signed in",
    enabled: "enabled",
    disabled: "disabled",
    comingSoon: "coming soon",
    disableNotifBrowser: "To disable notifications, please use your browser settings",
    notSupported: "Push notifications are not supported in this browser",
    selectLanguage: "Select Language",
  },
  fr: {
    settings: "Paramètres",
    account: "Compte",
    editProfile: "Modifier le profil",
    email: "E-mail",
    notifications: "Notifications",
    pushNotifications: "Notifications push",
    emailNotifications: "Notifications par e-mail",
    playback: "Lecture",
    autoplayVideos: "Lecture automatique",
    downloadWifiOnly: "Télécharger en Wi-Fi uniquement",
    soundEffects: "Effets sonores",
    appearance: "Apparence",
    darkMode: "Mode sombre",
    language: "Langue",
    support: "Assistance",
    helpCenter: "Centre d'aide",
    termsOfService: "Conditions d'utilisation",
    privacyPolicy: "Politique de confidentialité",
    notSignedIn: "Non connecté",
    enabled: "activé",
    disabled: "désactivé",
    comingSoon: "bientôt disponible",
    disableNotifBrowser: "Pour désactiver les notifications, veuillez utiliser les paramètres de votre navigateur",
    notSupported: "Les notifications push ne sont pas prises en charge dans ce navigateur",
    selectLanguage: "Choisir la langue",
  },
  es: {
    settings: "Configuración",
    account: "Cuenta",
    editProfile: "Editar perfil",
    email: "Correo",
    notifications: "Notificaciones",
    pushNotifications: "Notificaciones push",
    emailNotifications: "Notificaciones por correo",
    playback: "Reproducción",
    autoplayVideos: "Reproducción automática",
    downloadWifiOnly: "Descargar solo por Wi-Fi",
    soundEffects: "Efectos de sonido",
    appearance: "Apariencia",
    darkMode: "Modo oscuro",
    language: "Idioma",
    support: "Soporte",
    helpCenter: "Centro de ayuda",
    termsOfService: "Términos de servicio",
    privacyPolicy: "Política de privacidad",
    notSignedIn: "No conectado",
    enabled: "activado",
    disabled: "desactivado",
    comingSoon: "próximamente",
    disableNotifBrowser: "Para desactivar las notificaciones, use la configuración de su navegador",
    notSupported: "Las notificaciones push no son compatibles con este navegador",
    selectLanguage: "Seleccionar idioma",
  },
};

interface LanguageContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: (key: string) => string;
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLangState] = useState<Language>(() => {
    const stored = localStorage.getItem("sonitv-language");
    return (stored === "en" || stored === "fr" || stored === "es") ? stored : "en";
  });

  const setLanguage = (lang: Language) => {
    setLangState(lang);
    localStorage.setItem("sonitv-language", lang);
  };

  const t = (key: string) => translations[language]?.[key] || translations.en[key] || key;

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) throw new Error("useLanguage must be used within LanguageProvider");
  return context;
}
