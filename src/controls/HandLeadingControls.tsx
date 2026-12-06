import { useEffect, useRef } from 'react';
import {
  FilesetResolver,
  HandLandmarker,
  type NormalizedLandmark,
} from '@mediapipe/tasks-vision';
import { Hand, X } from 'lucide-react';
import { canPlayerMoveInState } from '../app/GameState';
import { useGameStore } from '../stores/gameStore';
import { playerInputState } from './KeyboardControls';

const HAND_CONNECTIONS: Array<[number, number]> = [
  [0, 1], [1, 2], [2, 3], [3, 4],
  [0, 5], [5, 6], [6, 7], [7, 8],
  [5, 9], [9, 10], [10, 11], [11, 12],
  [9, 13], [13, 14], [14, 15], [15, 16],
  [13, 17], [17, 18], [18, 19], [19, 20],
  [0, 17],
];

function dist2D(a: NormalizedLandmark, b: NormalizedLandmark): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

export function HandLeadingControls() {
  const handLeadingEnabled = useGameStore((s) => s.handLeadingEnabled);
  const handLeadingStatus = useGameStore((s) => s.handLeadingStatus);
  const handLeadingError = useGameStore((s) => s.handLeadingError);
  const handGestureLabel = useGameStore((s) => s.handGestureLabel);
  const setHandLeadingEnabled = useGameStore((s) => s.setHandLeadingEnabled);
  const setHandLeadingState = useGameStore((s) => s.setHandLeadingState);
  const setHandGestureLabel = useGameStore((s) => s.setHandGestureLabel);
  const experienceState = useGameStore((s) => s.experienceState);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const overlayCanvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!handLeadingEnabled) {
      playerInputState.handActive = false;
      playerInputState.handX = 0;
      playerInputState.handY = 0;
      return;
    }

    let cancelled = false;
    let rafId = 0;
    let stream: MediaStream | null = null;
    let landmarker: HandLandmarker | null = null;
    let lastInferenceTime = 0;
    let lastVideoTime = -1;
    let smoothX = 0;
    let smoothY = 0;
    let lastUiLabel = '';

    const updateUiLabel = (label: string) => {
      if (label !== lastUiLabel) {
        lastUiLabel = label;
        setHandGestureLabel(label);
      }
    };

    const drawSkeleton = (
      landmarks: NormalizedLandmark[] | null,
      isClosed: boolean,
    ) => {
      const canvas = overlayCanvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.clearRect(0, 0, canvas.width, canvas.height);
      if (!landmarks || landmarks.length < 21) return;

      const strokeColor = isClosed ? '#E07A5F' : '#FFE2B5';
      const dotColor = isClosed ? '#F4A261' : '#F7F6F2';

      ctx.strokeStyle = strokeColor;
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (const [i, j] of HAND_CONNECTIONS) {
        const a = landmarks[i];
        const b = landmarks[j];
        // Mirror X so skeleton aligns with mirrored selfie video preview
        ctx.moveTo((1 - a.x) * canvas.width, a.y * canvas.height);
        ctx.lineTo((1 - b.x) * canvas.width, b.y * canvas.height);
      }
      ctx.stroke();

      ctx.fillStyle = dotColor;
      for (const pt of landmarks) {
        ctx.beginPath();
        ctx.arc((1 - pt.x) * canvas.width, pt.y * canvas.height, 2.3, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    const evaluateHandGesture = (lm: NormalizedLandmark[]) => {
      const wrist = lm[0];
      const middleMcp = lm[9];
      const palmSize = dist2D(wrist, middleMcp);

      if (palmSize < 0.035) {
        smoothX = 0;
        smoothY = 0;
        playerInputState.handActive = false;
        playerInputState.handX = 0;
        playerInputState.handY = 0;
        updateUiLabel('Move Hand Closer');
        return { closed: false };
      }

      // Check finger extension (tips further from wrist than PIP knuckles)
      const fingerPairs: Array<[number, number]> = [
        [8, 6],   // Index
        [12, 10], // Middle
        [16, 14], // Ring
        [20, 18], // Pinky
      ];

      let extendedCount = 0;
      for (const [tipIdx, pipIdx] of fingerPairs) {
        const tipDist = dist2D(wrist, lm[tipIdx]);
        const pipDist = dist2D(wrist, lm[pipIdx]);
        if (tipDist > pipDist * 1.12) {
          extendedCount++;
        }
      }

      // Closed fist -> Stop immediately
      if (extendedCount <= 1) {
        smoothX = 0;
        smoothY = 0;
        playerInputState.handActive = true;
        playerInputState.handX = 0;
        playerInputState.handY = 0;
        updateUiLabel('Closed · Stopped');
        return { closed: true };
      }

      // Open hand -> Lead direction by turning/tilting hand left, right, up, or down
      // Mirrored selfie X: moving/tilting hand to user's left decreases mirrored X
      const mirroredWristX = 1 - wrist.x;
      const mirroredMcpX = 1 - middleMcp.x;
      const dx = mirroredMcpX - mirroredWristX;
      const dy = middleMcp.y - wrist.y;

      // Angle relative to upright (-Y): negative = left, positive = right
      const angle = Math.atan2(dx, -dy);
      const deadzone = 0.14; // ~8 deg comfortable straight-forward window

      let targetX = 0;
      let targetY = 0;

      if (Math.abs(angle) > 2.05) {
        // Hand pointed downward -> walk gently backward
        targetX = 0;
        targetY = -0.68;
        updateUiLabel('Hand Down · Back');
      } else {
        if (Math.abs(angle) > deadzone) {
          const sign = Math.sign(angle);
          targetX = clamp((Math.abs(angle) - deadzone) / 0.72, 0, 1) * sign;
        }
        // Subtle horizontal frame position assist if user slides open hand left/right
        const posBias = clamp((mirroredMcpX - 0.5) * 0.9, -0.35, 0.35);
        if (Math.abs(posBias) > 0.12 && Math.abs(targetX) < 0.2) {
          targetX = clamp(targetX + posBias, -1, 1);
        }

        // Forward speed scales smoothly; tilting sharply leans more into lateral walk
        targetY = clamp(Math.cos(angle) * 0.95, 0.15, 0.95);

        if (targetX < -0.22) {
          updateUiLabel('Turn Left');
        } else if (targetX > 0.22) {
          updateUiLabel('Turn Right');
        } else {
          updateUiLabel('Open · Walk Forward');
        }
      }

      smoothX += (targetX - smoothX) * 0.34;
      smoothY += (targetY - smoothY) * 0.34;

      playerInputState.handActive = true;
      playerInputState.handX = smoothX;
      playerInputState.handY = smoothY;

      return { closed: false };
    };

    const startTracking = async () => {
      try {
        setHandLeadingState('initializing', null);

        if (!navigator.mediaDevices?.getUserMedia) {
          throw new Error('Camera access is not supported in this browser.');
        }

        stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: 'user',
            width: { ideal: 320 },
            height: { ideal: 240 },
          },
          audio: false,
        });

        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }

        const video = videoRef.current;
        if (!video) return;
        video.srcObject = stream;
        await video.play();

        const vision = await FilesetResolver.forVisionTasks('/mediapipe/wasm');
        try {
          landmarker = await HandLandmarker.createFromOptions(vision, {
            baseOptions: {
              modelAssetPath: '/mediapipe/hand_landmarker.task',
              delegate: 'GPU',
            },
            runningMode: 'VIDEO',
            numHands: 1,
            minHandDetectionConfidence: 0.55,
            minHandPresenceConfidence: 0.55,
            minTrackingConfidence: 0.55,
          });
        } catch {
          // Graceful CPU fallback when WebGL delegate isn't available
          landmarker = await HandLandmarker.createFromOptions(vision, {
            baseOptions: {
              modelAssetPath: '/mediapipe/hand_landmarker.task',
              delegate: 'CPU',
            },
            runningMode: 'VIDEO',
            numHands: 1,
            minHandDetectionConfidence: 0.55,
            minHandPresenceConfidence: 0.55,
            minTrackingConfidence: 0.55,
          });
        }

        if (cancelled) {
          landmarker.close();
          return;
        }

        setHandLeadingState('active', null);

        const loop = (now: number) => {
          if (cancelled) return;
          rafId = requestAnimationFrame(loop);

          if (!video || video.readyState < 2 || !landmarker) return;
          if (now - lastInferenceTime < 45) return; // ~22 FPS tracking keeps 3D smooth
          if (video.currentTime === lastVideoTime) return;

          lastInferenceTime = now;
          lastVideoTime = video.currentTime;

          const state = useGameStore.getState();
          if (!canPlayerMoveInState(state.experienceState)) {
            playerInputState.handActive = false;
            playerInputState.handX = 0;
            playerInputState.handY = 0;
            return;
          }

          const result = landmarker.detectForVideo(video, now);
          const hand = result.landmarks?.[0];

          if (hand && hand.length >= 21) {
            const { closed } = evaluateHandGesture(hand);
            drawSkeleton(hand, closed);
          } else {
            smoothX *= 0.6;
            smoothY *= 0.6;
            if (Math.abs(smoothX) < 0.03 && Math.abs(smoothY) < 0.03) {
              playerInputState.handActive = false;
              playerInputState.handX = 0;
              playerInputState.handY = 0;
            } else {
              playerInputState.handX = smoothX;
              playerInputState.handY = smoothY;
            }
            drawSkeleton(null, false);
            updateUiLabel('Show Open Hand');
          }
        };

        rafId = requestAnimationFrame(loop);
      } catch (err) {
        if (cancelled) return;
        const msg =
          err instanceof Error
            ? err.message
            : 'Unable to access front camera for hand leading.';
        setHandLeadingState('error', msg);
        playerInputState.handActive = false;
      }
    };

    void startTracking();

    return () => {
      cancelled = true;
      cancelAnimationFrame(rafId);
      playerInputState.handActive = false;
      playerInputState.handX = 0;
      playerInputState.handY = 0;
      if (landmarker) {
        landmarker.close();
      }
      if (stream) {
        stream.getTracks().forEach((t) => t.stop());
      }
    };
  }, [handLeadingEnabled, setHandLeadingState, setHandGestureLabel]);

  if (!handLeadingEnabled || experienceState === 'loading') {
    return null;
  }

  return (
    <div className="fixed top-16 right-4 sm:top-5 sm:right-6 z-30 pointer-events-auto">
      <div className="w-32 bg-[#14161B]/94 border border-[#2A2E37] shadow-xl overflow-hidden">
        <div className="flex items-center justify-between px-2 py-1 border-b border-[#2A2E37] text-[10px] text-[#EFE7DA]">
          <span className="inline-flex items-center gap-1 font-medium">
            <Hand className="w-3 h-3 text-[#D6C7B2]" />
            <span>Hand Lead</span>
          </span>
          <button
            type="button"
            onClick={() => setHandLeadingEnabled(false)}
            aria-label="Disable hand leading"
            className="text-[#7D8490] hover:text-[#F4F5F7] cursor-pointer"
          >
            <X className="w-3 h-3" />
          </button>
        </div>

        {handLeadingStatus === 'error' ? (
          <div className="p-2 text-[10px] leading-snug text-[#E07A5F]">
            {handLeadingError ?? 'Camera unavailable'}
          </div>
        ) : (
          <div className="relative w-32 h-24 bg-[#0D0E12]">
            <video
              ref={videoRef}
              playsInline
              muted
              className="w-full h-full object-cover scale-x-[-1] opacity-85"
            />
            <canvas
              ref={overlayCanvasRef}
              width={160}
              height={120}
              className="absolute inset-0 w-full h-full pointer-events-none"
            />
            {handLeadingStatus === 'initializing' && (
              <div className="absolute inset-0 flex items-center justify-center bg-[#0D0E12]/80 text-[10px] text-[#B8BEC8] px-2 text-center">
                Starting camera...
              </div>
            )}
          </div>
        )}

        <div className="px-2 py-1 bg-[#111215] text-[10px] text-center text-[#B8BEC8] truncate border-t border-[#2A2E37]">
          {handLeadingStatus === 'active' ? handGestureLabel : 'Waiting...'}
        </div>
      </div>
    </div>
  );
}
