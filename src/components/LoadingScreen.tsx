import { useEffect, useState } from 'react';
import { requestGyroscopePermission } from '../controls/GyroscopeControls';
import { useGameStore } from '../stores/gameStore';
import { soundEffects } from '../utils/soundEffects';

export function LoadingScreen() {
  const experienceState = useGameStore((s) => s.experienceState);
  const startExperience = useGameStore((s) => s.startExperience);
  const touchControlsEnabled = useGameStore((s) => s.touchControlsEnabled);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => setReady(true), 450);
    return () => window.clearTimeout(timer);
  }, []);

  if (experienceState !== 'loading') return null;

  const handleEnter = () => {
    soundEffects.playUiChime();
    if (touchControlsEnabled) {
      void requestGyroscopePermission();
    }
    startExperience();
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
          disabled={!ready}
          onClick={handleEnter}
          className="inline-flex items-center justify-center px-8 py-3 text-sm font-medium tracking-wide bg-[#F4F5F7] text-[#111215] hover:bg-[#EFE7DA] transition-colors cursor-pointer disabled:opacity-50"
        >
          {ready ? 'Enter Hallway' : 'Preparing Gallery...'}
        </button>

        <p className="mt-8 text-xs text-[#7D8490]">
          {touchControlsEnabled
            ? 'Joystick to walk · Turn phone or drag to look · Tap Open to interact'
            : 'WASD to walk · Drag to look · Shift to run · E to interact'}
        </p>
      </div>
    </div>
  );
}
