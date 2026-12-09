import React, { useCallback, useEffect, useRef, useState } from 'react';
import { BARBERSHOP_LOGO_FALLBACK } from '../data/defaults';
import { useShop } from '../context/ShopContext';
import { ResilientImage } from './ResilientImage';

interface IntroOverlayProps {
  onComplete: () => void;
}

interface HairParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  len: number;
  angle: number;
  vAngle: number;
  alpha: number;
  color: string;
}

const TOTAL_DURATION_MS = 6150;

export const IntroOverlay: React.FC<IntroOverlayProps> = ({ onComplete }) => {
  const { shopConfig } = useShop();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const clipperRef = useRef<HTMLDivElement | null>(null);
  const promptRef = useRef<HTMLParagraphElement | null>(null);
  const logoPhaseRef = useRef<HTMLDivElement | null>(null);
  const progressBarRef = useRef<HTMLDivElement | null>(null);
  const rootRef = useRef<HTMLDivElement | null>(null);

  const completedRef = useRef(false);
  const [reducedMode, setReducedMode] = useState(false);

  const finishIntro = useCallback(() => {
    if (completedRef.current) return;
    completedRef.current = true;
    document.body.style.overflow = '';
    onComplete();
  }, [onComplete]);

  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        finishIntro();
      }
    };
    window.addEventListener('keydown', onKeyDown);

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced) {
      setReducedMode(true);
      const timer = window.setTimeout(() => {
        finishIntro();
      }, 720);
      return () => {
        window.clearTimeout(timer);
        window.removeEventListener('keydown', onKeyDown);
        document.body.style.overflow = prevOverflow;
      };
    }

    const canvas = canvasRef.current;
    if (!canvas) {
      finishIntro();
      return;
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      finishIntro();
      return;
    }

    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const width = window.innerWidth;
    const height = window.innerHeight;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Pre-render realistic dense close-up short male hair texture onto offscreen canvas in 4 fast batches (< 4ms)
    const hairPatternCanvas = document.createElement('canvas');
    hairPatternCanvas.width = canvas.width;
    hairPatternCanvas.height = canvas.height;
    const hCtx = hairPatternCanvas.getContext('2d');

    if (hCtx) {
      hCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const baseGrad = hCtx.createRadialGradient(
        width * 0.25,
        height * 0.25,
        width * 0.05,
        width * 0.55,
        height * 0.6,
        Math.max(width, height) * 0.95
      );
      baseGrad.addColorStop(0, '#1c1816');
      baseGrad.addColorStop(0.45, '#110f0e');
      baseGrad.addColorStop(1, '#060505');
      hCtx.fillStyle = baseGrad;
      hCtx.fillRect(0, 0, width, height);

      const strandBuckets = [
        { color: 'rgba(14, 12, 11, 0.92)', width: 2.0 },
        { color: 'rgba(26, 22, 19, 0.85)', width: 1.5 },
        { color: 'rgba(42, 35, 30, 0.68)', width: 1.2 },
        { color: 'rgba(74, 61, 50, 0.35)', width: 0.9 },
      ];
      const totalStrands = width < 768 ? 1600 : 2600;
      const perBucket = Math.floor(totalStrands / strandBuckets.length);

      hCtx.lineCap = 'round';
      for (let b = 0; b < strandBuckets.length; b++) {
        const bucket = strandBuckets[b];
        hCtx.strokeStyle = bucket.color;
        hCtx.lineWidth = bucket.width;
        hCtx.beginPath();
        for (let i = 0; i < perBucket; i++) {
          const x = Math.random() * width;
          const y = Math.random() * height;
          const angle = -Math.PI * 0.56 + (Math.random() - 0.5) * 0.52;
          const len = 8 + Math.random() * 14;
          hCtx.moveTo(x, y);
          hCtx.lineTo(x + Math.cos(angle) * len, y + Math.sin(angle) * len);
        }
        hCtx.stroke();
      }

      const vignette = hCtx.createRadialGradient(
        width * 0.5,
        height * 0.5,
        Math.min(width, height) * 0.2,
        width * 0.5,
        height * 0.5,
        Math.max(width, height) * 0.78
      );
      vignette.addColorStop(0, 'rgba(0,0,0,0)');
      vignette.addColorStop(1, 'rgba(0,0,0,0.68)');
      hCtx.fillStyle = vignette;
      hCtx.fillRect(0, 0, width, height);
    }

    const bladeWidth = width < 640 ? Math.min(165, width * 0.42) : Math.min(230, width * 0.26);
    const centerX = width * 0.5;
    const particles: HairParticle[] = [];
    let rafId = 0;
    const startTime = performance.now();

    const spawnParticles = (bladeY: number, count: number) => {
      for (let i = 0; i < count; i++) {
        const side = Math.random() < 0.5 ? -1 : 1;
        particles.push({
          x: centerX + (Math.random() - 0.5) * bladeWidth * 0.9,
          y: bladeY + (Math.random() - 0.5) * 8,
          vx: side * (1.8 + Math.random() * 4.5),
          vy: -(0.8 + Math.random() * 3.0),
          len: 5 + Math.random() * 9,
          angle: Math.random() * Math.PI * 2,
          vAngle: (Math.random() - 0.5) * 0.25,
          alpha: 0.9,
          color: Math.random() > 0.3 ? '#1c1816' : '#3a3029',
        });
      }
      if (particles.length > 180) {
        particles.splice(0, particles.length - 180);
      }
    };

    const easeInOutCubic = (t: number) =>
      t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

    const frame = (now: number) => {
      const elapsed = now - startTime;
      const t = Math.min(elapsed, TOTAL_DURATION_MS);

      // Update thin progress bar at bottom
      if (progressBarRef.current) {
        progressBarRef.current.style.transform = `scaleX(${Math.min(1, t / TOTAL_DURATION_MS)})`;
      }

      // 0.0s - 0.85s: Intro text visible
      if (promptRef.current) {
        let pAlpha = 0;
        if (t < 250) {
          pAlpha = t / 250;
        } else if (t < 650) {
          pAlpha = 1;
        } else if (t < 880) {
          pAlpha = 1 - (t - 650) / 230;
        }
        promptRef.current.style.opacity = String(Math.max(0, Math.min(1, pAlpha)));
      }

      // Compute clipper trajectory and cut width
      let cutTopY = height + 40;
      let revealWidth = bladeWidth;
      let canvasOpacity = 1;

      if (t >= 800 && t < 1500) {
        // 0.8s - 1.5s: Clipper slides up into start notch
        const enterP = easeInOutCubic((t - 800) / 700);
        const startY = height + 240;
        const targetY = height - 80;
        const cy = startY + (targetY - startY) * enterP;
        const vibX = Math.sin(elapsed * 0.14) * 1.4;
        if (clipperRef.current) {
          clipperRef.current.style.opacity = String(Math.min(1, enterP * 1.5));
          clipperRef.current.style.transform = `translate3d(${vibX}px, ${cy}px, 0)`;
        }
      } else if (t >= 1500 && t < 4500) {
        // 1.5s - 4.5s: Clipper rises cutting central lane & kicking particles
        const cutP = (t - 1500) / 3000;
        const easedCut = easeInOutCubic(cutP);
        cutTopY = height - easedCut * (height + 100);
        const vibX = Math.sin(elapsed * 0.18) * 1.9;
        const vibY = Math.cos(elapsed * 0.22) * 0.9;
        const zoomScale = 1 + easedCut * 0.025;

        if (rootRef.current) {
          rootRef.current.style.transform = `scale(${zoomScale.toFixed(4)})`;
        }
        if (clipperRef.current) {
          clipperRef.current.style.opacity = '1';
          clipperRef.current.style.transform = `translate3d(${vibX}px, ${cutTopY + vibY}px, 0)`;
        }
        if (cutTopY > 0 && cutTopY < height) {
          spawnParticles(cutTopY, 5);
        }
      } else if (t >= 4500 && t < 5500) {
        // 4.5s - 5.5s: Clipper clears top, shaved corridor opens horizontally to full site
        const openP = easeInOutCubic((t - 4500) / 1000);
        cutTopY = -120;
        revealWidth = bladeWidth + (width * 1.25 - bladeWidth) * openP;
        canvasOpacity = Math.max(0, 1 - openP * 0.92);

        if (clipperRef.current) {
          clipperRef.current.style.opacity = String(Math.max(0, 1 - openP * 2.5));
          clipperRef.current.style.transform = `translate3d(0px, ${-140 - openP * 160}px, 0)`;
        }
        if (rootRef.current) {
          const z = 1.025 - openP * 0.025;
          rootRef.current.style.transform = `scale(${z.toFixed(4)})`;
        }
      } else if (t >= 5500) {
        // 5.5s - 6.15s: Clean hero/logo reveal settle & exit
        cutTopY = -200;
        revealWidth = width * 1.4;
        canvasOpacity = 0;

        const outP = (t - 5500) / (TOTAL_DURATION_MS - 5500);
        if (logoPhaseRef.current) {
          const flash = outP < 0.45 ? outP / 0.45 : Math.max(0, 1 - (outP - 0.45) / 0.55);
          logoPhaseRef.current.style.opacity = String(flash);
          logoPhaseRef.current.style.transform = `scale(${(0.94 + outP * 0.08).toFixed(3)})`;
        }
        if (rootRef.current) {
          rootRef.current.style.opacity = String(Math.max(0, 1 - Math.max(0, (outP - 0.3) / 0.7)));
        }
      }

      // Render hair canvas + cut channel
      ctx.clearRect(0, 0, width, height);
      if (canvasOpacity > 0.01) {
        ctx.save();
        ctx.globalAlpha = canvasOpacity;
        ctx.drawImage(hairPatternCanvas, 0, 0, width, height);

        // Carve clean shaved path revealing actual website underneath
        if (t >= 1450) {
          ctx.globalCompositeOperation = 'destination-out';
          const leftEdge = centerX - revealWidth * 0.5;
          const topBound = Math.max(-20, cutTopY + 14);
          ctx.fillStyle = '#000';
          ctx.beginPath();
          if (typeof ctx.roundRect === 'function') {
            ctx.roundRect(leftEdge, topBound, revealWidth, height - topBound + 40, 14);
          } else {
            ctx.rect(leftEdge, topBound, revealWidth, height - topBound + 40);
          }
          ctx.fill();
        }
        ctx.restore();
      }

      // Draw soft gold contour rim on edge of shaved opening while cutting
      if (t >= 1500 && t < 5400 && canvasOpacity > 0.1) {
        const leftEdge = centerX - revealWidth * 0.5;
        const rightEdge = centerX + revealWidth * 0.5;
        const topBound = Math.max(0, cutTopY + 14);
        ctx.save();
        ctx.strokeStyle = 'rgba(212, 175, 55, 0.35)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(leftEdge, height);
        ctx.lineTo(leftEdge, topBound);
        ctx.moveTo(rightEdge, height);
        ctx.lineTo(rightEdge, topBound);
        ctx.stroke();
        ctx.restore();
      }

      // Draw & update flying hair clippings
      if (particles.length > 0) {
        ctx.save();
        for (let i = particles.length - 1; i >= 0; i--) {
          const p = particles[i];
          p.x += p.vx;
          p.y += p.vy;
          p.vy += 0.24;
          p.angle += p.vAngle;
          p.alpha -= 0.024;
          if (p.alpha <= 0 || p.y > height + 30) {
            particles.splice(i, 1);
            continue;
          }
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.angle);
          ctx.globalAlpha = Math.max(0, p.alpha);
          ctx.strokeStyle = p.color;
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(-p.len * 0.5, 0);
          ctx.lineTo(p.len * 0.5, 0);
          ctx.stroke();
          ctx.restore();
        }
        ctx.restore();
      }

      if (elapsed < TOTAL_DURATION_MS) {
        rafId = window.requestAnimationFrame(frame);
      } else {
        finishIntro();
      }
    };

    rafId = window.requestAnimationFrame(frame);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = prevOverflow;
      hairPatternCanvas.width = 0;
      hairPatternCanvas.height = 0;
      canvas.width = 0;
      canvas.height = 0;
    };
  }, [finishIntro]);

  if (reducedMode) {
    return (
      <div
        role="presentation"
        className="fixed inset-0 z-50 bg-[#0A0A0A]/95 flex items-center justify-center transition-opacity duration-500"
      >
        <ResilientImage
          src={shopConfig.logoUrl}
          fallbackSrc={BARBERSHOP_LOGO_FALLBACK}
          alt={shopConfig.shopName}
          loading="eager"
          className="w-52 sm:w-64 h-auto object-contain mix-blend-lighten"
        />
      </div>
    );
  }

  return (
    <div
      ref={rootRef}
      role="presentation"
      className="fixed inset-0 z-50 overflow-hidden select-none will-change-transform"
    >
      {/* Dynamic Hair Texture + Destination-Out Real Site Reveal Canvas */}
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full block" />

      {/* Stage 1 Micro-Caption (0.0s - 0.85s) */}
      <div className="pointer-events-none absolute inset-0 flex items-center justify-center px-4 sm:px-6">
        <p
          ref={promptRef}
          style={{ opacity: 0 }}
          className="font-display text-center text-xs sm:text-base font-bold tracking-[0.14em] sm:tracking-[0.26em] text-[#D4AF37] uppercase drop-shadow-[0_2px_12px_rgba(0,0,0,0.9)] max-w-full"
        >
          PREPARE-SE PARA UM NOVO VISUAL
        </p>
      </div>

      {/* Stage 2 & 3 Realistic Dark Brushed Metal Hair Clipper */}
      <div
        ref={clipperRef}
        style={{
          opacity: 0,
          transform: 'translate3d(0px, 120vh, 0)',
          top: 0,
          left: '50%',
          marginLeft: '-88px',
        }}
        className="pointer-events-none fixed w-[176px] sm:w-[196px] sm:-ml-[98px] will-change-transform"
      >
        <svg
          viewBox="0 0 220 340"
          className="w-full h-auto drop-shadow-[0_28px_40px_rgba(0,0,0,0.9)]"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="intro-clipper-body" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#141416" />
              <stop offset="28%" stopColor="#323238" />
              <stop offset="56%" stopColor="#1c1c20" />
              <stop offset="85%" stopColor="#3c3c42" />
              <stop offset="100%" stopColor="#0f0f11" />
            </linearGradient>
            <linearGradient id="intro-blade-steel" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#a1a1aa" />
              <stop offset="40%" stopColor="#fafafa" />
              <stop offset="70%" stopColor="#d4d4d8" />
              <stop offset="100%" stopColor="#71717a" />
            </linearGradient>
            <linearGradient id="intro-gold-accent" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#8a6b15" />
              <stop offset="50%" stopColor="#f0cf6e" />
              <stop offset="100%" stopColor="#9e7c16" />
            </linearGradient>
          </defs>

          {/* Precision T-Blade Steel Teeth */}
          {Array.from({ length: 17 }).map((_, i) => (
            <rect
              key={i}
              x={60 + i * 6}
              y="6"
              width="3"
              height="16"
              rx="1"
              fill="#f4f4f5"
            />
          ))}
          <rect x="56" y="20" width="108" height="20" rx="3" fill="url(#intro-blade-steel)" />
          <rect x="52" y="38" width="116" height="22" rx="4" fill="url(#intro-blade-steel)" />
          <circle cx="72" cy="49" r="3.4" fill="#3f3f46" />
          <circle cx="148" cy="49" r="3.4" fill="#3f3f46" />

          {/* Gold Collar */}
          <rect x="60" y="60" width="100" height="8" rx="2" fill="url(#intro-gold-accent)" />

          {/* Brushed Dark Graphite Shell */}
          <path
            d="M64 68 L156 68 L162 140 C164 184 154 252 146 306 C144 318 134 326 110 326 C86 326 76 318 74 306 C66 252 56 184 58 140 Z"
            fill="url(#intro-clipper-body)"
            stroke="#52525b"
            strokeWidth="1.5"
          />

          {/* Side Taper Lever */}
          <rect x="50" y="92" width="12" height="38" rx="4" fill="url(#intro-gold-accent)" />

          {/* Center Matte Grip & JS Mark */}
          <rect x="84" y="88" width="52" height="140" rx="14" fill="#0f0f11" stroke="#27272a" />
          <rect x="96" y="106" width="28" height="4" rx="2" fill="url(#intro-gold-accent)" />
          <text
            x="110"
            y="134"
            textAnchor="middle"
            fill="#D4AF37"
            fontSize="14"
            fontWeight="800"
            fontFamily="Outfit, sans-serif"
            letterSpacing="2"
          >
            JS
          </text>

          {/* Power Switch */}
          <rect x="97" y="162" width="26" height="42" rx="6" fill="#27272a" stroke="#52525b" />
          <rect x="100" y="166" width="20" height="17" rx="3" fill="url(#intro-gold-accent)" />
        </svg>
      </div>

      {/* Stage 5 Unboxed Free Logo Transition Accent */}
      <div
        ref={logoPhaseRef}
        style={{ opacity: 0 }}
        className="pointer-events-none absolute inset-0 flex items-center justify-center px-6"
      >
        <ResilientImage
          src={shopConfig.logoUrl}
          fallbackSrc={BARBERSHOP_LOGO_FALLBACK}
          alt={shopConfig.shopName}
          loading="eager"
          className="w-56 sm:w-72 md:w-80 h-auto object-contain mix-blend-lighten drop-shadow-[0_0_48px_rgba(212,175,55,0.28)]"
        />
      </div>

      {/* Thin bottom progress bar */}
      <div className="pointer-events-none fixed bottom-0 left-0 right-0 h-[3px] bg-black/50">
        <div
          ref={progressBarRef}
          style={{ transform: 'scaleX(0)' }}
          className="h-full w-full bg-[#D4AF37] origin-left"
        />
      </div>

      {/* Top-right Skip Button (min 44px touch target) */}
      <button
        type="button"
        onClick={finishIntro}
        className="fixed top-4 right-4 sm:top-6 sm:right-6 z-20 inline-flex items-center justify-center min-h-[44px] px-4 py-2 rounded-xl border border-white/20 bg-black/65 backdrop-blur-md text-xs font-semibold text-neutral-100 hover:border-[#D4AF37] hover:text-[#D4AF37] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37]"
      >
        Pular introdução
      </button>
    </div>
  );
};
