import {
  Compass,
  Gamepad2,
  Hand,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { requestGyroscopePermission } from '../controls/GyroscopeControls';
import { useGameStore } from '../stores/gameStore';

export function PauseMenu() {
  const experienceState = useGameStore((s) => s.experienceState);
  const resumeFromPause = useGameStore((s) => s.resumeFromPause);
  const cameraSensitivity = useGameStore((s) => s.cameraSensitivity);
  const setCameraSensitivity = useGameStore((s) => s.setCameraSensitivity);
  const isMuted = useGameStore((s) => s.isMuted);
  const toggleMute = useGameStore((s) => s.toggleMute);
  const gyroEnabled = useGameStore((s) => s.gyroEnabled);
  const setGyroEnabled = useGameStore((s) => s.setGyroEnabled);
  const gyroPermissionDenied = useGameStore((s) => s.gyroPermissionDenied);
  const touchControlsEnabled = useGameStore((s) => s.touchControlsEnabled);
  const toggleTouchControls = useGameStore((s) => s.toggleTouchControls);
  const handLeadingEnabled = useGameStore((s) => s.handLeadingEnabled);
  const toggleHandLeading = useGameStore((s) => s.toggleHandLeading);
  const resetToHallway = useGameStore((s) => s.resetToHallway);

  if (experienceState !== 'paused') return null;

  const handleGyroToggle = async () => {
    if (gyroEnabled) {
      setGyroEnabled(false);
    } else {
      await requestGyroscopePermission();
    }
  };

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#0D0E12]/82 px-4">
      <div className="w-full max-w-md bg-[#16181D] border border-[#2A2E37] p-8 shadow-2xl text-[#F4F5F7]">
        <div className="mb-6 pb-4 border-b border-[#2A2E37]">
          <p className="text-xs tracking-[0.16em] text-[#D6C7B2] mb-1">
            Portfolio Paused
          </p>
          <h2 className="font-serif text-3xl font-medium">Abdou's Portfolio</h2>
        </div>

        <div className="space-y-4 mb-8">
          <div>
            <div className="flex items-center justify-between text-sm mb-2">
              <label htmlFor="cam-sensitivity" className="text-[#B8BEC8]">
                Camera Sensitivity
              </label>
              <span className="tabular-nums text-[#EFE7DA]">
                {cameraSensitivity.toFixed(1)}x
              </span>
            </div>
            <input
              id="cam-sensitivity"
              type="range"
              min={0.4}
              max={2.2}
              step={0.1}
              value={cameraSensitivity}
              onChange={(e) => setCameraSensitivity(parseFloat(e.target.value))}
              className="w-full accent-[#D6C7B2] cursor-pointer"
            />
          </div>

          <div className="flex items-center justify-between py-2 border-t border-[#2A2E37]/80">
            <div>
              <span className="text-sm text-[#B8BEC8]">Gyroscope Camera</span>
              {gyroPermissionDenied && (
                <p className="text-[11px] text-[#D6C7B2] mt-0.5">
                  Motion permission denied in browser settings
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={handleGyroToggle}
              className="inline-flex items-center gap-2 px-3.5 py-1.5 text-xs font-medium bg-[#1E2128] border border-[#2A2E37] hover:border-[#D6C7B2] transition-colors cursor-pointer"
            >
              <Compass className="w-3.5 h-3.5 text-[#D6C7B2]" />
              <span>{gyroEnabled ? 'On' : 'Off'}</span>
            </button>
          </div>

          <div className="flex items-center justify-between py-2 border-t border-[#2A2E37]/80">
            <div>
              <span className="text-sm text-[#B8BEC8]">Hand Leading</span>
              <p className="text-[11px] text-[#7D8490] mt-0.5">
                Open hand to walk, tilt to steer, close fist to stop
              </p>
            </div>
            <button
              type="button"
              onClick={toggleHandLeading}
              className="inline-flex items-center gap-2 px-3.5 py-1.5 text-xs font-medium bg-[#1E2128] border border-[#2A2E37] hover:border-[#D6C7B2] transition-colors cursor-pointer"
            >
              <Hand className="w-3.5 h-3.5 text-[#D6C7B2]" />
              <span>{handLeadingEnabled ? 'On' : 'Off'}</span>
            </button>
          </div>

          <div className="flex items-center justify-between py-2 border-t border-[#2A2E37]/80">
            <span className="text-sm text-[#B8BEC8]">Touch Joystick</span>
            <button
              type="button"
              onClick={toggleTouchControls}
              className="inline-flex items-center gap-2 px-3.5 py-1.5 text-xs font-medium bg-[#1E2128] border border-[#2A2E37] hover:border-[#D6C7B2] transition-colors cursor-pointer"
            >
              <Gamepad2 className="w-3.5 h-3.5 text-[#D6C7B2]" />
              <span>{touchControlsEnabled ? 'Visible' : 'Hidden'}</span>
            </button>
          </div>

          <div className="flex items-center justify-between py-2 border-t border-[#2A2E37]/80">
            <span className="text-sm text-[#B8BEC8]">Audio</span>
            <button
              type="button"
              onClick={toggleMute}
              className="inline-flex items-center gap-2 px-3.5 py-1.5 text-xs font-medium bg-[#1E2128] border border-[#2A2E37] hover:border-[#D6C7B2] transition-colors cursor-pointer"
            >
              {isMuted ? (
                <>
                  <VolumeX className="w-3.5 h-3.5 text-[#D6C7B2]" />
                  <span>Muted</span>
                </>
              ) : (
                <>
                  <Volume2 className="w-3.5 h-3.5 text-[#D6C7B2]" />
                  <span>Enabled</span>
                </>
              )}
            </button>
          </div>
        </div>

        <div className="flex flex-col gap-3">
          <button
            type="button"
            onClick={resumeFromPause}
            className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-medium bg-[#F4F5F7] text-[#111215] hover:bg-[#EFE7DA] transition-colors cursor-pointer"
          >
            <Play className="w-4 h-4" />
            <span>Resume Exploring</span>
          </button>

          <button
            type="button"
            onClick={resetToHallway}
            className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-medium bg-[#1E2128] text-[#D8DCE3] border border-[#2A2E37] hover:border-[#D6C7B2] transition-colors cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Return to Hallway</span>
          </button>
        </div>
      </div>
    </div>
  );
}
