"use client";

import { useEffect, useRef, useState } from "react";
import { Icon } from "@iconify/react";
import { Link2, Check } from "lucide-react";
import { cn } from "@/lib/utils";

interface ShareButtonsProps {
  title: string;
  url?: string;
  className?: string;
  showLabel?: boolean;
  /** Imagen vertical del artículo (NETGROW: share_url + "/imagen.jpg"). Con ella, Instagram ofrece Historia y Feed. */
  imageUrl?: string;
}

const shareItems = [
  {
    label: "WhatsApp",
    icon: "mdi:whatsapp",
    color: "#25D366",
    getHref: (title: string, url: string) =>
      `https://wa.me/?text=${encodeURIComponent(title + " " + url)}`,
  },
  {
    label: "Facebook",
    icon: "mdi:facebook",
    color: "#1877F2",
    getHref: (_title: string, url: string) =>
      `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`,
  },
  {
    label: "LinkedIn",
    icon: "mdi:linkedin",
    color: "#0A66C2",
    getHref: (_title: string, url: string) =>
      `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`,
  },
  {
    label: "X",
    icon: "ri:twitter-x-fill",
    color: "currentColor",
    getHref: (title: string, url: string) =>
      `https://x.com/intent/tweet?text=${encodeURIComponent(title)}&url=${encodeURIComponent(url)}`,
  },
];

// Instagram y TikTok no tienen una dirección web para compartir un enlace. En el celular se abre
// el menú de compartir del teléfono, donde aparecen sus apps; en el computador se copia el enlace
// y se indica dónde pegarlo.
const appItems = [
  {
    label: "Instagram",
    icon: "mdi:instagram",
    color: "#E1306C",
    hint: "Enlace copiado. Pégalo en Instagram: en una historia con el sticker de enlace, en tu bio o en un mensaje.",
  },
  {
    label: "TikTok",
    icon: "ic:baseline-tiktok",
    color: "currentColor",
    hint: "Enlace copiado. Pégalo en TikTok: en tu bio, en un mensaje o en la descripción de tu video.",
  },
];

function isMobileDevice() {
  return (
    /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) ||
    (navigator.maxTouchPoints > 1 && /Macintosh/.test(navigator.userAgent))
  );
}

export default function ShareButtons({ title, url, className, showLabel = true, imageUrl }: ShareButtonsProps) {
  const [copied, setCopied] = useState(false);
  const [hint, setHint] = useState<string | null>(null);
  const imageFile = useRef<File | null>(null);

  // Se descarga al cargar la página porque el menú de compartir debe abrirse apenas se toca el botón.
  useEffect(() => {
    if (!imageUrl || typeof navigator.canShare !== "function" || !isMobileDevice()) return;
    let cancelled = false;
    fetch(imageUrl)
      .then((r) => (r.ok ? r.blob() : null))
      .then((blob) => {
        if (blob && !cancelled) imageFile.current = new File([blob], "articulo.jpg", { type: "image/jpeg" });
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [imageUrl]);

  const showHint = (text: string) => {
    setHint(text);
    setTimeout(() => setHint(null), 6000);
  };

  const getUrl = () => url ?? window.location.href;

  const handleShare = (getHref: (t: string, u: string) => string) => {
    window.open(getHref(title, getUrl()), "_blank", "noopener,noreferrer");
  };

  const handleCopy = async () => {
    await navigator.clipboard.writeText(getUrl());
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleAppShare = async (label: string, appHint: string) => {
    const shareUrl = getUrl();
    // Instagram solo ofrece Historia y Feed cuando recibe una imagen (con un enlace, solo Mensajes):
    // se comparte la imagen del artículo y el enlace queda copiado para el sticker de enlace.
    const file = imageFile.current;
    if (label === "Instagram" && file && isMobileDevice() && navigator.canShare?.({ files: [file] })) {
      navigator.clipboard?.writeText(shareUrl).catch(() => {});
      try {
        await navigator.share({ files: [file], title });
        showHint("El enlace quedó copiado: agrégalo en tu historia con el sticker de enlace.");
      } catch {
        // la persona cerró el menú de compartir
      }
      return;
    }
    if (typeof navigator.share === "function" && isMobileDevice()) {
      try {
        await navigator.share({ title, url: shareUrl });
      } catch {
        // la persona cerró el menú de compartir
      }
      return;
    }
    try {
      await navigator.clipboard.writeText(shareUrl);
      showHint(appHint);
    } catch {
      showHint(`Copia este enlace y pégalo en la app: ${shareUrl}`);
    }
  };

  const btnClass =
    "w-9 h-9 rounded-full border border-border flex items-center justify-center text-muted-foreground hover:text-foreground hover:border-foreground transition-colors cursor-pointer";

  return (
    <div className={cn("mt-1", className)}>
      <div className="flex flex-wrap items-center gap-2">
        {showLabel && <span className="text-xs text-muted-foreground">Compartir:</span>}
        {shareItems.map((item) => (
          <button
            key={item.label}
            type="button"
            aria-label={`Compartir en ${item.label}`}
            onClick={() => handleShare(item.getHref)}
            className={btnClass}
          >
            <Icon icon={item.icon} width={16} height={16} color={item.color} />
          </button>
        ))}
        {appItems.map((item) => (
          <button
            key={item.label}
            type="button"
            aria-label={`Compartir en ${item.label}`}
            onClick={() => handleAppShare(item.label, item.hint)}
            className={btnClass}
          >
            <Icon icon={item.icon} width={16} height={16} color={item.color} />
          </button>
        ))}
        <button
          type="button"
          aria-label="Copiar enlace"
          onClick={handleCopy}
          className={cn(btnClass, copied && "border-foreground text-foreground")}
        >
          {copied ? <Check size={13} /> : <Link2 size={13} />}
        </button>
      </div>
      {hint && (
        <p role="status" className="mt-2 text-xs text-muted-foreground">
          {hint}
        </p>
      )}
    </div>
  );
}
