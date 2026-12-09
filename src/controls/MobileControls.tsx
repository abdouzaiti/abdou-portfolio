import { useRef, useState } from 'react';
import { Compass, Hand } from 'lucide-react';
import { canPlayerMoveInState } from '../app/GameState';
import { useGameStore } from '../stores/gameStore';
import { requestGyroscopePermission } from './GyroscopeControls';
import { playerInputState } from './KeyboardControls';

const JOYSTICK_RADIUS = 45;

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

  const activePointerId = useRef<number | null>(null);
  const [touchPos, setTouchPos] = useState<{ x: number; y: number } | null>(null);
  const [ballOffset, setBallOffset] = useState({ x: 0, y: 0 });
  const [isRunning, setIsRunning] = useState(false);

  if (!touchControlsEnabled || !canPlayerMoveInState(experienceState)) {
    return null;
  }

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    // Only handle touch on the left half of the screen for movement joystick
    if (e.clientX > window.innerWidth * 0.5) return;
    if (activePointerId.current !== null) return;

    activePointerId.current = e.pointerId;
    e.currentTarget.setPointerCapture(e.pointerId);
    setTouchPos({ x: e.clientX, y: e.clientY });
    setBallOffset({ x: 0, y: 0 });
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (activePointerId.current !== e.pointerId || !touchPos) return;

    let dx = e.clientX - touchPos.x;
    let dy = e.clientY - touchPos.y;
    const dist = Math.hypot(dx, dy);

    if (dist > JOYSTICK_RADIUS) {
      dx = (dx / dist) * JOYSTICK_RADIUS;
      dy = (dy / dist) * JOYSTICK_RADIUS;
    }

    const normX = dx / JOYSTICK_RADIUS;
    const normY = -dy / JOYSTICK_RADIUS; // +Y forward
    const mag = Math.min(1, dist / JOYSTICK_RADIUS);

    playerInputState.joystickX = normX;
    playerInputState.joystickY = normY;
    const runningNow = mag > 0.75;
    playerInputState.run = runningNow;
    setIsRunning(runningNow);
    setBallOffset({ x: dx, y: dy });
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (activePointerId.current !== e.pointerId) return;
    activePointerId.current = null;
    setTouchPos(null);
    setBallOffset({ x: 0, y: 0 });
    playerInputState.joystickX = 0;
    playerInputState.joystickY = 0;
    playerInputState.run = false;
    setIsRunning(false);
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
    <>
      {/* Left-half touch area for floating movement joystick, leaving right-half free for camera look drag */}
      <div
        className="fixed top-0 bottom-0 left-0 w-1/2 z-30 pointer-events-auto touch-none"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
      >
        {/* Dynamic Floating Joystick (Skinny black circle line + small black ball) */}
        {touchPos && (
          <div
            style={{
              position: 'absolute',
              left: touchPos.x,
              top: touchPos.y,
              transform: 'translate(-50%, -50%)',
            }}
            className="pointer-events-none"
          >
            {/* Skinny black circle line */}
            <div className="w-24 h-24 rounded-full border border-black/60 bg-black/5 flex items-center justify-center">
              {/* Small black ball moving relative to touch offset */}
              <div
                style={{
                  transform: `translate(${ballOffset.x}px, ${ballOffset.y}px)`,
                }}
                className={`w-5 h-5 rounded-full bg-black shadow-md transition-transform duration-75 ${
                  isRunning ? 'scale-125 bg-neutral-900' : ''
                }`}
              />
            </div>
          </div>
        )}
      </div>

      {/* Right Action Cluster & Controls: Interact, Hand Lead & Gyroscope Toggles */}
      <div className="fixed bottom-16 right-5 sm:right-8 z-30 pointer-events-auto flex flex-col items-end gap-2.5">
        {activeTarget && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              handleInteract();
            }}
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
          onClick={(e) => {
            e.stopPropagation();
            toggleHandLeading();
          }}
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
          onClick={(e) => {
            e.stopPropagation();
            handleToggleGyro();
          }}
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
    </>
  );
}
