import { useGameStore } from '../stores/gameStore';

export function InteractionPrompt() {
  const activeTarget = useGameStore((s) => s.activeTarget);
  const experienceState = useGameStore((s) => s.experienceState);
  const touchControlsEnabled = useGameStore((s) => s.touchControlsEnabled);
  const triggerDoorOpen = useGameStore((s) => s.triggerDoorOpen);
  const triggerGardenDoorOpen = useGameStore((s) => s.triggerGardenDoorOpen);
  const openFrameInspection = useGameStore((s) => s.openFrameInspection);
  const openComicBook = useGameStore((s) => s.openComicBook);
  const openMostaTram = useGameStore((s) => s.openMostaTram);

  if (!activeTarget || touchControlsEnabled) return null;
  if (
    experienceState !== 'hallway' &&
    experienceState !== 'exploring' &&
    experienceState !== 'museum-intro'
  ) {
    return null;
  }

  const handleActivate = () => {
    if (activeTarget.type === 'door') {
      triggerDoorOpen();
    } else if (activeTarget.type === 'garden-door') {
      triggerGardenDoorOpen();
    } else if (activeTarget.id === 'floating-archives-book') {
      openComicBook();
    } else if (activeTarget.id === 'abdou-mosta-tram') {
      openMostaTram();
    } else if (activeTarget.type === 'photo') {
      openFrameInspection(activeTarget.id);
    }
  };

  return (
    <div className="fixed bottom-24 left-1/2 -translate-x-1/2 z-30 pointer-events-auto">
      <button
        type="button"
        onClick={(e) => {
          e.currentTarget.blur();
          handleActivate();
        }}
        className="flex items-center gap-3 px-5 py-2.5 bg-[#14161B]/95 border border-[#D6C7B2]/60 text-[#F4F5F7] shadow-lg hover:bg-[#1E2128] transition-colors cursor-pointer"
      >
        <span className="inline-flex items-center justify-center w-6 h-6 text-xs font-semibold bg-[#EFE7DA] text-[#111215]">
          E
        </span>
        <span className="text-sm font-medium tracking-wide whitespace-nowrap">
          {activeTarget.label}
        </span>
      </button>
    </div>
  );
}
