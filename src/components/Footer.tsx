import { useSocialLinks } from "@/hooks/useSocialLinks";
import { Mail, Phone, Globe, ExternalLink } from "lucide-react";

const TikTokIcon = () => (
  <svg viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5">
    <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-2.88 2.5 2.89 2.89 0 0 1-2.89-2.89 2.89 2.89 0 0 1 2.89-2.89c.28 0 .54.04.79.1V9.01a6.27 6.27 0 0 0-.79-.05 6.34 6.34 0 0 0-6.34 6.34 6.34 6.34 0 0 0 6.34 6.34 6.34 6.34 0 0 0 6.34-6.34V8.75a8.18 8.18 0 0 0 3.76.92V6.69Z" />
  </svg>
);

const YouTubeIcon = () => (
  <svg viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5">
    <path d="M23.5 6.19a3.02 3.02 0 0 0-2.12-2.14C19.5 3.5 12 3.5 12 3.5s-7.5 0-9.38.55A3.02 3.02 0 0 0 .5 6.19 31.8 31.8 0 0 0 0 12a31.8 31.8 0 0 0 .5 5.81 3.02 3.02 0 0 0 2.12 2.14c1.87.55 9.38.55 9.38.55s7.5 0 9.38-.55a3.02 3.02 0 0 0 2.12-2.14A31.8 31.8 0 0 0 24 12a31.8 31.8 0 0 0-.5-5.81ZM9.55 15.57V8.43L15.82 12l-6.27 3.57Z" />
  </svg>
);

const InstagramIcon = () => (
  <svg viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5">
    <path d="M12 2.16c3.2 0 3.58.01 4.85.07 1.17.05 1.97.25 2.43.41.61.24 1.05.52 1.51.98.46.46.74.9.98 1.51.17.46.36 1.26.41 2.43.06 1.27.07 1.65.07 4.85s-.01 3.58-.07 4.85c-.05 1.17-.25 1.97-.41 2.43a4.07 4.07 0 0 1-.98 1.51c-.46.46-.9.74-1.51.98-.46.17-1.26.36-2.43.41-1.27.06-1.65.07-4.85.07s-3.58-.01-4.85-.07c-1.17-.05-1.97-.25-2.43-.41a4.07 4.07 0 0 1-1.51-.98 4.07 4.07 0 0 1-.98-1.51c-.17-.46-.36-1.26-.41-2.43C2.17 15.58 2.16 15.2 2.16 12s.01-3.58.07-4.85c.05-1.17.25-1.97.41-2.43.24-.61.52-1.05.98-1.51.46-.46.9-.74 1.51-.98.46-.17 1.26-.36 2.43-.41C8.42 2.17 8.8 2.16 12 2.16ZM12 0C8.74 0 8.33.01 7.05.07 5.78.13 4.9.33 4.14.63a5.83 5.83 0 0 0-2.13 1.38A5.83 5.83 0 0 0 .63 4.14C.33 4.9.13 5.78.07 7.05.01 8.33 0 8.74 0 12s.01 3.67.07 4.95c.06 1.27.26 2.15.56 2.91.31.79.72 1.46 1.38 2.13a5.83 5.83 0 0 0 2.13 1.38c.76.3 1.64.5 2.91.56C8.33 23.99 8.74 24 12 24s3.67-.01 4.95-.07c1.27-.06 2.15-.26 2.91-.56a5.83 5.83 0 0 0 2.13-1.38 5.83 5.83 0 0 0 1.38-2.13c.3-.76.5-1.64.56-2.91.06-1.28.07-1.69.07-4.95s-.01-3.67-.07-4.95c-.06-1.27-.26-2.15-.56-2.91a5.83 5.83 0 0 0-1.38-2.13A5.83 5.83 0 0 0 19.86.63C19.1.33 18.22.13 16.95.07 15.67.01 15.26 0 12 0Zm0 5.84a6.16 6.16 0 1 0 0 12.32 6.16 6.16 0 0 0 0-12.32ZM12 16a4 4 0 1 1 0-8 4 4 0 0 1 0 8Zm6.41-11.85a1.44 1.44 0 1 0 0 2.88 1.44 1.44 0 0 0 0-2.88Z" />
  </svg>
);

const TelegramIcon = () => (
  <svg viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5">
    <path d="M11.94 24c6.6 0 11.94-5.37 11.94-12S18.54 0 11.94 0 0 5.37 0 12s5.34 12 11.94 12Zm-2.92-8.43-1.3-4.24 9.27-5.72-1.12 9.52-3.33-2.78-2.13 2.16-1.39 1.06Zm.92-1.54 2.18-1.73 3.22 2.67.84-7.2-7.44 4.6.88 2.87.32-1.21Z" />
  </svg>
);

