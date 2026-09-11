import { Header } from "@/components/Header";
import { BottomNav } from "@/components/BottomNav";
import { ArrowLeft, MessageCircle, Mail, ChevronRight, PlayCircle, Shield, CreditCard, Users, ExternalLink } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useLanguage, Language } from "@/hooks/useLanguage";
import { useSocialLinks } from "@/hooks/useSocialLinks";
import { useState } from "react";

type FaqSection = { category: string; icon: typeof PlayCircle; items: { q: string; a: string }[] };

const faqData: Record<Language, FaqSection[]> = {
  en: [
    {
      category: "Getting Started",
      icon: PlayCircle,
      items: [
        { q: "How do I create an account?", a: "Tap the profile icon and select 'Sign Up'. Enter your email and create a password. You'll receive a confirmation email to verify your account." },
        { q: "How do I watch videos?", a: "Browse the home page or use categories to find content. Tap any video thumbnail to start watching." },
        { q: "Is SONI TV free?", a: "Yes! SONI TV offers free content. We also have a Premium plan with exclusive features and ad-free viewing." },
      ]
    },
    {
      category: "Account & Profile",
      icon: Users,
      items: [
        { q: "How do I edit my profile?", a: "Go to Settings > Account > Edit Profile. You can update your display name, avatar, and other details." },
        { q: "How do I change my password?", a: "Go to the login page and tap 'Forgot Password'. Enter your email to receive a password reset link." },
        { q: "How do I delete my account?", a: "Please contact our support team via email or WhatsApp to request account deletion." },
      ]
    },
    {
      category: "Premium & Payments",
      icon: CreditCard,
      items: [
        { q: "How do I upgrade to Premium?", a: "Go to the Premium page from your profile. Select a plan and submit a request. Our team will contact you to complete the payment." },
        { q: "What payment methods are accepted?", a: "We accept mobile money (Orange Money, Wave), bank transfer, and other local payment methods." },
        { q: "How do I cancel my subscription?", a: "Contact our support team to cancel your subscription. Your access will continue until the end of your billing period." },
      ]
    },
    {
      category: "Privacy & Security",
      icon: Shield,
      items: [
        { q: "Is my data safe?", a: "Yes. We use industry-standard encryption and security practices to protect your personal information." },
        { q: "How do I report inappropriate content?", a: "Tap the three dots on any video or post and select 'Report'. Our moderation team reviews all reports within 24 hours." },
      ]
    },
  ],
  fr: [
    {
      category: "Pour commencer",
      icon: PlayCircle,
      items: [
        { q: "Comment créer un compte ?", a: "Appuyez sur l'icône de profil et sélectionnez « S'inscrire ». Entrez votre e-mail et créez un mot de passe." },
        { q: "Comment regarder des vidéos ?", a: "Parcourez la page d'accueil ou utilisez les catégories pour trouver du contenu." },
        { q: "SONI TV est-il gratuit ?", a: "Oui ! SONI TV propose du contenu gratuit. Nous avons aussi un abonnement Premium." },
      ]
    },
    {
      category: "Compte & Profil",
      icon: Users,
      items: [
        { q: "Comment modifier mon profil ?", a: "Allez dans Paramètres > Compte > Modifier le profil." },
        { q: "Comment changer mon mot de passe ?", a: "Allez sur la page de connexion et appuyez sur « Mot de passe oublié »." },
        { q: "Comment supprimer mon compte ?", a: "Veuillez contacter notre équipe d'assistance par email ou WhatsApp." },
      ]
    },
    {
      category: "Premium & Paiements",
      icon: CreditCard,
      items: [
        { q: "Comment passer à Premium ?", a: "Accédez à la page Premium depuis votre profil. Choisissez un forfait et soumettez une demande." },
        { q: "Quels moyens de paiement sont acceptés ?", a: "Nous acceptons le mobile money (Orange Money, Wave), le virement bancaire." },
        { q: "Comment annuler mon abonnement ?", a: "Contactez notre équipe d'assistance pour annuler." },
      ]
    },
    {
      category: "Confidentialité & Sécurité",
      icon: Shield,
      items: [
        { q: "Mes données sont-elles en sécurité ?", a: "Oui. Nous utilisons le chiffrement standard de l'industrie." },
        { q: "Comment signaler un contenu inapproprié ?", a: "Appuyez sur les trois points et sélectionnez « Signaler »." },
      ]
    },
  ],
  es: [
    {
      category: "Primeros pasos",
      icon: PlayCircle,
      items: [
        { q: "¿Cómo creo una cuenta?", a: "Toca el icono de perfil y selecciona 'Registrarse'." },
        { q: "¿Cómo veo videos?", a: "Navega por la página principal o usa las categorías." },
        { q: "¿SONI TV es gratis?", a: "¡Sí! SONI TV ofrece contenido gratuito. También tenemos un plan Premium." },
      ]
    },
    {
      category: "Cuenta y Perfil",
      icon: Users,
      items: [
        { q: "¿Cómo edito mi perfil?", a: "Ve a Configuración > Cuenta > Editar perfil." },
        { q: "¿Cómo cambio mi contraseña?", a: "Ve a la página de inicio de sesión y toca 'Olvidé mi contraseña'." },
        { q: "¿Cómo elimino mi cuenta?", a: "Contacta a nuestro equipo de soporte por email o WhatsApp." },
      ]
    },
    {
      category: "Premium y Pagos",
      icon: CreditCard,
      items: [
        { q: "¿Cómo me paso a Premium?", a: "Accede a la página Premium desde tu perfil." },
        { q: "¿Qué métodos de pago se aceptan?", a: "Aceptamos dinero móvil (Orange Money, Wave), transferencia bancaria." },
        { q: "¿Cómo cancelo mi suscripción?", a: "Contacta a nuestro equipo de soporte para cancelar." },
      ]
    },
    {
      category: "Privacidad y Seguridad",
      icon: Shield,
      items: [
        { q: "¿Mis datos están seguros?", a: "Sí. Usamos cifrado estándar de la industria." },
        { q: "¿Cómo reporto contenido inapropiado?", a: "Toca los tres puntos y selecciona 'Reportar'." },
      ]
    },
  ],
};

