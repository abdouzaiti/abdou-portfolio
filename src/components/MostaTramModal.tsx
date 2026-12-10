import { ExternalLink, X } from 'lucide-react';
import { useGameStore } from '../stores/gameStore';

const MOSTA_TRAM_URL = 'https://mosta-tram.vercel.app';

export function MostaTramModal() {
  const isMostaTramOpen = useGameStore((s) => s.isMostaTramOpen);
  const closeMostaTram = useGameStore((s) => s.closeMostaTram);

  if (!isMostaTramOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B0C0F]/88 px-3 py-4 sm:px-6 sm:py-6"
      role="dialog"
      aria-modal="true"
      aria-label="Mosta Tram Live Experience"
      onClick={closeMostaTram}
    >
      <div
        className="w-full max-w-5xl h-[86vh] flex flex-col bg-[#16181D] border border-[#2A2E37] shadow-2xl text-[#F4F5F7] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Plaque & Direct App Launch Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 border-b border-[#2A2E37] bg-[#14161B] shrink-0">
          <div className="min-w-0">
            <p className="text-[11px] uppercase tracking-[0.18em] text-[#D6C7B2]">
              Live Interactive Experience · Mostaganem
            </p>
            <h2 className="font-serif text-xl sm:text-2xl font-medium text-[#F4F5F7] truncate">
              Mosta Tram
            </h2>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <a
              href={MOSTA_TRAM_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-medium bg-[#EFE7DA] text-[#111215] hover:bg-[#F4F5F7] transition-colors whitespace-nowrap"
            >
              <span>Open App Directly</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>

            <button
              type="button"
              onClick={closeMostaTram}
              aria-label="Close live preview"
              className="inline-flex items-center justify-center w-9 h-9 bg-[#1E2128] border border-[#2A2E37] text-[#B8BEC8] hover:text-[#F4F5F7] hover:border-[#D6C7B2] transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Live Embedded Mosta Tram Experience */}
        <div className="relative flex-1 bg-[#0F1115] min-h-0">
          <iframe
            src={MOSTA_TRAM_URL}
            title="Mosta Tram Live App"
            className="w-full h-full border-0"
            allow="geolocation; accelerometer; gyroscope; fullscreen"
          />

          <a
            href={MOSTA_TRAM_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="absolute bottom-3 right-3 inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium bg-[#14161B]/92 text-[#EFE7DA] border border-[#D6C7B2]/50 hover:bg-[#EFE7DA] hover:text-[#111215] transition-colors shadow-lg"
          >
            <span>mosta-tram.vercel.app</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      </div>
    </div>
  );
}
