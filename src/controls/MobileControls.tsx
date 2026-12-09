import { useRef, useState } from 'react';
import { Compass, Footprints, Hand } from 'lucide-react';
import { canPlayerMoveInState } from '../app/GameState';
import { useGameStore } from '../stores/gameStore';
import { requestGyroscopePermission } from './GyroscopeControls';
import { playerInputState } from './KeyboardControls';

const JOYSTICK_RADIUS = 46;

export function MobileControls() {
  const touchControlsEnabled = useGameStore((s) => s.touchControlsEnabled);
  const experienceState = useGameStore((s) => s.experienceState);
  const activeTarget = useGameStore((s) => s.activeTarget);
  const triggerDoorOpen = useGameStore((s) => s.triggerDoorOpen);
  const openFrameInspection = useGameStore((s) => s.openFrameInspection);
  const openComicBook = useGameStore((s) => s.openComicBook);
  const gyroEnabled = useGameStore((s) => s.gyroEnabled);
  const setGyroEnabled = useGameStore((s) => s.setGyroEnabled);
  const handLeadingEnabled = useGameStore((s) => s.handLeadingEnabled);
  const toggleHandLeading = useGameStore((s) => s.toggleHandLeading);

  const padRef = useRef<HTMLDivElement>(null);
  const activePointerId = useRef<number | null>(null);
  const [knobOffset, setKnobOffset] = useState({ x: 0, y: 0 });
  const [isRunning, setIsRunning] = useState(false);

  if (!touchControlsEnabled || !canPlayerMoveInState(experienceState)) {
    return null;
  }

  const updateStickFromPointer = (clientX: number, clientY: number) => {
    const pad = padRef.current;
    if (!pad) return;
    const rect = pad.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;

    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);

    if (dist > JOYSTICK_RADIUS) {
      dx = (dx / dist) * JOYSTICK_RADIUS;
      dy = (dy / dist) * JOYSTICK_RADIUS;
    }

    const normX = dx / JOYSTICK_RADIUS;
    const normY = -dy / JOYSTICK_RADIUS; // +Y is forward
    const mag = Math.min(1, dist / JOYSTICK_RADIUS);

    playerInputState.joystickX = normX;
    playerInputState.joystickY = normY;
    const runningNow = mag > 0.78;
    playerInputState.run = runningNow;
    setIsRunning(runningNow);
    setKnobOffset({ x: dx, y: dy });
  };

  const resetStick = () => {
    activePointerId.current = null;
    playerInputState.joystickX = 0;
    playerInputState.joystickY = 0;
    playerInputState.run = false;
    setIsRunning(false);
    setKnobOffset({ x: 0, y: 0 });
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    if (activePointerId.current !== null) return;
    activePointerId.current = e.pointerId;
    e.currentTarget.setPointerCapture(e.pointerId);
    updateStickFromPointer(e.clientX, e.clientY);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (activePointerId.current !== e.pointerId) return;
    e.stopPropagation();
    updateStickFromPointer(e.clientX, e.clientY);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (activePointerId.current !== e.pointerId) return;
    e.stopPropagation();
    resetStick();
  };

  const handleToggleGyro = async () => {
    if (gyroEnabled) {
      setGyroEnabled(false);
    } else {
      await requestGyroscopePermission();
    }
  };

  const handleInteract = () => {
    if (activeTarget?.type === 'door') {
      triggerDoorOpen();
    } else if (activeTarget?.id === 'floating-archives-book') {
      openComicBook();
    } else if (activeTarget?.type === 'photo') {
      openFrameInspection(activeTarget.id);
    }
  };

  return (
    <div className="fixed inset-0 z-30 pointer-events-none">
      {/* Left Virtual Walking Joystick */}
      <div className="fixed bottom-16 left-5 sm:left-8 pointer-events-auto flex flex-col items-center gap-2">
        <div
          ref={padRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          role="slider"
          aria-label="Movement joystick"
          aria-valuetext={isRunning ? 'Running' : 'Walking'}
          className="relative w-28 h-28 rounded-full bg-[#14161B]/80 border border-[#D6C7B2]/55 shadow-xl touch-none flex items-center justify-center cursor-grab active:cursor-grabbing"
        >
          {/* Inner directional guide ring */}
          <div className="w-16 h-16 rounded-full border border-[#D6C7B2]/20 pointer-events-none" />

          {/* Movable thumb puck */}
          <div
            style={{
              transform: `translate(${knobOffset.x}px, ${knobOffset.y}px)`,
            }}
            className={`absolute w-12 h-12 rounded-full border shadow-md flex items-center justify-center pointer-events-none transition-colors ${
              isRunning
                ? 'bg-[#EFE7DA] border-[#F4F5F7] text-[#111215]'
                : 'bg-[#22252C] border-[#D6C7B2] text-[#EFE7DA]'
            }`}
          >
            <Footprints className="w-4 h-4" />
          </div>
        </div>
        <span className="text-[11px] tracking-wider uppercase text-[#B8BEC8]/90">
          {isRunning ? 'Running' : 'Walk'}
        </span>
      </div>

      {/* Right Action Cluster: Interact, Hand Lead & Gyroscope Toggles */}
      <div className="fixed bottom-16 right-5 sm:right-8 pointer-events-auto flex flex-col items-end gap-2.5">
        {activeTarget && (
          <button
            type="button"
            onClick={handleInteract}
            className="flex items-center gap-2.5 px-5 py-3.5 bg-[#EFE7DA] text-[#111215] border border-[#D6C7B2] shadow-xl active:scale-95 transition-transform cursor-pointer"
          >
            <Hand className="w-4 h-4" />
            <span className="text-sm font-semibold whitespace-nowrap">
              {activeTarget.type === 'door'
                ? 'Open Door'
                : activeTarget.id === 'floating-archives-book'
                  ? 'Open Folio'
                  : activeTarget.type === 'photo'
                    ? 'View Project'
                    : activeTarget.label}
            </span>
          </button>
        )}

        <button
          type="button"
          onClick={toggleHandLeading}
          aria-pressed={handLeadingEnabled}
          className={`flex items-center gap-2 px-3.5 py-2.5 text-xs font-medium border shadow-lg transition-colors cursor-pointer ${
            handLeadingEnabled
              ? 'bg-[#22252C] border-[#EFE7DA] text-[#EFE7DA]'
              : 'bg-[#14161B]/88 border-[#2A2E37] text-[#B8BEC8]'
          }`}
        >
          <Hand className="w-4 h-4" />
          <span className="whitespace-nowrap">
            {handLeadingEnabled ? 'Hand Lead On' : 'Hand Lead'}
          </span>
        </button>

        <button
          type="button"
          onClick={handleToggleGyro}
          aria-pressed={gyroEnabled}
          className={`flex items-center gap-2 px-3.5 py-2.5 text-xs font-medium border shadow-lg transition-colors cursor-pointer ${
            gyroEnabled
              ? 'bg-[#22252C] border-[#EFE7DA] text-[#EFE7DA]'
              : 'bg-[#14161B]/88 border-[#2A2E37] text-[#B8BEC8]'
          }`}
        >
          <Compass className="w-4 h-4" />
          <span className="whitespace-nowrap">
            {gyroEnabled ? 'Gyro On' : 'Gyro Off'}
          </span>
        </button>
      </div>
    </div>
  );
}
