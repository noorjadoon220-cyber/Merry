import type { AppView } from '../types.ts';

interface FooterProps {
  onNavigate: (view: AppView) => void;
  onOpenBooking: () => void;
}

export function Footer({ onNavigate, onOpenBooking }: FooterProps) {
  function navigate(view: AppView) {
    onNavigate(view);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  return (
    <footer className="border-t border-[#E6E6E2] bg-white mt-auto">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <p className="font-display text-base font-semibold tracking-tight text-[#141619]">
            Meridian Motors
          </p>
          <p className="text-xs text-[#7A8088] mt-1">
            © 2026 Meridian Motors. Fictional sample showroom catalog for demonstration only.
          </p>
        </div>

        <nav aria-label="Footer navigation" className="flex flex-wrap items-center gap-6 text-xs font-medium text-[#5A6068]">
          <button
            type="button"
            onClick={() => navigate('showroom')}
            className="hover:text-[#141619] transition-colors cursor-pointer"
          >
            Showroom
          </button>
          <button
            type="button"
            onClick={() => navigate('compare')}
            className="hover:text-[#141619] transition-colors cursor-pointer"
          >
            Compare Models
          </button>
          <button
            type="button"
            onClick={() => navigate('my-bookings')}
            className="hover:text-[#141619] transition-colors cursor-pointer"
          >
            My Bookings
          </button>
          <button
            type="button"
            onClick={() => navigate('admin')}
            className="hover:text-[#141619] transition-colors cursor-pointer"
          >
            Admin Panel
          </button>
          <button
            type="button"
            onClick={onOpenBooking}
            className="text-[#141619] underline underline-offset-4 hover:text-[#B4532A] transition-colors cursor-pointer"
          >
            Book Test Drive
          </button>
        </nav>
      </div>
    </footer>
  );
}
