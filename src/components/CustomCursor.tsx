import React, { useEffect, useRef, useState } from 'react';

export const CustomCursor: React.FC = () => {
  const ringRef = useRef<HTMLDivElement | null>(null);
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const finePointer = window.matchMedia('(pointer: fine)').matches;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!finePointer || reducedMotion) return;

    setEnabled(true);

    let targetX = -100;
    let targetY = -100;
    let currentX = -100;
    let currentY = -100;
    let rafId = 0;
    let hovering = false;

    const tick = () => {
      rafId = 0;
      const dx = targetX - currentX;
      const dy = targetY - currentY;
      currentX += dx * 0.3;
      currentY += dy * 0.3;

      if (ringRef.current) {
        const scale = hovering ? 1.45 : 1;
        ringRef.current.style.transform = `translate3d(${currentX}px, ${currentY}px, 0) translate(-50%, -50%) scale(${scale})`;
      }

      if (Math.abs(dx) > 0.25 || Math.abs(dy) > 0.25) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const handleMove = (e: PointerEvent) => {
      targetX = e.clientX;
      targetY = e.clientY;

      const el = ringRef.current;
      if (el) {
        el.style.opacity = '1';
        const targetEl = e.target as HTMLElement | null;
        const isInteractive = Boolean(
          targetEl?.closest('a, button, input, select, textarea, [role="button"]')
        );
        if (isInteractive !== hovering) {
          hovering = isInteractive;
          el.style.borderColor = hovering
            ? 'rgba(212, 175, 55, 0.85)'
            : 'rgba(212, 175, 55, 0.4)';
          el.style.backgroundColor = hovering ? 'rgba(212, 175, 55, 0.1)' : 'transparent';
        }
      }

      if (!rafId) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const handleLeave = () => {
      if (ringRef.current) {
        ringRef.current.style.opacity = '0';
      }
    };

    window.addEventListener('pointermove', handleMove, { passive: true });
    document.addEventListener('mouseleave', handleLeave);

    return () => {
      window.removeEventListener('pointermove', handleMove);
      document.removeEventListener('mouseleave', handleLeave);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  if (!enabled) return null;

  return (
    <div
      ref={ringRef}
      aria-hidden="true"
      style={{
        opacity: 0,
        borderColor: 'rgba(212, 175, 55, 0.4)',
      }}
      className="pointer-events-none fixed top-0 left-0 z-[90] w-7 h-7 rounded-full border transition-opacity duration-150 hidden lg:block will-change-transform"
    />
  );
};
