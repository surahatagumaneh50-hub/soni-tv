import { Header } from "@/components/Header";
import { BottomNav } from "@/components/BottomNav";
import { ArrowLeft } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useLanguage, Language } from "@/hooks/useLanguage";

type Section = { title: string; content: string | string[] };

const termsContent: Record<Language, { updated: string; sections: Section[] }> = {
  en: {
    updated: "Last updated: March 1, 2026",
    sections: [
      { title: "1. Acceptance of Terms", content: "By accessing and using SONI TV (\"the Service\"), you agree to be bound by these Terms of Service. If you do not agree to these terms, please do not use the Service." },
      { title: "2. Description of Service", content: "SONI TV is a streaming platform dedicated to the Soninke community, providing video content including cultural programs, religious content, music, educational materials, and community news." },
      { title: "3. User Accounts", content: "You are responsible for maintaining the confidentiality of your account credentials. You agree to notify us immediately of any unauthorized use of your account. You must be at least 13 years old to create an account." },
      { title: "4. User Content", content: "Users may submit content including comments, community posts, and videos. You retain ownership of your content but grant SONI TV a non-exclusive license to display it on the platform. Content must not violate any laws or community guidelines." },
      { title: "5. Prohibited Conduct", content: ["Posting illegal, harmful, or offensive content", "Harassing or threatening other users", "Attempting to access other users' accounts", "Using the service for commercial purposes without authorization", "Circumventing security measures or content restrictions"] },
      { title: "6. Premium Subscriptions", content: "Premium features are available through paid subscriptions. Payments are processed manually. Refund requests must be submitted within 7 days of payment. Subscriptions can be cancelled by contacting our support team." },
      { title: "7. Intellectual Property", content: "All content provided by SONI TV, including logos, designs, and original programming, is protected by copyright and other intellectual property laws. Unauthorized reproduction or distribution is prohibited." },
      { title: "8. Termination", content: "We reserve the right to suspend or terminate your account for violation of these terms. You may delete your account at any time by contacting support." },
      { title: "9. Contact", content: "For questions about these Terms, contact us at: support@sonitv.com" },
    ],
  },
  fr: {
    updated: "Dernière mise à jour : 1 mars 2026",
    sections: [
      { title: "1. Acceptation des conditions", content: "En accédant et en utilisant SONI TV (« le Service »), vous acceptez d'être lié par les présentes Conditions d'utilisation. Si vous n'acceptez pas ces conditions, veuillez ne pas utiliser le Service." },
      { title: "2. Description du service", content: "SONI TV est une plateforme de streaming dédiée à la communauté Soninké, proposant des contenus vidéo incluant des programmes culturels, du contenu religieux, de la musique, des supports éducatifs et des actualités communautaires." },
      { title: "3. Comptes utilisateurs", content: "Vous êtes responsable de la confidentialité de vos identifiants de connexion. Vous acceptez de nous notifier immédiatement toute utilisation non autorisée de votre compte. Vous devez avoir au moins 13 ans pour créer un compte." },
      { title: "4. Contenu utilisateur", content: "Les utilisateurs peuvent soumettre du contenu incluant des commentaires, des publications communautaires et des vidéos. Vous conservez la propriété de votre contenu mais accordez à SONI TV une licence non exclusive pour l'afficher sur la plateforme." },
      { title: "5. Conduite interdite", content: ["Publier du contenu illégal, nuisible ou offensant", "Harceler ou menacer d'autres utilisateurs", "Tenter d'accéder aux comptes d'autres utilisateurs", "Utiliser le service à des fins commerciales sans autorisation", "Contourner les mesures de sécurité ou les restrictions de contenu"] },
      { title: "6. Abonnements Premium", content: "Les fonctionnalités Premium sont disponibles via des abonnements payants. Les paiements sont traités manuellement. Les demandes de remboursement doivent être soumises dans les 7 jours suivant le paiement." },
      { title: "7. Propriété intellectuelle", content: "Tout le contenu fourni par SONI TV, y compris les logos, les designs et les programmes originaux, est protégé par le droit d'auteur et d'autres lois sur la propriété intellectuelle." },
      { title: "8. Résiliation", content: "Nous nous réservons le droit de suspendre ou de résilier votre compte en cas de violation de ces conditions. Vous pouvez supprimer votre compte à tout moment en contactant le support." },
      { title: "9. Contact", content: "Pour toute question concernant ces Conditions, contactez-nous à : support@sonitv.com" },
    ],
  },
  es: {
    updated: "Última actualización: 1 de marzo de 2026",
    sections: [
      { title: "1. Aceptación de los términos", content: "Al acceder y usar SONI TV (\"el Servicio\"), aceptas estar sujeto a estos Términos de servicio. Si no estás de acuerdo, por favor no uses el Servicio." },
      { title: "2. Descripción del servicio", content: "SONI TV es una plataforma de streaming dedicada a la comunidad Soninké, que ofrece contenido de video que incluye programas culturales, contenido religioso, música, materiales educativos y noticias comunitarias." },
      { title: "3. Cuentas de usuario", content: "Eres responsable de mantener la confidencialidad de tus credenciales de cuenta. Aceptas notificarnos inmediatamente sobre cualquier uso no autorizado de tu cuenta. Debes tener al menos 13 años para crear una cuenta." },
      { title: "4. Contenido del usuario", content: "Los usuarios pueden enviar contenido, incluidos comentarios, publicaciones comunitarias y videos. Conservas la propiedad de tu contenido, pero otorgas a SONI TV una licencia no exclusiva para mostrarlo en la plataforma." },
      { title: "5. Conducta prohibida", content: ["Publicar contenido ilegal, dañino u ofensivo", "Acosar o amenazar a otros usuarios", "Intentar acceder a las cuentas de otros usuarios", "Usar el servicio con fines comerciales sin autorización", "Eludir las medidas de seguridad o las restricciones de contenido"] },
      { title: "6. Suscripciones Premium", content: "Las funciones Premium están disponibles a través de suscripciones de pago. Los pagos se procesan manualmente. Las solicitudes de reembolso deben enviarse dentro de los 7 días posteriores al pago." },
      { title: "7. Propiedad intelectual", content: "Todo el contenido proporcionado por SONI TV, incluidos logotipos, diseños y programación original, está protegido por derechos de autor y otras leyes de propiedad intelectual." },
      { title: "8. Terminación", content: "Nos reservamos el derecho de suspender o cancelar tu cuenta por violación de estos términos. Puedes eliminar tu cuenta en cualquier momento contactando al soporte." },
      { title: "9. Contacto", content: "Para preguntas sobre estos Términos, contáctanos en: support@sonitv.com" },
    ],
  },
};

const TermsOfServicePage = () => {
  const navigate = useNavigate();
  const { language, t } = useLanguage();
  const data = termsContent[language];

  return (
    <div className="min-h-screen bg-background pb-24">
      <Header />
      <main className="pt-20 px-4 max-w-2xl mx-auto">
        <div className="flex items-center gap-3 mb-6">
          <button onClick={() => navigate(-1)} className="p-2 rounded-full hover:bg-muted transition-colors">
            <ArrowLeft className="w-5 h-5 text-foreground" />
          </button>
          <h1 className="text-xl font-bold text-foreground">{t("termsOfService")}</h1>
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

export default TermsOfServicePage;
