import { useCallback, useEffect, useRef, useState } from 'react';
import { Hand } from 'lucide-react';
import { canPlayerMoveInState } from '../app/GameState';
import { useGameStore } from '../stores/gameStore';
import { playerInputState } from './KeyboardControls';

const JOYSTICK_RADIUS = 45;

export function MobileControls() {
  const touchControlsEnabled = useGameStore((s) => s.touchControlsEnabled);
  const experienceState = useGameStore((s) => s.experienceState);
  const activeTarget = useGameStore((s) => s.activeTarget);
  const triggerDoorOpen = useGameStore((s) => s.triggerDoorOpen);
  const triggerGardenDoorOpen = useGameStore((s) => s.triggerGardenDoorOpen);
  const openFrameInspection = useGameStore((s) => s.openFrameInspection);
  const openComicBook = useGameStore((s) => s.openComicBook);
  const openMostaTram = useGameStore((s) => s.openMostaTram);
  const handLeadingEnabled = useGameStore((s) => s.handLeadingEnabled);
  const toggleHandLeading = useGameStore((s) => s.toggleHandLeading);

  const activePointerId = useRef<number | null>(null);
  const touchOriginRef = useRef<{ x: number; y: number } | null>(null);
  const [touchPos, setTouchPos] = useState<{ x: number; y: number } | null>(null);
  const [ballOffset, setBallOffset] = useState({ x: 0, y: 0 });
  const [isRunning, setIsRunning] = useState(false);

  const resetJoystick = useCallback(() => {
    activePointerId.current = null;
    touchOriginRef.current = null;
    playerInputState.joystickX = 0;
    playerInputState.joystickY = 0;
    playerInputState.run = false;
    setTouchPos(null);
    setBallOffset({ x: 0, y: 0 });
    setIsRunning(false);
  }, []);

  const canMove = touchControlsEnabled && canPlayerMoveInState(experienceState);

  useEffect(() => {
    if (!canMove) {
      resetJoystick();
    }
    return () => {
      activePointerId.current = null;
      touchOriginRef.current = null;
      playerInputState.joystickX = 0;
      playerInputState.joystickY = 0;
      playerInputState.run = false;
    };
  }, [canMove, resetJoystick]);

  if (!canMove) {
    return null;
  }

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (activePointerId.current !== null) return;

    activePointerId.current = e.pointerId;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore synthetic events that cannot capture pointer
    }
    const origin = { x: e.clientX, y: e.clientY };
    touchOriginRef.current = origin;
    setTouchPos(origin);
    setBallOffset({ x: 0, y: 0 });
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const origin = touchOriginRef.current;
    if (activePointerId.current !== e.pointerId || !origin) return;

    let dx = e.clientX - origin.x;
    let dy = e.clientY - origin.y;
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
    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // Ignore release errors when capture is already lost
    }
    resetJoystick();
  };

  const handleInteract = () => {
    if (activeTarget?.type === 'door') {
      triggerDoorOpen();
    } else if (activeTarget?.type === 'garden-door') {
      triggerGardenDoorOpen();
    } else if (activeTarget?.id === 'floating-archives-book') {
      openComicBook();
    } else if (activeTarget?.id === 'abdou-mosta-tram') {
      openMostaTram();
    } else if (activeTarget?.type === 'photo') {
      openFrameInspection(activeTarget.id);
    }
  };

  return (
    <>
      {/* Bottom-left quarter touch area for floating movement joystick, leaving upper and right areas free for camera look drag */}
      <div
        className="fixed bottom-0 left-0 w-1/2 h-1/2 z-30 pointer-events-auto touch-none"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onLostPointerCapture={resetJoystick}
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

      {/* Right Action Cluster & Controls: Interact & Hand Lead */}
      <div className="fixed bottom-16 right-5 sm:right-8 z-30 pointer-events-auto flex flex-col items-end gap-2.5">
        {activeTarget && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              e.currentTarget.blur();
              handleInteract();
            }}
            className="flex items-center gap-2.5 px-5 py-3.5 bg-[#EFE7DA] text-[#111215] border border-[#D6C7B2] shadow-xl active:scale-95 transition-transform cursor-pointer"
          >
            <Hand className="w-4 h-4" />
            <span className="text-sm font-semibold whitespace-nowrap">
              {activeTarget.type === 'door'
                ? 'Open Door'
                : activeTarget.type === 'garden-door'
                  ? 'Open Garden'
                  : activeTarget.id === 'floating-archives-book'
                    ? 'Open Portfolio'
                    : activeTarget.id === 'abdou-mosta-tram'
                      ? 'Open Mosta Tram'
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
            e.currentTarget.blur();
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
      </div>
    </>
  );
}
