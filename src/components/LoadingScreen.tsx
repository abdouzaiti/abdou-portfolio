import { useGameStore } from '../stores/gameStore';
import { museumMusic } from '../utils/museumMusic';
import { soundEffects } from '../utils/soundEffects';

export function LoadingScreen() {
  const experienceState = useGameStore((s) => s.experienceState);
  const startExperience = useGameStore((s) => s.startExperience);
  const touchControlsEnabled = useGameStore((s) => s.touchControlsEnabled);
  const assetsReady = useGameStore((s) => s.assetsReady);
  const loadingProgress = useGameStore((s) => s.loadingProgress);

  if (experienceState !== 'loading') return null;

  const handleEnter = () => {
    if (!assetsReady) return;
    soundEffects.playUiChime();
    startExperience();
    museumMusic.start();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#111215] text-[#F4F5F7] px-6">
      <div className="max-w-lg w-full text-center border border-[#2A2E37] bg-[#16181D] px-8 py-12 shadow-2xl">
        <h1 className="font-serif text-4xl sm:text-5xl font-medium tracking-tight text-[#F4F5F7] mb-4">
          Abdou's Portfolio
        </h1>
        <p className="text-sm leading-relaxed text-[#B8BEC8] max-w-md mx-auto mb-9">
          Step into the basalt hallway, open the architectural doors ahead, and
          explore Abdou's interactive contemporary gallery.
        </p>

        <button
          type="button"
          disabled={!assetsReady}
          onClick={(e) => {
            e.currentTarget.blur();
            handleEnter();
          }}
          className="inline-flex items-center justify-center px-8 py-3 text-sm font-medium tracking-wide bg-[#F4F5F7] text-[#111215] hover:bg-[#EFE7DA] transition-colors cursor-pointer disabled:opacity-55 disabled:cursor-wait"
        >
          {assetsReady
            ? 'Enter Hallway'
            : `Preparing 3D Models... ${loadingProgress}%`}
        </button>

        <p className="mt-8 text-xs text-[#7D8490]">
          {touchControlsEnabled
            ? 'Bottom-left drag to walk · Drag screen to look · Tap to interact'
            : 'WASD to walk · Drag to look · Shift to run · E to interact'}
        </p>
      </div>
    </div>
  );
}
