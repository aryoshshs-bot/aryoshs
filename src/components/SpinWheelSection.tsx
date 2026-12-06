/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Ticket,
  Sparkles,
  Volume2,
  VolumeX,
  RotateCw,
  AlertCircle,
  Trophy,
  MessageCircle,
  ArrowRight,
  CheckCircle2,
  Smartphone,
  Banknote,
  Layers,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { AppSettings } from '../types';
import { spinWheelService, normalizeSpinCode } from '../lib/spinWheelService';

interface SpinWheelSectionProps {
  settings?: AppSettings | null;
  onBackToPackages?: () => void;
  standalone?: boolean;
}

interface WheelSegment {
  id: number;
  type: 'smartphone' | 'cashback' | 'nothing';
  label: string;
  fill: string;
  stroke: string;
  textColor: string;
}

const WHEEL_SEGMENTS: WheelSegment[] = [
  {
    id: 0,
    type: 'smartphone',
    label: 'مۆبایلی زیرەک',
    fill: '#D4AF37',
    stroke: '#F5DF97',
    textColor: '#0B1D13',
  },
  {
    id: 1,
    type: 'nothing',
    label: 'هیچ',
    fill: '#11291C',
    stroke: '#244A35',
    textColor: '#D1D5DB',
  },
  {
    id: 2,
    type: 'cashback',
    label: '١٥،٠٠٠ کاشباک',
    fill: '#14532D',
    stroke: '#D4AF37',
    textColor: '#FEF3C7',
  },
  {
    id: 3,
    type: 'nothing',
    label: 'هیچ',
    fill: '#1B2A23',
    stroke: '#2C4237',
    textColor: '#D1D5DB',
  },
  {
    id: 4,
    type: 'cashback',
    label: '١٥،٠٠٠ کاشباک',
    fill: '#14532D',
    stroke: '#D4AF37',
    textColor: '#FEF3C7',
  },
  {
    id: 5,
    type: 'nothing',
    label: 'هیچ',
    fill: '#11291C',
    stroke: '#244A35',
    textColor: '#D1D5DB',
  },
];

const SEGMENT_COUNT = WHEEL_SEGMENTS.length;
const SEGMENT_ANGLE = 360 / SEGMENT_COUNT; // 60 degrees each
const CX = 200;
const CY = 200;
const RADIUS = 178;

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = (angleDeg * Math.PI) / 180;
  return {
    x: cx + r * Math.sin(rad),
    y: cy - r * Math.cos(rad),
  };
}

function describeSegmentPath(index: number): string {
  const startDeg = index * SEGMENT_ANGLE;
  const endDeg = (index + 1) * SEGMENT_ANGLE;
  const start = polarToCartesian(CX, CY, RADIUS, startDeg);
  const end = polarToCartesian(CX, CY, RADIUS, endDeg);
  return `M ${CX} ${CY} L ${start.x.toFixed(2)} ${start.y.toFixed(2)} A ${RADIUS} ${RADIUS} 0 0 1 ${end.x.toFixed(2)} ${end.y.toFixed(2)} Z`;
}

function playTickSound(audioCtx: AudioContext | null) {
  if (!audioCtx) return;
  try {
    if (audioCtx.state === 'suspended') {
      audioCtx.resume();
    }
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(920, audioCtx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(280, audioCtx.currentTime + 0.035);
    gain.gain.setValueAtTime(0.08, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.04);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + 0.045);
  } catch {
    // Ignore audio playback errors
  }
}

function playResultSound(audioCtx: AudioContext | null, isWin: boolean) {
  if (!audioCtx) return;
  try {
    if (audioCtx.state === 'suspended') {
      audioCtx.resume();
    }
    const notes = isWin ? [523.25, 659.25, 783.99, 1046.5] : [330, 261.63];
    notes.forEach((freq, i) => {
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = isWin ? 'sine' : 'triangle';
      const t = audioCtx.currentTime + i * (isWin ? 0.1 : 0.14);
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.1, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(t);
      osc.stop(t + 0.3);
    });
  } catch {
    // Ignore audio playback errors
  }
}

