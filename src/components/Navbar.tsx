import React, { useState } from 'react';
import { Menu, MessageCircle, Smartphone, X } from 'lucide-react';
import { SHOP_INFO, type PageView } from '../types/store';
import { buildWhatsAppUrl } from '../lib/imageUtils';

interface NavbarProps {
  currentView: PageView;
  onNavigate: (view: PageView, options?: { category?: string; anchor?: string; offerOnly?: boolean }) => void;
}

export function Navbar({ currentView, onNavigate }: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleNavClick = (
    view: PageView,
    options?: { category?: string; anchor?: string; offerOnly?: boolean }
  ) => {
    setMobileOpen(false);
    onNavigate(view, options);
  };

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-zinc-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4 lg:gap-8">
        {/* Zone 1: Single-line Brand Wordmark */}
        <button
          type="button"
          onClick={() => handleNavClick('home')}
          className="flex items-center gap-2.5 text-left whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded-lg py-1"
        >
          <span className="w-9 h-9 rounded-xl bg-zinc-950 text-white flex items-center justify-center shrink-0">
            <Smartphone className="w-5 h-5 text-blue-400" />
          </span>
          <span className="font-display text-lg font-extrabold tracking-tight text-zinc-950 whitespace-nowrap">
            {SHOP_INFO.shopName}
          </span>
        </button>

        {/* Zone 2: Clean Single-Line Text Navigation */}
        <nav
          aria-label="Primary Navigation"
          className="hidden lg:flex items-center gap-6 text-sm font-medium text-zinc-600"
        >
          <button
            type="button"
            onClick={() => handleNavClick('home')}
            className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors cursor-pointer ${
              currentView === 'home'
                ? 'border-blue-600 text-zinc-950 font-semibold'
                : 'border-transparent hover:text-zinc-950'
            }`}
          >
            Home
          </button>
          <button
            type="button"
            onClick={() => handleNavClick('catalogue', { category: 'All', offerOnly: false })}
            className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors cursor-pointer ${
              currentView === 'catalogue'
                ? 'border-blue-600 text-zinc-950 font-semibold'
                : 'border-transparent hover:text-zinc-950'
            }`}
          >
            All Products
          </button>
          <button
            type="button"
            onClick={() => handleNavClick('home', { anchor: 'categories-section' })}
            className="whitespace-nowrap shrink-0 py-1 border-b-2 border-transparent hover:text-zinc-950 transition-colors cursor-pointer"
          >
            Accessories
          </button>
          <button
            type="button"
            onClick={() => handleNavClick('catalogue', { category: 'All', offerOnly: true })}
            className="whitespace-nowrap shrink-0 py-1 border-b-2 border-transparent hover:text-zinc-950 transition-colors cursor-pointer"
          >
            Offers
          </button>
          <button
            type="button"
            onClick={() => handleNavClick('home', { anchor: 'about-section' })}
            className="whitespace-nowrap shrink-0 py-1 border-b-2 border-transparent hover:text-zinc-950 transition-colors cursor-pointer"
          >
            About Us
          </button>
          <button
            type="button"
            onClick={() => handleNavClick('home', { anchor: 'contact-section' })}
            className="whitespace-nowrap shrink-0 py-1 border-b-2 border-transparent hover:text-zinc-950 transition-colors cursor-pointer"
          >
            Contact
          </button>
        </nav>

        {/* Zone 3: Primary Action + Mobile Menu Trigger */}
        <div className="flex items-center gap-2 shrink-0">
          <a
            href={buildWhatsAppUrl('Hello BMZ MOBILE, I would like to enquire about mobile accessories.')}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-3.5 sm:px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
          >
            <MessageCircle className="w-4 h-4 shrink-0" />
            <span>Chat with Owner</span>
          </a>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            className="lg:hidden w-11 h-11 rounded-xl border border-zinc-200 bg-white text-zinc-900 flex items-center justify-center hover:bg-zinc-50 transition-colors cursor-pointer"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="lg:hidden border-t border-zinc-200 bg-white px-4 py-3 space-y-1">
          <button
            type="button"
            onClick={() => handleNavClick('home')}
            className="w-full text-left px-3 py-3 rounded-xl text-sm font-medium text-zinc-900 hover:bg-zinc-100 transition-colors cursor-pointer"
          >
            Home
          </button>
          <button
            type="button"
            onClick={() => handleNavClick('catalogue', { category: 'All', offerOnly: false })}
            className="w-full text-left px-3 py-3 rounded-xl text-sm font-medium text-zinc-900 hover:bg-zinc-100 transition-colors cursor-pointer"
          >
            All Products
          </button>
          <button
            type="button"
            onClick={() => handleNavClick('home', { anchor: 'categories-section' })}
            className="w-full text-left px-3 py-3 rounded-xl text-sm font-medium text-zinc-900 hover:bg-zinc-100 transition-colors cursor-pointer"
          >
            Accessories
          </button>
          <button
            type="button"
            onClick={() => handleNavClick('catalogue', { category: 'All', offerOnly: true })}
            className="w-full text-left px-3 py-3 rounded-xl text-sm font-medium text-zinc-900 hover:bg-zinc-100 transition-colors cursor-pointer"
          >
            Offers
          </button>
          <button
            type="button"
            onClick={() => handleNavClick('home', { anchor: 'about-section' })}
            className="w-full text-left px-3 py-3 rounded-xl text-sm font-medium text-zinc-900 hover:bg-zinc-100 transition-colors cursor-pointer"
          >
            About Us
          </button>
          <button
            type="button"
            onClick={() => handleNavClick('home', { anchor: 'contact-section' })}
            className="w-full text-left px-3 py-3 rounded-xl text-sm font-medium text-zinc-900 hover:bg-zinc-100 transition-colors cursor-pointer"
          >
            Contact
          </button>
        </div>
      )}
    </header>
  );
}
