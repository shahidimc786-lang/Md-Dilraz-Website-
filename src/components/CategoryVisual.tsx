import React, { useState } from 'react';
import { GENERATED_IMAGES } from '../data/starterData';

const CATEGORY_VISUAL_MAP: Record<string, string> = {
  'Mobile charging cables': GENERATED_IMAGES.chargerCable,
  'USB Type-C cables': GENERATED_IMAGES.chargerCable,
  'Micro USB cables': 'svg:micro-usb-cable',
  'Lightning cables': 'svg:lightning-cable',
  'Mobile chargers and adapters': GENERATED_IMAGES.chargerCable,
  'Fast chargers': GENERATED_IMAGES.chargerCable,
  'Wireless chargers': GENERATED_IMAGES.powerBank,
  'Wired earphones': 'svg:wired-earphones',
  'Wireless earbuds and TWS': GENERATED_IMAGES.twsEarbuds,
  'Bluetooth neckbands': 'svg:neckband',
  'Bluetooth speakers': GENERATED_IMAGES.speakerStandCar,
  'Power banks': GENERATED_IMAGES.powerBank,
  'Mobile covers and back covers': GENERATED_IMAGES.caseGlass,
  'Tempered glass and screen protectors': GENERATED_IMAGES.caseGlass,
  'Mobile stands and holders': GENERATED_IMAGES.speakerStandCar,
  'OTG adapters': 'svg:otg-adapter',
  'Memory cards': 'svg:memory-card',
  'USB drives': 'svg:usb-drive',
  'Car chargers': GENERATED_IMAGES.speakerStandCar,
  'Smartwatch accessories': 'svg:smartwatch',
};

export function getVisualForCategory(category: string): string {
  return CATEGORY_VISUAL_MAP[category] || GENERATED_IMAGES.hero;
}

