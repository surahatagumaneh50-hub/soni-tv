import { Header } from "@/components/Header";
import { BottomNav } from "@/components/BottomNav";
import { ArrowLeft } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useLanguage, Language } from "@/hooks/useLanguage";

type Section = { title: string; content: string | string[] };

const privacyContent: Record<Language, { updated: string; sections: Section[] }> = {
  en: {
    updated: "Last updated: March 1, 2026",
    sections: [
      { title: "1. Information We Collect", content: "We collect information you provide when creating an account (email, name), usage data (watch history, favorites), and device information (browser type, operating system). We do not sell your personal information." },
      { title: "2. How We Use Your Information", content: ["Provide and improve our services", "Personalize your content recommendations", "Send notifications about new content and community events", "Process premium subscription requests", "Ensure platform security and prevent abuse"] },
      { title: "3. Data Storage & Security", content: "Your data is stored securely using industry-standard encryption. We use secure servers and follow best practices to protect your information from unauthorized access, alteration, or destruction." },
      { title: "4. Cookies & Tracking", content: "We use essential cookies to maintain your session and preferences (like language and theme settings). We do not use third-party tracking cookies for advertising purposes." },
      { title: "5. Third-Party Services", content: "We may embed content from YouTube and other platforms. These services have their own privacy policies. We recommend reviewing their policies for information about how they handle your data." },
      { title: "6. Your Rights", content: ["Access and download your personal data", "Request correction of inaccurate information", "Request deletion of your account and data", "Opt out of non-essential communications", "Withdraw consent at any time"] },
      { title: "7. Children's Privacy", content: "SONI TV is not intended for children under 13. We do not knowingly collect personal information from children. If you believe a child has provided us with personal data, please contact us immediately." },
      { title: "8. Changes to This Policy", content: "We may update this Privacy Policy from time to time. We will notify you of any significant changes through the app or via email." },
      { title: "9. Contact Us", content: "For privacy-related questions or requests, contact us at: support@sonitv.com" },
    ],
  },
  fr: {
    updated: "Dernière mise à jour : 1 mars 2026",
    sections: [
      { title: "1. Informations que nous collectons", content: "Nous collectons les informations que vous fournissez lors de la création d'un compte (e-mail, nom), les données d'utilisation (historique de visionnage, favoris) et les informations sur l'appareil. Nous ne vendons pas vos informations personnelles." },
      { title: "2. Comment nous utilisons vos informations", content: ["Fournir et améliorer nos services", "Personnaliser vos recommandations de contenu", "Envoyer des notifications sur les nouveaux contenus et événements", "Traiter les demandes d'abonnement Premium", "Assurer la sécurité de la plateforme et prévenir les abus"] },
      { title: "3. Stockage et sécurité des données", content: "Vos données sont stockées de manière sécurisée avec un chiffrement standard de l'industrie. Nous utilisons des serveurs sécurisés et suivons les meilleures pratiques pour protéger vos informations." },
      { title: "4. Cookies et suivi", content: "Nous utilisons des cookies essentiels pour maintenir votre session et vos préférences (langue, thème). Nous n'utilisons pas de cookies de suivi tiers à des fins publicitaires." },
      { title: "5. Services tiers", content: "Nous pouvons intégrer du contenu de YouTube et d'autres plateformes. Ces services ont leurs propres politiques de confidentialité. Nous vous recommandons de les consulter." },
      { title: "6. Vos droits", content: ["Accéder et télécharger vos données personnelles", "Demander la correction d'informations inexactes", "Demander la suppression de votre compte et de vos données", "Refuser les communications non essentielles", "Retirer votre consentement à tout moment"] },
      { title: "7. Confidentialité des enfants", content: "SONI TV n'est pas destiné aux enfants de moins de 13 ans. Nous ne collectons pas sciemment d'informations personnelles auprès d'enfants. Si vous pensez qu'un enfant nous a fourni des données, contactez-nous immédiatement." },
      { title: "8. Modifications de cette politique", content: "Nous pouvons mettre à jour cette Politique de confidentialité de temps en temps. Nous vous informerons de tout changement significatif via l'application ou par e-mail." },
      { title: "9. Nous contacter", content: "Pour toute question relative à la confidentialité, contactez-nous à : support@sonitv.com" },
    ],
  },
  es: {
    updated: "Última actualización: 1 de marzo de 2026",
    sections: [
      { title: "1. Información que recopilamos", content: "Recopilamos información que proporcionas al crear una cuenta (correo, nombre), datos de uso (historial, favoritos) e información del dispositivo. No vendemos tu información personal." },
      { title: "2. Cómo usamos tu información", content: ["Proporcionar y mejorar nuestros servicios", "Personalizar tus recomendaciones de contenido", "Enviar notificaciones sobre nuevo contenido y eventos", "Procesar solicitudes de suscripción Premium", "Garantizar la seguridad de la plataforma y prevenir abusos"] },
      { title: "3. Almacenamiento y seguridad de datos", content: "Tus datos se almacenan de forma segura con cifrado estándar de la industria. Usamos servidores seguros y seguimos las mejores prácticas para proteger tu información." },
      { title: "4. Cookies y seguimiento", content: "Usamos cookies esenciales para mantener tu sesión y preferencias (idioma, tema). No usamos cookies de seguimiento de terceros con fines publicitarios." },
      { title: "5. Servicios de terceros", content: "Podemos integrar contenido de YouTube y otras plataformas. Estos servicios tienen sus propias políticas de privacidad. Te recomendamos revisarlas." },
      { title: "6. Tus derechos", content: ["Acceder y descargar tus datos personales", "Solicitar la corrección de información inexacta", "Solicitar la eliminación de tu cuenta y datos", "Optar por no recibir comunicaciones no esenciales", "Retirar tu consentimiento en cualquier momento"] },
      { title: "7. Privacidad de los niños", content: "SONI TV no está dirigido a menores de 13 años. No recopilamos deliberadamente información personal de niños. Si crees que un niño nos ha proporcionado datos, contáctanos de inmediato." },
      { title: "8. Cambios en esta política", content: "Podemos actualizar esta Política de privacidad periódicamente. Te notificaremos sobre cambios significativos a través de la aplicación o por correo electrónico." },
      { title: "9. Contáctanos", content: "Para preguntas relacionadas con la privacidad, contáctanos en: support@sonitv.com" },
    ],
  },
};

