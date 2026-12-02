import React from 'react';
import { Lock, MessageCircle, Smartphone } from 'lucide-react';
import {
  PRODUCT_CATEGORIES,
  SHOP_INFO,
  type PageView,
  type StoreSettings,
} from '../types/store';
import { buildWhatsAppUrl } from '../lib/imageUtils';

interface FooterProps {
  storeSettings: StoreSettings;
  onNavigate: (
    view: PageView,
    options?: { category?: string; anchor?: string; offerOnly?: boolean }
  ) => void;
}

export function Footer({ storeSettings, onNavigate }: FooterProps) {
  return (
    <footer className="bg-zinc-950 text-zinc-300 border-t border-zinc-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-14">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 pb-10 border-b border-zinc-800">
          {/* Shop Identity */}
          <div className="md:col-span-5 space-y-4">
            <div className="flex items-center gap-2.5">
              <span className="w-9 h-9 rounded-xl bg-blue-600 text-white flex items-center justify-center shrink-0">
                <Smartphone className="w-5 h-5" />
              </span>
              <span className="font-display text-xl font-extrabold tracking-tight text-white">
                {storeSettings.shopName}
              </span>
            </div>

            <p className="text-sm text-zinc-400 leading-relaxed max-w-md">
              {SHOP_INFO.aboutDescription}
            </p>

            <div className="space-y-1 text-sm">
              <p>
                <span className="text-zinc-500">Owners: </span>
                <span className="font-semibold text-white">{storeSettings.owners}</span>
              </p>
              <p>
                <span className="text-zinc-500">WhatsApp: </span>
                <a
                  href={buildWhatsAppUrl('Hello BMZ MOBILE, I would like to enquire.')}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-blue-400 hover:text-blue-300 font-semibold tabular-nums"
                >
                  {storeSettings.whatsappNumber}
                </a>
              </p>
              <p className="pt-1 leading-relaxed">
                <span className="text-zinc-500">Address: </span>
                <span className="text-zinc-200 font-medium">
                  {storeSettings.addressPlaceholder}
                </span>
              </p>
            </div>
          </div>

          {/* Store Links */}
          <div className="md:col-span-3 space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
              Navigation
            </h3>
            <ul className="space-y-2 text-sm">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('home')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  Home
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('catalogue', { category: 'All', offerOnly: false })}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  All Products
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('home', { anchor: 'categories-section' })}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  Accessories
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('catalogue', { category: 'All', offerOnly: true })}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  Offers
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('home', { anchor: 'about-section' })}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  About Us
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('home', { anchor: 'contact-section' })}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  Contact
                </button>
              </li>
            </ul>
          </div>

          {/* Top Categories + Direct WhatsApp */}
          <div className="md:col-span-4 space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
              Popular Accessories
            </h3>
            <div className="grid grid-cols-2 gap-x-4 gap-y-2 text-xs text-zinc-400">
              {PRODUCT_CATEGORIES.slice(0, 10).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => onNavigate('catalogue', { category: cat })}
                  className="text-left hover:text-white transition-colors truncate cursor-pointer"
                >
                  {cat}
                </button>
              ))}
            </div>

            <div className="pt-3">
              <a
                href={buildWhatsAppUrl('Hello BMZ MOBILE, I need help choosing an accessory.')}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold transition-colors"
              >
                <MessageCircle className="w-4 h-4 shrink-0" />
                <span>Chat with Owner</span>
              </a>
            </div>
          </div>
        </div>

        {/* Bottom Copyright & Developer Credit */}
        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-zinc-500">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-center sm:text-left">
            <span>
              © {new Date().getFullYear()} {storeSettings.shopName}. All rights reserved.
            </span>
            <span aria-hidden="true">·</span>
            <span>Website Developed by {SHOP_INFO.developer}</span>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('admin')}
            className="inline-flex items-center gap-1.5 text-zinc-400 hover:text-white transition-colors cursor-pointer py-1 px-2 rounded-lg"
          >
            <Lock className="w-3.5 h-3.5" />
            <span>Owner Admin</span>
          </button>
        </div>
      </div>
    </footer>
  );
}