const contactText: Record<Language, { title: string; subtitle: string; followUs: string }> = {
  en: { title: "Need help?", subtitle: "Our support team is here for you.", followUs: "Follow us" },
  fr: { title: "Besoin d'aide ?", subtitle: "Notre équipe d'assistance est là pour vous.", followUs: "Suivez-nous" },
  es: { title: "¿Necesitas ayuda?", subtitle: "Nuestro equipo de soporte está aquí para ti.", followUs: "Síguenos" },
};

const socialIcons: Record<string, { label: string; color: string; icon: string }> = {
  tiktok: { label: "TikTok", color: "from-[hsl(0,0%,0%)] to-[hsl(330,100%,50%)]", icon: "▶" },
  youtube: { label: "YouTube", color: "from-[hsl(0,100%,40%)] to-[hsl(0,100%,50%)]", icon: "▶" },
  instagram: { label: "Instagram", color: "from-[hsl(37,100%,50%)] via-[hsl(330,100%,50%)] to-[hsl(270,100%,50%)]", icon: "📷" },
  whatsapp_channel: { label: "WhatsApp", color: "from-[hsl(142,70%,35%)] to-[hsl(142,70%,45%)]", icon: "💬" },
  telegram: { label: "Telegram", color: "from-[hsl(200,80%,45%)] to-[hsl(200,80%,55%)]", icon: "✈" },
};

