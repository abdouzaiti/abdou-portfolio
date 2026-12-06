import { ExternalLink, X } from 'lucide-react';
import { MUSEUM_FRAME_LAYOUT } from '../data/frameLayout';
import { useGameStore } from '../stores/gameStore';

export function FrameInspectModal() {
  const experienceState = useGameStore((s) => s.experienceState);
  const inspectedFrameId = useGameStore((s) => s.inspectedFrameId);
  const closeFrameInspection = useGameStore((s) => s.closeFrameInspection);

  if (experienceState !== 'viewing-photo' || !inspectedFrameId) return null;

  const frame = MUSEUM_FRAME_LAYOUT.find((f) => f.id === inspectedFrameId);
  if (!frame) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B0C0F]/88 px-4 py-6"
      onClick={closeFrameInspection}
    >
      <div
        className="w-full max-w-3xl bg-[#16181D] border border-[#2A2E37] shadow-2xl text-[#F4F5F7] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header Bar */}
        <div className="flex items-start justify-between gap-4 px-6 py-4 border-b border-[#2A2E37]">
          <div>
            <p className="text-[11px] uppercase tracking-[0.18em] text-[#D6C7B2] mb-1">
              {frame.subtitle || 'Featured Application'}
            </p>
            <h2 className="font-serif text-2xl sm:text-3xl font-medium text-[#F4F5F7]">
              {frame.title || frame.id}
            </h2>
          </div>

          <button
            type="button"
            onClick={closeFrameInspection}
            aria-label="Close project preview"
            className="inline-flex items-center justify-center w-9 h-9 bg-[#1E2128] border border-[#2A2E37] text-[#B8BEC8] hover:text-[#F4F5F7] hover:border-[#D6C7B2] transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Screenshot Showcase */}
        {frame.imageSrc && (
          <div className="bg-[#0F1115] p-4 sm:p-6 border-b border-[#2A2E37] flex items-center justify-center">
            <img
              src={frame.imageSrc}
              alt={frame.title || 'Application screenshot'}
              className="max-h-[58vh] w-auto max-w-full object-contain border border-[#2A2E37]"
            />
          </div>
        )}

        {/* Details & Live App Link Footer */}
        <div className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="min-w-0">
            {frame.description && (
              <p className="text-sm text-[#B8BEC8] leading-relaxed mb-1">
                {frame.description}
              </p>
            )}
            {frame.appUrl && (
              <p className="text-xs text-[#7D8490] truncate">{frame.appUrl}</p>
            )}
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {frame.appUrl && (
              <a
                href={frame.appUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium bg-[#EFE7DA] text-[#111215] hover:bg-[#F4F5F7] transition-colors whitespace-nowrap"
              >
                <span>Open App</span>
                <ExternalLink className="w-4 h-4" />
              </a>
            )}
            <button
              type="button"
              onClick={closeFrameInspection}
              className="px-4 py-2.5 text-sm font-medium bg-[#1E2128] text-[#D8DCE3] border border-[#2A2E37] hover:border-[#D6C7B2] transition-colors cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
