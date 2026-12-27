import { useState, useEffect } from 'react';
import { Menu, X } from 'lucide-react';
import type { AppView } from '../types.ts';

interface NavbarProps {
  activeView: AppView;
  compareCount: number;
  onNavigate: (view: AppView) => void;
  onOpenBooking: () => void;
}

const NAV_ITEMS: { id: AppView; label: string }[] = [
  { id: 'showroom', label: 'Showroom' },
  { id: 'compare', label: 'Compare' },
  { id: 'my-bookings', label: 'My Bookings' },
  { id: 'admin', label: 'Admin Panel' },
];

export function Navbar({
  activeView,
  compareCount,
  onNavigate,
  onOpenBooking,
}: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setMobileOpen(false);
      }
    }
    if (mobileOpen) {
      window.addEventListener('keydown', handleKeyDown);
      return () => window.removeEventListener('keydown', handleKeyDown);
    }
  }, [mobileOpen]);

  function handleSelectView(view: AppView) {
    onNavigate(view);
    setMobileOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  return (
    <header className="sticky top-0 z-40 bg-[#F8F8F6]/95 backdrop-blur-sm border-b border-[#E6E6E2]">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-element Brand Wordmark */}
        <button
          type="button"
          onClick={() => handleSelectView('showroom')}
          className="font-display text-lg sm:text-xl font-semibold tracking-tight text-[#141619] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B4532A] focus-visible:ring-offset-2 focus-visible:ring-offset-[#F8F8F6]"
        >
          Meridian Motors
        </button>

        {/* Zone 2: Concise single-line text navigation links */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-[#5A6068]"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeView === item.id;
            const labelText =
              item.id === 'compare' && compareCount > 0
                ? `${item.label} (${compareCount})`
                : item.label;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectView(item.id)}
                className={`relative py-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B4532A] ${
                  isActive
                    ? 'text-[#141619]'
                    : 'text-[#5A6068] hover:text-[#141619]'
                }`}
                aria-current={isActive ? 'page' : undefined}
              >
                {labelText}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute left-0 right-0 -bottom-[1px] h-[2px] bg-[#B4532A]"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single Primary Action */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenBooking}
            className="hidden sm:inline-flex items-center justify-center px-4 py-2 text-sm font-medium bg-[#141619] text-white hover:bg-[#2A2E33] active:scale-[0.99] transition-all whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B4532A] focus-visible:ring-offset-2 focus-visible:ring-offset-[#F8F8F6]"
          >
            Book Test Drive
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="md:hidden inline-flex items-center justify-center w-11 h-11 text-[#141619] hover:bg-[#ECEBE6] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B4532A]"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Responsive Mobile Navigation Drawer */}
      {mobileOpen && (
        <div className="md:hidden border-t border-[#E6E6E2] bg-white px-4 py-4">
          <nav aria-label="Mobile navigation" className="flex flex-col divide-y divide-[#EFEFEA]">
            {NAV_ITEMS.map((item) => {
              const isActive = activeView === item.id;
              const labelText =
                item.id === 'compare' && compareCount > 0
                  ? `${item.label} (${compareCount})`
                  : item.label;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelectView(item.id)}
                  className={`py-3 text-left text-base font-medium transition-colors cursor-pointer ${
                    isActive ? 'text-[#B4532A]' : 'text-[#141619]'
                  }`}
                >
                  {labelText}
                </button>
              );
            })}
          </nav>
          <button
            type="button"
            onClick={() => {
              setMobileOpen(false);
              onOpenBooking();
            }}
            className="mt-4 w-full py-3 text-sm font-medium bg-[#141619] text-white hover:bg-[#2A2E33] transition-colors cursor-pointer"
          >
            Book Test Drive
          </button>
        </div>
      )}
    </header>
  );
}
