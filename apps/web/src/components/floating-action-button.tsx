'use client';

import * as React from 'react';
import { MessageCircle, MessageSquare, Phone, Mail, Sparkles } from 'lucide-react';

export type FloatingButtonIconType =
  | 'whatsapp'
  | 'message'
  | 'phone'
  | 'mail'
  | 'sparkles'
  | 'custom';

export interface FloatingButtonConfig {
  enabled: boolean;
  icon?: FloatingButtonIconType;
  customIconUrl?: string | null;
  bgColor?: string;
  hoverColor?: string;
  iconColor?: string;
  showPulse?: boolean;
  pulseColor?: string;
  label?: string;
  url?: string;
  openInNewTab?: boolean;
  position?: 'left' | 'right';
}

export function FloatingActionButton({
  config,
}: {
  config?: FloatingButtonConfig | null;
}) {
  const [hovered, setHovered] = React.useState(false);

  if (!config?.enabled || !config?.url) return null;

  const bgColor = config.bgColor || '#128C7E';
  const hoverColor = config.hoverColor || '#075E54';
  const iconColor = config.iconColor || '#ffffff';
  const pulseColor = config.pulseColor || '#10b981';
  const label = config.label || 'Chat on WhatsApp';
  const openInNewTab = config.openInNewTab !== false;
  const isLeft = config.position === 'left';

  const renderIcon = () => {
    if (config.icon === 'custom' && config.customIconUrl) {
      return (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={config.customIconUrl}
          alt={label}
          className="h-6 w-6 object-contain group-hover:scale-110 transition-transform"
        />
      );
    }

    const iconProps = {
      className: 'h-6 w-6 group-hover:scale-110 transition-transform',
      style: { color: iconColor },
    };

    switch (config.icon) {
      case 'message':
        return <MessageSquare {...iconProps} />;
      case 'phone':
        return <Phone {...iconProps} />;
      case 'mail':
        return <Mail {...iconProps} />;
      case 'sparkles':
        return <Sparkles {...iconProps} />;
      case 'whatsapp':
      default:
        return <MessageCircle {...iconProps} />;
    }
  };

  return (
    <aside
      aria-label="Direct contact action"
      className={`fixed bottom-6 ${isLeft ? 'left-6' : 'right-6'} z-50 pointer-events-auto`}
    >
      <a
        href={config.url}
        target={openInNewTab ? '_blank' : undefined}
        rel={openInNewTab ? 'noopener noreferrer' : undefined}
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        style={{
          backgroundColor: hovered ? hoverColor : bgColor,
          color: iconColor,
          boxShadow: `0 6px 24px ${bgColor}66`,
        }}
        className="relative flex items-center justify-center h-12 w-12 sm:h-13 sm:w-13 rounded-full hover:scale-110 active:scale-95 transition-all duration-200 focus:outline-none cursor-pointer group"
        aria-label={label}
      >
        <span
          className={`pointer-events-none absolute top-1/2 -translate-y-1/2 whitespace-nowrap rounded-lg bg-neutral-900/90 backdrop-blur-sm px-3 py-1.5 text-xs font-medium text-white opacity-0 shadow-lg transition-all duration-200 group-hover:opacity-100 hidden sm:block ${
            isLeft
              ? 'left-full ml-3 group-hover:translate-x-1'
              : 'right-full mr-3 group-hover:-translate-x-1'
          }`}
        >
          {label}
        </span>

        {config.showPulse !== false && (
          <span className="absolute -top-0.5 -right-0.5 flex h-3.5 w-3.5">
            <span
              className="animate-ping absolute inline-flex h-full w-full rounded-full opacity-75"
              style={{ backgroundColor: pulseColor }}
            />
            <span
              className="relative inline-flex rounded-full h-3.5 w-3.5 border-2 border-white"
              style={{ backgroundColor: pulseColor }}
            />
          </span>
        )}

        {renderIcon()}
      </a>
    </aside>
  );
}
