import React, { useEffect, useRef } from 'react';

interface ClipperShowcase3DProps {
  className?: string;
}

export const ClipperShowcase3D: React.FC<ClipperShowcase3DProps> = ({ className = '' }) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const tiltRef = useRef<HTMLDivElement | null>(null);
  const rafRef = useRef<number>(0);

  useEffect(() => {
    const el = containerRef.current;
    const tiltEl = tiltRef.current;
    if (!el || !tiltEl || typeof IntersectionObserver === 'undefined') return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (window.matchMedia('(max-width: 767px)').matches) return;

    let inView = false;
    let rafId = 0;
    let lastTick = 0;
    const start = performance.now();

    const animate = (now: number) => {
      rafId = 0;
      if (!inView || document.hidden) return;
      if (now - lastTick >= 32) {
        lastTick = now;
        const elapsed = (now - start) / 1000;
        const rx = 5 + Math.sin(elapsed * 0.9) * 3;
        const ry = Math.sin(elapsed * 0.7) * 12;
        tiltEl.style.transform = `perspective(950px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg)`;
      }
      rafId = requestAnimationFrame(animate);
    };

    const obs = new IntersectionObserver(
      (entries) => {
        const next = entries[0]?.isIntersecting ?? false;
        inView = next;
        if (next && !rafId) {
          rafId = requestAnimationFrame(animate);
        }
      },
      { threshold: 0.1 }
    );
    obs.observe(el);

    return () => {
      obs.disconnect();
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, []);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const tiltEl = tiltRef.current;
    if (!tiltEl) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (!window.matchMedia('(pointer: fine)').matches) return;

    const target = e.currentTarget;
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    const clientX = e.clientX;
    const clientY = e.clientY;
    rafRef.current = requestAnimationFrame(() => {
      const rect = target.getBoundingClientRect();
      const px = (clientX - rect.left) / rect.width - 0.5;
      const py = (clientY - rect.top) / rect.height - 0.5;
      tiltEl.style.transform = `perspective(950px) rotateX(${(-py * 18).toFixed(2)}deg) rotateY(${(px * 26).toFixed(2)}deg)`;
    });
  };

  const resetRotation = () => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    if (tiltRef.current) {
      tiltRef.current.style.transform = 'perspective(950px) rotateX(6deg) rotateY(-12deg)';
    }
  };

  return (
    <div
      ref={containerRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={resetRotation}
      className={`relative w-full max-w-full min-w-0 flex items-center justify-center rounded-3xl border border-neutral-200 dark:border-neutral-800 bg-gradient-to-b from-neutral-100 via-white to-neutral-200/75 dark:from-[#171717] dark:via-[#101010] dark:to-[#080808] overflow-hidden p-5 sm:p-8 min-h-[240px] sm:min-h-[280px] select-none transition-colors duration-200 ${className}`}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_30%,rgba(212,175,55,0.16),transparent_62%)] dark:bg-[radial-gradient(circle_at_50%_30%,rgba(212,175,55,0.22),transparent_62%)]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-neutral-200/75 dark:from-black/70 to-transparent"
      />

      <div
        ref={tiltRef}
        style={{ transform: 'perspective(950px) rotateX(6deg) rotateY(-12deg)' }}
        className="relative transition-transform duration-150 ease-out will-change-transform flex flex-col items-center"
      >
        <svg
          viewBox="0 0 220 340"
          className="w-40 sm:w-48 h-auto drop-shadow-[0_24px_34px_rgba(0,0,0,0.85)]"
          role="img"
          aria-label="Ilustração detalhada de máquina profissional de cortar cabelo em aço e metal escovado"
        >
          <defs>
            <linearGradient id="clipper-body-grad" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#141414" />
              <stop offset="28%" stopColor="#2c2c30" />
              <stop offset="55%" stopColor="#1d1d20" />
              <stop offset="85%" stopColor="#35353a" />
              <stop offset="100%" stopColor="#111111" />
            </linearGradient>
            <linearGradient id="steel-blade-grad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#9ca3af" />
              <stop offset="35%" stopColor="#f3f4f6" />
              <stop offset="65%" stopColor="#d1d5db" />
              <stop offset="100%" stopColor="#6b7280" />
            </linearGradient>
            <linearGradient id="gold-trim-grad" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#8a6b15" />
              <stop offset="45%" stopColor="#e8c766" />
              <stop offset="100%" stopColor="#9e7c16" />
            </linearGradient>
          </defs>

          <rect x="64" y="20" width="92" height="18" rx="3" fill="url(#steel-blade-grad)" />
          {Array.from({ length: 15 }).map((_, i) => (
            <rect key={i} x={68 + i * 6} y="10" width="3" height="14" rx="1" fill="#e5e7eb" />
          ))}

          <rect x="60" y="36" width="100" height="22" rx="4" fill="url(#steel-blade-grad)" />
          <circle cx="76" cy="47" r="3.2" fill="#374151" />
          <circle cx="144" cy="47" r="3.2" fill="#374151" />

          <rect x="64" y="58" width="92" height="8" rx="2" fill="url(#gold-trim-grad)" />

          <path
            d="M66 66 L154 66 L160 138 C162 178 152 248 144 300 C142 312 132 320 110 320 C88 320 78 312 76 300 C68 248 58 178 60 138 Z"
            fill="url(#clipper-body-grad)"
            stroke="#3f3f46"
            strokeWidth="1.5"
          />

          <rect x="52" y="88" width="12" height="36" rx="4" fill="url(#gold-trim-grad)" />
          <circle cx="58" cy="96" r="2.5" fill="#18181b" />

          <rect
            x="84"
            y="84"
            width="52"
            height="136"
            rx="14"
            fill="#111113"
            stroke="#27272a"
            strokeWidth="1.2"
          />

          <rect x="96" y="102" width="28" height="4" rx="2" fill="url(#gold-trim-grad)" />
          <text
            x="110"
            y="128"
            textAnchor="middle"
            fill="#D4AF37"
            fontSize="13"
            fontWeight="800"
            fontFamily="Outfit, sans-serif"
            letterSpacing="2"
          >
            JS
          </text>

          <rect x="97" y="156" width="26" height="40" rx="6" fill="#27272a" stroke="#52525b" />
          <rect x="100" y="160" width="20" height="16" rx="3" fill="url(#gold-trim-grad)" />

          {Array.from({ length: 6 }).map((_, idx) => (
            <line
              key={idx}
              x1="88"
              x2="132"
              y1={236 + idx * 8}
              y2={236 + idx * 8}
              stroke="#27272a"
              strokeWidth="2"
              strokeLinecap="round"
            />
          ))}

          <rect x="86" y="314" width="48" height="5" rx="2.5" fill="url(#gold-trim-grad)" />
        </svg>

        <p className="mt-4 text-xs font-medium text-neutral-600 dark:text-neutral-400 text-center">
          Precisão em lâmina de aço · Controle e acabamento na régua
        </p>
      </div>
    </div>
  );
};
