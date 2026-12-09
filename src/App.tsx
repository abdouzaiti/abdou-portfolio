import { useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Compass,
  Hand,
  Pause,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { SceneManager } from './app/SceneManager';
import { FrameInspectModal } from './components/FrameInspectModal';
import { InkwellScrollComic } from './components/InkwellScrollComic';
import { InteractionPrompt } from './components/InteractionPrompt';
import { LoadingScreen } from './components/LoadingScreen';
import { PauseMenu } from './components/PauseMenu';
import { requestGyroscopePermission } from './controls/GyroscopeControls';
import { HandLeadingControls } from './controls/HandLeadingControls';
import { MobileControls } from './controls/MobileControls';
import { useGameStore } from './stores/gameStore';

export default function App() {
  const experienceState = useGameStore((s) => s.experienceState);
  const isComicBookOpen = useGameStore((s) => s.isComicBookOpen);
  const closeComicBook = useGameStore((s) => s.closeComicBook);
  const currentZone = useGameStore((s) => s.currentZone);
  const doorState = useGameStore((s) => s.doorState);
  const isMuted = useGameStore((s) => s.isMuted);
  const toggleMute = useGameStore((s) => s.toggleMute);
  const togglePause = useGameStore((s) => s.togglePause);
  const gyroEnabled = useGameStore((s) => s.gyroEnabled);
  const setGyroEnabled = useGameStore((s) => s.setGyroEnabled);
  const handLeadingEnabled = useGameStore((s) => s.handLeadingEnabled);
  const toggleHandLeading = useGameStore((s) => s.toggleHandLeading);
  const touchControlsEnabled = useGameStore((s) => s.touchControlsEnabled);
  const [hudExpanded, setHudExpanded] = useState(true);

  const showHud = experienceState !== 'loading';

  const zoneTitle =
    currentZone === 'hallway'
      ? doorState === 'open'
        ? 'Entrance Threshold'
        : 'Entrance Hallway'
      : 'Main Gallery';

  const handleToggleGyro = async () => {
    if (gyroEnabled) {
      setGyroEnabled(false);
    } else {
      await requestGyroscopePermission();
    }
  };

  return (
    <main className="relative w-screen h-screen overflow-hidden bg-[#111215]">
      <SceneManager />

      {showHud && (
        <>
          {/* Minimal Top-Left Gallery Plaque */}
          <div className="fixed top-4 left-4 sm:top-5 sm:left-6 z-20 pointer-events-none">
            <div className="flex items-center gap-3 text-xs tracking-wide text-[#F4F5F7] bg-[#14161B]/90 border border-[#2A2E37] px-3.5 py-2">
              <span className="font-serif text-base font-medium text-[#EFE7DA]">
                Abdou's Portfolio
              </span>
              <span className="text-[#6E7480]" aria-hidden="true">
                ·
              </span>
              <span className="text-[#B8BEC8]">{zoneTitle}</span>
            </div>
          </div>

          {/* Mobile Top-Right Compact Menu & Sound Trigger (keeps bottom clear for joystick) */}
          {touchControlsEnabled ? (
            <div className="fixed top-4 right-4 z-20 flex items-center gap-2">
              <button
                type="button"
                onClick={toggleMute}
                aria-label={isMuted ? 'Unmute audio' : 'Mute audio'}
                className="inline-flex items-center justify-center w-10 h-10 bg-[#14161B]/90 border border-[#2A2E37] text-[#EFE7DA] cursor-pointer"
              >
                {isMuted ? (
                  <VolumeX className="w-4 h-4" />
                ) : (
                  <Volume2 className="w-4 h-4" />
                )}
              </button>
              <button
                type="button"
                onClick={togglePause}
                aria-label="Pause menu"
                className="inline-flex items-center justify-center w-10 h-10 bg-[#14161B]/90 border border-[#2A2E37] text-[#EFE7DA] cursor-pointer"
              >
                <Pause className="w-4 h-4" />
              </button>
            </div>
          ) : (
            /* Collapsible Desktop Bottom Control Dock */
            <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center">
              <button
                type="button"
                onClick={() => setHudExpanded((v) => !v)}
                className="inline-flex items-center gap-1.5 px-3 py-1 text-[11px] text-[#B8BEC8] bg-[#14161B]/92 border border-b-0 border-[#2A2E37] hover:text-[#EFE7DA] transition-colors cursor-pointer"
              >
                {hudExpanded ? (
                  <>
                    <ChevronDown className="w-3 h-3" />
                    <span>Hide Controls</span>
                  </>
                ) : (
                  <>
                    <ChevronUp className="w-3 h-3" />
                    <span>Show Controls</span>
                  </>
                )}
              </button>

              {hudExpanded && (
                <div className="flex items-center gap-4 px-5 py-2 bg-[#14161B]/94 border border-[#2A2E37] text-xs text-[#B8BEC8] shadow-xl">
                  <span className="whitespace-nowrap">
                    WASD Walk · Shift Run · Drag Look · E Interact
                  </span>
                  <span className="text-[#2A2E37]" aria-hidden="true">
                    |
                  </span>
                  <button
                    type="button"
                    onClick={toggleHandLeading}
                    className="inline-flex items-center gap-1.5 text-[#F4F5F7] hover:text-[#EFE7DA] transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Hand className="w-3.5 h-3.5 text-[#D6C7B2]" />
                    <span>{handLeadingEnabled ? 'Hand On' : 'Hand Lead'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleToggleGyro}
                    className="inline-flex items-center gap-1.5 text-[#F4F5F7] hover:text-[#EFE7DA] transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Compass className="w-3.5 h-3.5 text-[#D6C7B2]" />
                    <span>{gyroEnabled ? 'Gyro On' : 'Gyro'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={toggleMute}
                    aria-label={isMuted ? 'Unmute audio' : 'Mute audio'}
                    className="inline-flex items-center gap-1.5 text-[#F4F5F7] hover:text-[#EFE7DA] transition-colors cursor-pointer whitespace-nowrap"
                  >
                    {isMuted ? (
                      <VolumeX className="w-3.5 h-3.5 text-[#D6C7B2]" />
                    ) : (
                      <Volume2 className="w-3.5 h-3.5 text-[#D6C7B2]" />
                    )}
                    <span>{isMuted ? 'Muted' : 'Sound'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={togglePause}
                    aria-label="Pause menu"
                    className="inline-flex items-center gap-1.5 text-[#F4F5F7] hover:text-[#EFE7DA] transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Pause className="w-3.5 h-3.5 text-[#D6C7B2]" />
                    <span>Menu</span>
                  </button>
                </div>
              )}
            </div>
          )}
        </>
      )}

      <HandLeadingControls />
      <MobileControls />
      <InteractionPrompt />
      <FrameInspectModal />

      {/* Interactive Inkwell Folio / Comic Book Modal Overlay */}
      {isComicBookOpen && (
        <div
          className="fixed inset-0 z-50 bg-[#111215]"
          role="dialog"
          aria-modal="true"
          aria-label="Abderrahmane's Archival Folio"
        >
          <InkwellScrollComic
            name="Abderrahmane"
            onClose={closeComicBook}
            cta={{
              label: 'Return to Gallery',
              onClick: closeComicBook,
            }}
          />
        </div>
      )}

      <PauseMenu />
      <LoadingScreen />
    </main>
  );
}