const HelpCenterPage = () => {
  const navigate = useNavigate();
  const { language, t } = useLanguage();
  const { links } = useSocialLinks();
  const [openFaq, setOpenFaq] = useState<string | null>(null);
  const sections = faqData[language];
  const texts = contactText[language];

  const activeSocials = Object.entries(socialIcons).filter(
    ([key]) => links[key as keyof typeof links]
  );

  return (
    <div className="min-h-screen bg-background pb-24">
      <Header />
      <main className="pt-20 px-4 max-w-2xl mx-auto">
        <div className="flex items-center gap-3 mb-6">
          <button onClick={() => navigate(-1)} className="p-2 rounded-full hover:bg-muted transition-colors">
            <ArrowLeft className="w-5 h-5 text-foreground" />
          </button>
          <h1 className="text-xl font-bold text-foreground">{t("helpCenter")}</h1>
        </div>

        {/* Contact Card */}
        <div className="bg-gradient-to-br from-primary/15 via-primary/5 to-transparent rounded-2xl p-5 mb-6 border border-primary/20">
          <h2 className="text-lg font-bold text-foreground mb-1">{texts.title}</h2>
          <p className="text-sm text-muted-foreground mb-4">{texts.subtitle}</p>
          <div className="flex gap-3">
            <a
              href={`mailto:${links.email}`}
              className="flex-1 flex items-center justify-center gap-2 bg-card border border-border rounded-xl p-3 text-sm font-medium text-foreground hover:bg-muted transition-colors"
            >
              <Mail className="w-4 h-4 text-primary" /> Email
            </a>
            <a
              href={`https://wa.me/${links.whatsapp.replace(/[^0-9]/g, '')}`}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 flex items-center justify-center gap-2 bg-card border border-border rounded-xl p-3 text-sm font-medium text-foreground hover:bg-muted transition-colors"
            >
              <MessageCircle className="w-4 h-4 text-green-500" /> WhatsApp
            </a>
          </div>
          <p className="text-xs text-muted-foreground mt-3 text-center">{links.email}</p>
        </div>

        {/* Social Media Links */}
        {activeSocials.length > 0 && (
          <div className="mb-6">
            <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-3 px-1">
              {texts.followUs}
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {activeSocials.map(([key, meta]) => (
                <a
                  key={key}
                  href={links[key as keyof typeof links]}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group flex items-center gap-3 bg-card border border-border rounded-xl p-3 hover:border-primary/40 hover:shadow-lg hover:shadow-primary/5 transition-all duration-300"
                >
                  <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${meta.color} flex items-center justify-center text-white text-lg shrink-0`}>
                    {meta.icon}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-foreground truncate">{meta.label}</p>
                    <div className="flex items-center gap-1 text-xs text-muted-foreground">
                      <ExternalLink className="w-3 h-3" />
                      <span>Open</span>
                    </div>
                  </div>
                </a>
              ))}
            </div>
          </div>
        )}

        {/* FAQ */}
        <div className="space-y-4">
          {sections.map((section) => {
            const Icon = section.icon;
            return (
              <div key={section.category}>
                <div className="flex items-center gap-2 mb-2 px-1">
                  <Icon className="w-4 h-4 text-primary" />
                  <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">{section.category}</h3>
                </div>
                <div className="bg-card rounded-xl border border-border overflow-hidden">
                  {section.items.map((item, idx) => {
                    const key = `${section.category}-${idx}`;
                    const isOpen = openFaq === key;
                    return (
                      <div key={key} className={idx !== section.items.length - 1 ? "border-b border-border" : ""}>
                        <button
                          onClick={() => setOpenFaq(isOpen ? null : key)}
                          className="w-full flex items-center justify-between p-4 text-left hover:bg-muted/50 transition-colors"
                        >
                          <span className="font-medium text-foreground text-sm pr-4">{item.q}</span>
                          <ChevronRight className={`w-4 h-4 text-muted-foreground shrink-0 transition-transform ${isOpen ? "rotate-90" : ""}`} />
                        </button>
                        {isOpen && (
                          <div className="px-4 pb-4">
                            <p className="text-sm text-muted-foreground leading-relaxed">{item.a}</p>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-8 text-center">
          <p className="text-sm text-muted-foreground">SONI TV v1.0.0</p>
          <p className="text-xs text-muted-foreground mt-1">Made with ❤️ for Soninke people worldwide</p>
        </div>
      </main>
      <BottomNav />
    </div>
  );
};

export default HelpCenterPage;