const WhatsAppIcon = () => (
  <svg viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5">
    <path d="M17.47 14.38c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.65.07-.3-.15-1.26-.46-2.4-1.48-.89-.79-1.49-1.77-1.66-2.07-.17-.3-.02-.46.13-.61.14-.14.3-.35.45-.52.15-.18.2-.3.3-.5.1-.2.05-.38-.02-.52-.08-.15-.67-1.61-.92-2.2-.24-.58-.49-.5-.67-.5h-.58c-.2 0-.52.07-.79.37-.27.3-1.04 1.01-1.04 2.47 0 1.46 1.06 2.87 1.21 3.07.15.2 2.09 3.19 5.06 4.47.71.3 1.26.49 1.69.63.71.23 1.36.2 1.87.12.57-.09 1.76-.72 2.01-1.42.25-.7.25-1.3.17-1.42-.07-.13-.27-.2-.57-.35ZM12.05 21.79a9.93 9.93 0 0 1-5.07-1.39l-.36-.22-3.76.99 1-3.67-.24-.37a9.93 9.93 0 0 1-1.52-5.28c0-5.49 4.47-9.96 9.97-9.96a9.9 9.9 0 0 1 7.04 2.92 9.9 9.9 0 0 1 2.92 7.06c0 5.49-4.48 9.96-9.98 9.92ZM20.52 3.46A11.93 11.93 0 0 0 12.05 0C5.46 0 .1 5.34.1 11.91a11.87 11.87 0 0 0 1.59 5.95L0 24l6.3-1.65a11.9 11.9 0 0 0 5.74 1.46c6.59 0 11.94-5.34 11.96-11.91a11.87 11.87 0 0 0-3.48-8.44Z" />
  </svg>
);

const socialPlatforms = [
  { key: "email", label: "Email", icon: <Mail className="w-5 h-5" />, prefix: "mailto:", color: "hover:text-red-400" },
  { key: "whatsapp", label: "WhatsApp", icon: <WhatsAppIcon />, prefix: "https://wa.me/", color: "hover:text-green-400" },
  { key: "tiktok", label: "TikTok", icon: <TikTokIcon />, prefix: "", color: "hover:text-pink-400" },
  { key: "youtube", label: "YouTube", icon: <YouTubeIcon />, prefix: "", color: "hover:text-red-500" },
  { key: "instagram", label: "Instagram", icon: <InstagramIcon />, prefix: "", color: "hover:text-fuchsia-400" },
  { key: "whatsapp_channel", label: "WhatsApp Channel", icon: <WhatsAppIcon />, prefix: "", color: "hover:text-green-400" },
  { key: "telegram", label: "Telegram", icon: <TelegramIcon />, prefix: "", color: "hover:text-sky-400" },
] as const;

export const Footer = () => {
  const { links } = useSocialLinks();

  const getHref = (key: string, value: string) => {
    if (!value) return null;
    if (key === "email") return `mailto:${value}`;
    if (key === "whatsapp") return `https://wa.me/${value.replace(/[^0-9]/g, "")}`;
    if (value.startsWith("http")) return value;
    return `https://${value}`;
  };

  const activeSocials = socialPlatforms.filter(p => links[p.key as keyof typeof links]);

  return (
    <footer className="bg-card/80 backdrop-blur-sm border-t border-border mt-8 pb-28">
      <div className="max-w-lg mx-auto px-5 py-8 space-y-6">
        {/* Brand */}
        <div className="text-center space-y-2">
          <h3 className="text-lg font-bold text-foreground">Soninke TV</h3>
          <p className="text-xs text-muted-foreground">Your Culture, Your Stories 🌍</p>
        </div>

        {/* Social Icons */}
        {activeSocials.length > 0 && (
          <div className="flex flex-wrap items-center justify-center gap-3">
            {activeSocials.map(({ key, label, icon, color }) => {
              const href = getHref(key, links[key as keyof typeof links]);
              if (!href) return null;
              return (
                <a
                  key={key}
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={label}
                  className={`w-11 h-11 rounded-xl bg-muted/60 border border-border flex items-center justify-center text-muted-foreground transition-all duration-200 ${color} hover:bg-muted hover:scale-110`}
                >
                  {icon}
                </a>
              );
            })}
          </div>
        )}

        {/* Website */}
        <div className="flex items-center justify-center">
          <a
            href="https://soninke-tv.lovable.app"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-primary transition-colors"
          >
            <Globe className="w-3.5 h-3.5" />
            soninke-tv.lovable.app
            <ExternalLink className="w-3 h-3" />
          </a>
        </div>

        {/* Copyright */}
        <p className="text-center text-[11px] text-muted-foreground/60">
          © {new Date().getFullYear()} Soninke TV. All rights reserved.
        </p>
      </div>
    </footer>
  );
};