function TechnicalVectorArt({ kind, label }: { kind: string; label: string }) {
  const renderIcon = () => {
    switch (kind) {
      case 'svg:lightning-cable':
      case 'svg:micro-usb-cable':
        return (
          <svg viewBox="0 0 160 120" className="w-36 h-28" fill="none" aria-hidden="true">
            <rect x="26" y="42" width="38" height="36" rx="8" fill="#18181B" />
            <rect x="64" y="50" width="22" height="20" rx="3" fill="#CBD5E1" stroke="#64748B" strokeWidth="2" />
            {kind === 'svg:lightning-cable' ? (
              <g>
                <rect x="69" y="55" width="3" height="10" rx="1" fill="#2563EB" />
                <rect x="74" y="55" width="3" height="10" rx="1" fill="#2563EB" />
                <rect x="79" y="55" width="3" height="10" rx="1" fill="#2563EB" />
              </g>
            ) : (
              <rect x="70" y="56" width="10" height="8" rx="1.5" fill="#2563EB" />
            )}
            <path
              d="M26 60H12C8 60 8 88 32 88H124C144 88 148 64 134 52C122 42 104 48 104 60"
              stroke="#18181B"
              strokeWidth="6"
              strokeLinecap="round"
            />
            <rect x="94" y="54" width="20" height="12" rx="4" fill="#2563EB" />
          </svg>
        );
      case 'svg:neckband':
        return (
          <svg viewBox="0 0 160 120" className="w-36 h-28" fill="none" aria-hidden="true">
            <path
              d="M44 28C28 42 26 76 48 88C68 99 92 99 112 88C134 76 132 42 116 28"
              stroke="#18181B"
              strokeWidth="9"
              strokeLinecap="round"
            />
            <rect x="34" y="64" width="16" height="28" rx="6" fill="#2563EB" />
            <rect x="110" y="64" width="16" height="28" rx="6" fill="#18181B" />
            <circle cx="58" cy="40" r="8" fill="#18181B" />
            <circle cx="102" cy="40" r="8" fill="#18181B" />
            <circle cx="58" cy="40" r="3" fill="#60A5FA" />
            <circle cx="102" cy="40" r="3" fill="#60A5FA" />
          </svg>
        );
      case 'svg:wired-earphones':
        return (
          <svg viewBox="0 0 160 120" className="w-36 h-28" fill="none" aria-hidden="true">
            <circle cx="56" cy="36" r="11" fill="#18181B" />
            <rect x="52" y="47" width="8" height="18" rx="4" fill="#2563EB" />
            <circle cx="104" cy="36" r="11" fill="#18181B" />
            <rect x="100" y="47" width="8" height="18" rx="4" fill="#2563EB" />
            <path d="M56 65C56 80 80 80 80 92M104 65C104 80 80 80 80 92V104" stroke="#3F3F46" strokeWidth="4" strokeLinecap="round" />
            <rect x="76" y="100" width="8" height="12" rx="2" fill="#94A3B8" />
          </svg>
        );
      case 'svg:otg-adapter':
        return (
          <svg viewBox="0 0 160 120" className="w-36 h-28" fill="none" aria-hidden="true">
            <rect x="44" y="42" width="52" height="36" rx="6" fill="#18181B" />
            <rect x="96" y="50" width="24" height="20" rx="5" fill="#CBD5E1" stroke="#475569" strokeWidth="2" />
            <rect x="30" y="48" width="14" height="24" rx="2" fill="#94A3B8" />
            <rect x="56" y="54" width="24" height="12" rx="2" fill="#2563EB" />
          </svg>
        );
      case 'svg:memory-card':
        return (
          <svg viewBox="0 0 160 120" className="w-36 h-28" fill="none" aria-hidden="true">
            <path
              d="M52 24H108V96H48V42L56 34V24H52Z"
              fill="#18181B"
              stroke="#09090B"
              strokeWidth="2"
            />
            <rect x="56" y="46" width="44" height="36" rx="3" fill="#2563EB" />
            <rect x="64" y="54" width="28" height="5" rx="1.5" fill="#FFFFFF" />
            <rect x="64" y="64" width="18" height="4" rx="1.5" fill="#DBEAFE" />
          </svg>
        );
      case 'svg:usb-drive':
        return (
          <svg viewBox="0 0 160 120" className="w-36 h-28" fill="none" aria-hidden="true">
            <rect x="34" y="44" width="68" height="32" rx="7" fill="#18181B" />
            <rect x="102" y="49" width="26" height="22" rx="3" fill="#CBD5E1" stroke="#475569" strokeWidth="2" />
            <rect x="110" y="54" width="5" height="4" fill="#475569" />
            <rect x="110" y="62" width="5" height="4" fill="#475569" />
            <circle cx="48" cy="60" r="6" fill="#2563EB" />
          </svg>
        );
      case 'svg:smartwatch':
      default:
        return (
          <svg viewBox="0 0 160 120" className="w-36 h-28" fill="none" aria-hidden="true">
            <rect x="64" y="14" width="32" height="24" rx="5" fill="#2563EB" />
            <rect x="64" y="82" width="32" height="24" rx="5" fill="#2563EB" />
            <rect x="54" y="34" width="52" height="52" rx="12" fill="#18181B" />
            <rect x="60" y="40" width="40" height="40" rx="8" fill="#09090B" stroke="#3F3F46" strokeWidth="1.5" />
            <path d="M80 50V60L87 65" stroke="#60A5FA" strokeWidth="3" strokeLinecap="round" />
          </svg>
        );
    }
  };

  return (
    <div className="w-full h-full bg-gradient-to-br from-zinc-100 via-slate-50 to-blue-50/60 flex flex-col items-center justify-center p-4 select-none">
      {renderIcon()}
      <span className="mt-2 text-[11px] font-medium tracking-wide text-zinc-500 text-center line-clamp-1">
        {label}
      </span>
    </div>
  );
}

interface ProductVisualProps {
  src?: string;
  alt: string;
  category: string;
  className?: string;
}

export function ProductVisual({ src, alt, category, className = '' }: ProductVisualProps) {
  const [failed, setFailed] = useState(false);
  const resolvedSrc = src || getVisualForCategory(category);

  if (resolvedSrc.startsWith('svg:')) {
    return (
      <div className={`w-full h-full overflow-hidden ${className}`}>
        <TechnicalVectorArt kind={resolvedSrc} label={category} />
      </div>
    );
  }

  if (failed) {
    return (
      <div className={`w-full h-full overflow-hidden ${className}`}>
        <TechnicalVectorArt kind={getVisualForCategory(category)} label={alt || category} />
      </div>
    );
  }

  return (
    <img
      src={resolvedSrc}
      alt={alt}
      referrerPolicy="no-referrer"
      loading="lazy"
      onError={() => setFailed(true)}
      className={`w-full h-full object-cover ${className}`}
    />
  );
}
