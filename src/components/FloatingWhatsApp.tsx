import React from 'react';
import { MessageCircle } from 'lucide-react';
import { buildWhatsAppUrl } from '../lib/imageUtils';

export function FloatingWhatsApp({ offsetBottom = false }: { offsetBottom?: boolean }) {
  return (
    <a
      href={buildWhatsAppUrl('Hello BMZ MOBILE, I want to enquire about mobile accessories.')}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat with BMZ MOBILE Owner on WhatsApp"
      className={`fixed right-4 sm:right-6 z-30 inline-flex items-center gap-2.5 px-4 py-3 rounded-full bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold shadow-lg shadow-blue-950/20 transition-transform duration-150 hover:scale-[1.03] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 ${
        offsetBottom ? 'bottom-20 md:bottom-6' : 'bottom-5 sm:bottom-6'
      }`}
    >
      <MessageCircle className="w-5 h-5 shrink-0" />
      <span className="hidden sm:inline whitespace-nowrap">WhatsApp Owner</span>
    </a>
  );
}