const PrivacyPolicyPage = () => {
  const navigate = useNavigate();
  const { language, t } = useLanguage();
  const data = privacyContent[language];

  return (
    <div className="min-h-screen bg-background pb-24">
      <Header />
      <main className="pt-20 px-4 max-w-2xl mx-auto">
        <div className="flex items-center gap-3 mb-6">
          <button onClick={() => navigate(-1)} className="p-2 rounded-full hover:bg-muted transition-colors">
            <ArrowLeft className="w-5 h-5 text-foreground" />
          </button>
          <h1 className="text-xl font-bold text-foreground">{t("privacyPolicy")}</h1>
        </div>

        <div className="bg-card rounded-xl border border-border p-5 space-y-6">
          <p className="text-xs text-muted-foreground">{data.updated}</p>
          {data.sections.map((section) => (
            <section key={section.title} className="space-y-2">
              <h2 className="text-base font-bold text-foreground">{section.title}</h2>
              {Array.isArray(section.content) ? (
                <ul className="text-sm text-muted-foreground leading-relaxed list-disc list-inside space-y-1">
                  {section.content.map((item) => <li key={item}>{item}</li>)}
                </ul>
              ) : (
                <p className="text-sm text-muted-foreground leading-relaxed">{section.content}</p>
              )}
            </section>
          ))}
        </div>
      </main>
      <BottomNav />
    </div>
  );
};

export default PrivacyPolicyPage;