export default function SpinWheelSection({
  settings,
  onBackToPackages,
  standalone = false,
}: SpinWheelSectionProps) {
  const [searchParams] = useSearchParams();
  const [codeInput, setCodeInput] = useState(() => {
    const paramCode = searchParams.get('code');
    return paramCode ? normalizeSpinCode(paramCode) : '';
  });
  const [customerName, setCustomerName] = useState('');
  const [isValidating, setIsValidating] = useState(false);
  const [isSpinning, setIsSpinning] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [rotation, setRotation] = useState(30); // Resting cleanly on a neutral segment
  const [pointerTick, setPointerTick] = useState(false);
  const [spinResult, setSpinResult] = useState<{
    prize: 'cashback' | 'nothing';
    prizeLabel: string;
    code: string;
  } | null>(null);

  const rotationRef = useRef(30);
  const rafRef = useRef<number | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);

  const whatsappNumber = settings?.esimSettings?.whatsappNumber || '9647703330200';

  useEffect(() => {
    const paramCode = searchParams.get('code');
    if (paramCode) {
      setCodeInput(normalizeSpinCode(paramCode));
    }
  }, [searchParams]);

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
      }
      if (audioCtxRef.current && audioCtxRef.current.state !== 'closed') {
        audioCtxRef.current.close().catch(() => {});
      }
    };
  }, []);

  const ensureAudioContext = useCallback(() => {
    if (!soundEnabled || typeof window === 'undefined') return null;
    if (!audioCtxRef.current) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        audioCtxRef.current = new AudioCtx();
      }
    }
    return audioCtxRef.current;
  }, [soundEnabled]);

  const animateWheelToOutcome = useCallback(
    (outcome: 'cashback' | 'nothing', code: string, prizeLabel: string) => {
      // Pick one of the wheel slices matching the outcome (smartphone index 0 is never eligible)
      const matchingIndices = WHEEL_SEGMENTS.filter((seg) => seg.type === outcome).map((s) => s.id);
      const chosenIndex = matchingIndices[Math.floor(Math.random() * matchingIndices.length)];

      // Safe interior angle inside the chosen 60-degree slice (at least 14 deg away from boundaries)
      const jitter = (Math.random() - 0.5) * 28; // [-14, +14] deg
      const targetSliceAngle = chosenIndex * SEGMENT_ANGLE + SEGMENT_ANGLE / 2 + jitter;
      const desiredMod = (360 - (targetSliceAngle % 360) + 360) % 360;

      const startRotation = rotationRef.current;
      const currentMod = ((startRotation % 360) + 360) % 360;
      const deltaToTarget = (desiredMod - currentMod + 360) % 360;
      const prefersReducedMotion =
        typeof window !== 'undefined' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      const fullTurns = prefersReducedMotion ? 1 * 360 : (7 + Math.floor(Math.random() * 2)) * 360;
      const totalDelta = fullTurns + deltaToTarget;
      const durationMs = prefersReducedMotion ? 900 : 5400;
      const startTime = performance.now();

      let lastBoundary = Math.floor(startRotation / SEGMENT_ANGLE);
      const ctx = ensureAudioContext();

      setIsSpinning(true);

      const step = (now: number) => {
        const elapsed = now - startTime;
        const progress = Math.min(elapsed / durationMs, 1);
        // Smooth realistic deceleration (quartic ease-out)
        const eased = 1 - Math.pow(1 - progress, 4);
        const currentRot = startRotation + totalDelta * eased;

        rotationRef.current = currentRot;
        setRotation(currentRot);

        const currentBoundary = Math.floor(currentRot / SEGMENT_ANGLE);
        if (currentBoundary !== lastBoundary) {
          lastBoundary = currentBoundary;
          if (soundEnabled) {
            playTickSound(ctx);
          }
          setPointerTick(true);
          window.setTimeout(() => setPointerTick(false), 65);
        }

        if (progress < 1) {
          rafRef.current = requestAnimationFrame(step);
        } else {
          rafRef.current = null;
          setIsSpinning(false);
          setSpinResult({ prize: outcome, prizeLabel, code });
          if (soundEnabled) {
            playResultSound(ctx, outcome === 'cashback');
          }
        }
      };

      rafRef.current = requestAnimationFrame(step);
    },
    [ensureAudioContext, soundEnabled]
  );

  const handleSpinSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSpinning || isValidating) return;

    const clean = normalizeSpinCode(codeInput);
    if (!clean) {
      setErrorMessage('تکایە سەرەتا کۆدی بەشداربوون بنووسە');
      return;
    }

    setErrorMessage(null);
    setSpinResult(null);
    setIsValidating(true);

    // Initialize AudioContext inside user gesture
    ensureAudioContext();

    try {
      const res = await spinWheelService.redeemAndSpin(clean, customerName);
      if (!res.success || !res.prize || !res.prizeLabel || !res.code) {
        setErrorMessage(res.error || 'کۆدەکە هەڵەیە یان پێشتر بەکارهێنراوە');
        setIsValidating(false);
        return;
      }

      setIsValidating(false);
      setCodeInput('');
      animateWheelToOutcome(res.prize, res.code, res.prizeLabel);
    } catch {
      setErrorMessage('کێشەیەک ڕوویدا، تکایە دووبارە هەوڵبدەرەوە');
      setIsValidating(false);
    }
  };

  const pegs = Array.from({ length: 18 }, (_, i) => {
    const pos = polarToCartesian(CX, CY, RADIUS + 8, i * (360 / 18));
    return pos;
  });

  return (
    <div
      className="min-h-screen overflow-x-clip bg-gradient-to-b from-[#0C1F15] via-[#122E1F] to-[#0B1C13] text-white font-sans selection:bg-[#D4AF37] selection:text-[#0d2217]"
      dir="rtl"
    >
      {/* Standalone Top Header when visited directly via /spin */}
      {standalone && (
        <header className="sticky top-0 z-40 bg-[#122E1F]/95 backdrop-blur-md border-b border-[#D4AF37]/30 px-4 sm:px-8 py-3 flex items-center justify-between shadow-lg">
          <div
            className="flex items-center gap-3 cursor-pointer"
            onClick={onBackToPackages}
          >
            <img
              src="https://coachtravel-co.com/php_assets/uploads/2020/02/Coach-travel-logo-01-e1591777144725.png"
              alt="لوگۆی کۆچ تراڤڵ"
              className="h-9 sm:h-11 w-auto object-contain"
              referrerPolicy="no-referrer"
            />
            <div className="flex flex-col border-r border-[#D4AF37]/40 pr-3">
              <span className="text-base sm:text-lg font-extrabold text-white leading-tight">
                کۆچ تراڤڵ
              </span>
              <span className="text-[9px] text-[#D4AF37] font-bold tracking-widest uppercase">
                COACH TRAVEL CO.
              </span>
            </div>
          </div>

          {onBackToPackages && (
            <button
              type="button"
              onClick={onBackToPackages}
              className="min-h-[40px] px-4 py-2 bg-[#1B402B] hover:bg-[#D4AF37] hover:text-[#0d2217] text-[#F5DF97] border border-[#D4AF37]/40 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
            >
              <span>گەڕانەوە بۆ ماڵپەڕ</span>
              <ArrowRight size={14} />
            </button>
          )}
        </header>
      )}

      <div
        className={`max-w-6xl mx-auto px-4 sm:px-6 lg:px-10 ${
          standalone ? 'pt-8 pb-16 sm:pt-12 sm:pb-24' : 'pt-32 pb-16 sm:pt-36 lg:pt-28 lg:pb-24'
        }`}
      >
        {/* Top Heading Row */}
        <div className="flex flex-col items-center text-center mb-8 sm:mb-12">
          <div className="flex items-center gap-2 text-xs font-bold text-[#F5DF97] mb-3">
            <Sparkles size={14} className="text-[#D4AF37]" />
            <span>چەرخی بەختی کۆچ تراڤڵ</span>
          </div>

          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black tracking-tight text-white leading-tight [text-wrap:balance] max-w-2xl">
            چەرخی بەخت بسووڕێنە و خەڵات ببەرەوە
          </h1>

          <p className="mt-3 text-sm sm:text-base text-emerald-100/80 max-w-xl leading-relaxed">
            کۆدی تایبەتی بەشداربوونەکەت بنووسە بۆ سووڕاندنی چەرخەکە و تاقیکردنەوەی بەختت لە خەڵاتەکانی کۆچ تراڤڵ.
          </p>

          <div className="mt-4 flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSoundEnabled((v) => !v)}
              className="min-h-[40px] px-3.5 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-[#D4AF37]/25 text-xs font-bold text-emerald-100 flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
            >
              {soundEnabled ? (
                <>
                  <Volume2 size={15} className="text-[#D4AF37]" />
                  <span>دەنگ کراوەیە</span>
                </>
              ) : (
                <>
                  <VolumeX size={15} className="text-emerald-200/60" />
                  <span>دەنگ بێدەنگە</span>
                </>
              )}
            </button>

            {!standalone && onBackToPackages && (
              <button
                type="button"
                onClick={onBackToPackages}
                className="min-h-[40px] px-3.5 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/15 text-xs font-bold text-emerald-100 flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
              >
                <Layers size={14} className="text-[#D4AF37]" />
                <span>گەڕانەوە بۆ پاکێجەکان</span>
              </button>
            )}
          </div>
        </div>

        {/* Main 2-Column Arena: Wheel + Code Entry Panel */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
          {/* Wheel Showcase Column */}
          <div className="lg:col-span-7 flex flex-col items-center justify-center">
            <div className="relative w-full max-w-[340px] sm:max-w-[430px] aspect-square flex items-center justify-center">
              {/* Warm ambient halo behind wheel */}
              <div
                aria-hidden="true"
                className="absolute inset-6 rounded-full bg-[#D4AF37]/15 blur-3xl pointer-events-none"
              />

              {/* Stationary Gold Pointer at 12 o'clock */}
              <div
                className="absolute -top-2 sm:-top-3 left-1/2 -translate-x-1/2 z-30 pointer-events-none"
                style={{
                  transform: `translateX(-50%) rotate(${pointerTick ? '-14deg' : '0deg'})`,
                  transformOrigin: '50% 10px',
                  transition: 'transform 65ms cubic-bezier(0.16, 1, 0.3, 1)',
                }}
              >
                <svg
                  width="44"
                  height="54"
                  viewBox="0 0 44 54"
                  fill="none"
                  className="drop-shadow-[0_6px_12px_rgba(0,0,0,0.65)]"
                >
                  <path
                    d="M22 52L4 18C2.5 15 4.2 6 22 6C39.8 6 41.5 15 40 18L22 52Z"
                    fill="url(#pointerGold)"
                    stroke="#0B1D13"
                    strokeWidth="2.5"
                  />
                  <circle cx="22" cy="17" r="5" fill="#0B1D13" stroke="#FEF3C7" strokeWidth="1.5" />
                  <defs>
                    <linearGradient id="pointerGold" x1="22" y1="6" x2="22" y2="52" gradientUnits="userSpaceOnUse">
                      <stop stopColor="#FEF3C7" />
                      <stop offset="0.45" stopColor="#D4AF37" />
                      <stop offset="1" stopColor="#9A7214" />
                    </linearGradient>
                  </defs>
                </svg>
              </div>

              {/* Rotating Wheel SVG */}
              <div
                className="w-full h-full will-change-transform"
                style={{
                  transform: `rotate(${rotation}deg)`,
                }}
              >
                <svg
                  viewBox="0 0 400 400"
                  className="w-full h-full drop-shadow-[0_24px_48px_rgba(0,0,0,0.55)]"
                  role="img"
                  aria-label="چەرخی بەختی کۆچ تراڤڵ"
                >
                  <defs>
                    <linearGradient id="outerRimGold" x1="0" y1="0" x2="400" y2="400" gradientUnits="userSpaceOnUse">
                      <stop offset="0%" stopColor="#FEF3C7" />
                      <stop offset="35%" stopColor="#D4AF37" />
                      <stop offset="70%" stopColor="#9A7214" />
                      <stop offset="100%" stopColor="#F5DF97" />
                    </linearGradient>
                    <linearGradient id="smartphoneSlice" x1="200" y1="22" x2="360" y2="200" gradientUnits="userSpaceOnUse">
                      <stop offset="0%" stopColor="#FEF08A" />
                      <stop offset="50%" stopColor="#D4AF37" />
                      <stop offset="100%" stopColor="#B4861C" />
                    </linearGradient>
                    <radialGradient id="hubBg" cx="50%" cy="40%" r="60%">
                      <stop offset="0%" stopColor="#1B402B" />
                      <stop offset="100%" stopColor="#091710" />
                    </radialGradient>
                  </defs>

                  {/* Outer Metallic Gold Frame */}
                  <circle cx={CX} cy={CY} r="196" fill="url(#outerRimGold)" />
                  <circle cx={CX} cy={CY} r="184" fill="#0B1D13" />

                  {/* Rim Peg Studs */}
                  {pegs.map((pos, idx) => (
                    <circle
                      key={idx}
                      cx={pos.x}
                      cy={pos.y}
                      r="3.2"
                      fill="#FEF3C7"
                      stroke="#78530A"
                      strokeWidth="1"
                    />
                  ))}

                  {/* 6 Wheel Segments */}
                  {WHEEL_SEGMENTS.map((seg, idx) => {
                    const centerAngle = idx * SEGMENT_ANGLE + SEGMENT_ANGLE / 2;
                    const labelPos = polarToCartesian(CX, CY, RADIUS * 0.66, centerAngle);
                    const iconPos = polarToCartesian(CX, CY, RADIUS * 0.43, centerAngle);

                    return (
                      <g key={seg.id}>
                        <path
                          d={describeSegmentPath(idx)}
                          fill={seg.type === 'smartphone' ? 'url(#smartphoneSlice)' : seg.fill}
                          stroke="#D4AF37"
                          strokeOpacity="0.45"
                          strokeWidth="1.5"
                        />

                        {/* Subtle inner radial highlight line */}
                        <g transform={`translate(${labelPos.x}, ${labelPos.y}) rotate(${centerAngle})`}>
                          <text
                            x="0"
                            y="0"
                            textAnchor="middle"
                            dominantBaseline="central"
                            fill={seg.textColor}
                            fontSize={seg.type === 'nothing' ? '18' : '15'}
                            fontWeight="800"
                            style={{ fontFamily: 'var(--font-sans)' }}
                          >
                            {seg.label}
                          </text>
                        </g>

                        {/* Minimal geometric symbol inside slice */}
                        <g transform={`translate(${iconPos.x}, ${iconPos.y}) rotate(${centerAngle})`}>
                          {seg.type === 'smartphone' && (
                            <rect
                              x="-6.5"
                              y="-10"
                              width="13"
                              height="20"
                              rx="2.5"
                              fill="none"
                              stroke="#0B1D13"
                              strokeWidth="2"
                            />
                          )}
                          {seg.type === 'cashback' && (
                            <g>
                              <rect
                                x="-10"
                                y="-6.5"
                                width="20"
                                height="13"
                                rx="2"
                                fill="none"
                                stroke="#FDE68A"
                                strokeWidth="1.8"
                              />
                              <circle cx="0" cy="0" r="2.6" fill="#FDE68A" />
                            </g>
                          )}
                          {seg.type === 'nothing' && (
                            <line
                              x1="-7"
                              y1="0"
                              x2="7"
                              y2="0"
                              stroke="#6B7280"
                              strokeWidth="2.2"
                              strokeLinecap="round"
                            />
                          )}
                        </g>
                      </g>
                    );
                  })}

                  {/* Center Hub Medallion */}
                  <circle cx={CX} cy={CY} r="44" fill="url(#outerRimGold)" />
                  <circle cx={CX} cy={CY} r="39" fill="url(#hubBg)" stroke="#FEF3C7" strokeOpacity="0.4" strokeWidth="1" />
                </svg>

                {/* Coach Travel Logo centered inside the hub */}
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                  <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-full flex items-center justify-center p-2">
                    <img
                      src="https://coachtravel-co.com/php_assets/uploads/2020/02/Coach-travel-logo-01-e1591777144725.png"
                      alt="Coach Travel"
                      className="w-full h-full object-contain filter drop-shadow"
                      referrerPolicy="no-referrer"
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Code Verification & Result Panel Column */}
          <div className="lg:col-span-5 flex flex-col gap-5">
            {/* Code Entry Card */}
            <div className="bg-[#153524] border border-[#D4AF37]/35 rounded-2xl p-6 sm:p-7 shadow-2xl">
              <div className="flex items-center gap-2.5 mb-2">
                <Ticket size={20} className="text-[#D4AF37] shrink-0" />
                <h2 className="text-lg sm:text-xl font-black text-white">
                  کۆدی بەشداربوون بنووسە
                </h2>
              </div>
              <p className="text-xs text-emerald-100/75 leading-relaxed mb-5">
                بۆ سووڕاندنی چەرخی بەخت پێویستت بە کۆدی فەرمی هەیە کە لەلایەن کۆچ تراڤڵەوە پێتدەدرێت. هەر کۆدێک بۆ یەک جار بەکاردێت.
              </p>

              <form onSubmit={handleSpinSubmit} className="space-y-4">
                <div>
                  <label
                    htmlFor="spin-code-input"
                    className="block text-xs font-bold text-[#F5DF97] mb-1.5"
                  >
                    کۆدی چەرخی بەخت *
                  </label>
                  <input
                    id="spin-code-input"
                    type="text"
                    dir="ltr"
                    value={codeInput}
                    onChange={(e) => {
                      setCodeInput(e.target.value.toUpperCase());
                      if (errorMessage) setErrorMessage(null);
                    }}
                    disabled={isSpinning || isValidating}
                    placeholder="CT-XXXXXX"
                    autoComplete="off"
                    className="w-full min-h-[48px] bg-[#0C1F15] border border-[#D4AF37]/40 focus:border-[#D4AF37] rounded-xl px-4 py-3 text-center text-base font-mono font-bold tracking-widest text-white placeholder:text-emerald-100/30 focus:outline-none focus:ring-2 focus:ring-[#D4AF37]/25 transition-all disabled:opacity-60"
                  />
                </div>

                <div>
                  <label
                    htmlFor="spin-name-input"
                    className="block text-xs font-bold text-emerald-100/80 mb-1.5"
                  >
                    ناوی تەواو (ئارەزوومەندانە)
                  </label>
                  <input
                    id="spin-name-input"
                    type="text"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    disabled={isSpinning || isValidating}
                    placeholder="ناوی خۆت بنووسە..."
                    maxLength={100}
                    className="w-full min-h-[46px] bg-[#0C1F15] border border-white/15 focus:border-[#D4AF37]/70 rounded-xl px-4 py-2.5 text-sm font-semibold text-white placeholder:text-emerald-100/35 focus:outline-none transition-all disabled:opacity-60"
                  />
                </div>

                <AnimatePresence>
                  {errorMessage && (
                    <motion.div
                      initial={{ opacity: 0, y: -4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4 }}
                      className="flex items-start gap-2.5 p-3.5 rounded-xl bg-rose-950/60 border border-rose-500/40 text-rose-200 text-xs font-bold leading-relaxed"
                    >
                      <AlertCircle size={16} className="text-rose-400 shrink-0 mt-0.5" />
                      <span>{errorMessage}</span>
                    </motion.div>
                  )}
                </AnimatePresence>

                <button
                  type="submit"
                  disabled={isSpinning || isValidating || !codeInput.trim()}
                  className="w-full min-h-[52px] px-6 py-3.5 rounded-xl bg-gradient-to-r from-[#E5C158] via-[#D4AF37] to-[#B28B23] hover:from-[#F5DF97] hover:to-[#CBA135] text-[#0B1D13] font-black text-base shadow-[0_12px_28px_-6px_rgba(212,175,55,0.45)] active:scale-[0.98] transition-all flex items-center justify-center gap-2.5 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap"
                >
                  <RotateCw
                    size={19}
                    className={isSpinning || isValidating ? 'animate-spin' : ''}
                  />
                  <span>
                    {isValidating
                      ? 'پشکنینی کۆد...'
                      : isSpinning
                      ? 'چەرخەکە دەسووڕێت...'
                      : 'بیسووڕێنە'}
                  </span>
                </button>
              </form>
            </div>

            {/* Result Card */}
            <AnimatePresence mode="wait">
              {spinResult && (
                <motion.div
                  key={spinResult.code}
                  initial={{ opacity: 0, y: 12, scale: 0.97 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 8 }}
                  transition={{ duration: 0.2 }}
                  className={`rounded-2xl p-6 border shadow-xl ${
                    spinResult.prize === 'cashback'
                      ? 'bg-gradient-to-br from-[#1B4D32] to-[#122E1F] border-[#D4AF37]'
                      : 'bg-[#10261B] border-white/15'
                  }`}
                >
                  {spinResult.prize === 'cashback' ? (
                    <div className="text-center space-y-4">
                      <div className="w-14 h-14 mx-auto rounded-2xl bg-[#D4AF37]/20 border border-[#D4AF37]/50 flex items-center justify-center text-[#F5DF97]">
                        <Trophy size={28} />
                      </div>
                      <div>
                        <div className="text-xs font-bold text-[#D4AF37] mb-1">
                          پیرۆزە! خەڵاتت بردەوە
                        </div>
                        <h3 className="text-2xl font-black text-white">
                          {spinResult.prizeLabel}
                        </h3>
                        <p className="text-xs text-emerald-100/80 mt-2 leading-relaxed">
                          کۆدی براوەکەت (<span dir="ltr" className="font-mono font-bold text-[#F5DF97]">{spinResult.code}</span>) بنێرە بۆ واتسئەپی کۆچ تراڤڵ بۆ وەرگرتنی خەڵاتەکەت.
                        </p>
                      </div>

                      <a
                        href={`https://wa.me/${whatsappNumber.replace(/\D/g, '')}?text=${encodeURIComponent(
                          `سڵاو کۆچ تراڤڵ، لە چەرخی بەختدا خەڵاتی (${spinResult.prizeLabel})م بردەوە بە کۆدی: ${spinResult.code}`
                        )}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="w-full min-h-[46px] px-5 py-3 rounded-xl bg-[#25D366] hover:bg-[#1EBE5D] text-white font-black text-sm flex items-center justify-center gap-2 shadow-lg transition-colors whitespace-nowrap"
                      >
                        <MessageCircle size={17} />
                        <span>وەرگرتنی خەڵات لە واتسئەپ</span>
                      </a>
                    </div>
                  ) : (
                    <div className="text-center space-y-3">
                      <div className="text-xs font-bold text-emerald-200/60">
                        ئەنجامی سووڕاندن
                      </div>
                      <h3 className="text-2xl font-black text-white">هیچ</h3>
                      <p className="text-xs sm:text-sm text-emerald-100/75 leading-relaxed">
                        ئەمجارە بەخت یاوەرت نەبوو! هیوای بەختێکی باشتر بۆ جاری داهاتوو.
                      </p>
                      <div className="pt-1 text-[11px] text-emerald-200/50 font-mono" dir="ltr">
                        {spinResult.code}
                      </div>
                    </div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>

            {/* Clean Prizes Legend (no odds/chances shown) */}
            <div className="bg-[#0F261A]/90 border border-white/10 rounded-2xl p-5">
              <div className="text-xs font-extrabold text-[#F5DF97] mb-3.5">
                خەڵاتەکانی ناو چەرخەکە
              </div>
              <div className="divide-y divide-white/10 text-sm">
                <div className="py-2.5 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 font-bold text-white">
                    <Smartphone size={17} className="text-[#D4AF37] shrink-0" />
                    <span>مۆبایلی زیرەک</span>
                  </div>
                  <CheckCircle2 size={15} className="text-[#D4AF37]/70 shrink-0" />
                </div>
                <div className="py-2.5 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 font-bold text-white">
                    <Banknote size={17} className="text-emerald-400 shrink-0" />
                    <span>١٥،٠٠٠ کاشباک</span>
                  </div>
                  <CheckCircle2 size={15} className="text-emerald-400/70 shrink-0" />
                </div>
                <div className="pt-2.5 flex items-center justify-between gap-3 text-emerald-100/65">
                  <span className="font-semibold">هیچ</span>
                  <span className="text-xs">بەختێکی تر</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
