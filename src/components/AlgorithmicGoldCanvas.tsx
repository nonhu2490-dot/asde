import React, { useEffect, useRef } from 'react';
import { useShop } from '../context/ShopContext';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  alpha: number;
  phase: number;
}

export const AlgorithmicGoldCanvas: React.FC<{ className?: string }> = ({
  className = '',
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const { theme } = useShop();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let rafId = 0;
    let width = 0;
    let height = 0;
    let cachedLeft = 0;
    let cachedTop = 0;
    let inView = true;
    const pointer = { x: -9999, y: -9999 };
    const particles: Particle[] = [];

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      cachedLeft = rect.left;
      cachedTop = rect.top;
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      width = Math.max(1, rect.width);
      height = Math.max(1, rect.height);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const targetCount = width < 768 ? 10 : 20;
      particles.length = 0;
      for (let i = 0; i < targetCount; i++) {
        particles.push({
          x: Math.random() * width,
          y: Math.random() * height,
          vx: (Math.random() - 0.5) * 0.35,
          vy: (Math.random() - 0.5) * 0.3,
          radius: 1.1 + Math.random() * 1.4,
          alpha: 0.25 + Math.random() * 0.4,
          phase: Math.random() * Math.PI * 2,
        });
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      pointer.x = e.clientX - cachedLeft;
      pointer.y = e.clientY - cachedTop;
    };

    const onPointerLeave = () => {
      pointer.x = -9999;
      pointer.y = -9999;
    };

    let obs: IntersectionObserver | null = null;
    if (typeof IntersectionObserver !== 'undefined') {
      obs = new IntersectionObserver(
        (entries) => {
          const next = entries[0]?.isIntersecting ?? true;
          if (next && !inView) {
            inView = true;
            if (!prefersReduced && width >= 768 && !rafId) {
              rafId = requestAnimationFrame(draw);
            }
          } else {
            inView = next;
          }
        },
        { threshold: 0.05 }
      );
      obs.observe(canvas);
    }

    resize();
    window.addEventListener('resize', resize, { passive: true });
    if (width >= 768 && !prefersReduced) {
      window.addEventListener('pointermove', onPointerMove, { passive: true });
      window.addEventListener('pointerleave', onPointerLeave);
    }

    let t = 0;
    let lastDraw = 0;

    const drawFrame = () => {
      ctx.clearRect(0, 0, width, height);
      t += 0.014;

      const goldRgb = theme === 'dark' ? '212, 175, 55' : '158, 124, 22';
      const maxLinkDist = 125;

      // Subtle architectural wave curves
      ctx.save();
      ctx.strokeStyle = `rgba(${goldRgb}, ${theme === 'dark' ? 0.08 : 0.09})`;
      ctx.lineWidth = 1;
      for (let line = 0; line < 3; line++) {
        ctx.beginPath();
        const baseY = height * (0.28 + line * 0.22);
        for (let x = 0; x <= width; x += 36) {
          const wave =
            Math.sin(x * 0.006 + t * (1 + line * 0.25) + line) * 16 +
            Math.cos(x * 0.012 - t) * 7;
          if (x === 0) ctx.moveTo(x, baseY + wave);
          else ctx.lineTo(x, baseY + wave);
        }
        ctx.stroke();
      }
      ctx.restore();

      const animateMotion = !prefersReduced && width >= 768;
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        if (animateMotion) {
          p.x += p.vx;
          p.y += p.vy;

          const dx = pointer.x - p.x;
          const dy = pointer.y - p.y;
          const dist = Math.hypot(dx, dy);
          if (dist < 130 && dist > 1) {
            p.x -= (dx / dist) * 0.35;
            p.y -= (dy / dist) * 0.35;
          }

          if (p.x < -10) p.x = width + 10;
          if (p.x > width + 10) p.x = -10;
          if (p.y < -10) p.y = height + 10;
          if (p.y > height + 10) p.y = -10;
        }

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${goldRgb}, ${p.alpha})`;
        ctx.fill();

        for (let j = i + 1; j < particles.length; j++) {
          const q = particles[j];
          const d = Math.hypot(p.x - q.x, p.y - q.y);
          if (d < maxLinkDist) {
            const lineAlpha = (1 - d / maxLinkDist) * (theme === 'dark' ? 0.13 : 0.1);
            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(q.x, q.y);
            ctx.strokeStyle = `rgba(${goldRgb}, ${lineAlpha})`;
            ctx.lineWidth = 0.8;
            ctx.stroke();
          }
        }
      }
    };

    const draw = (now: number) => {
      rafId = 0;
      if (!inView || document.hidden) return;
      if (now - lastDraw >= 32) {
        lastDraw = now;
        drawFrame();
      }
      rafId = requestAnimationFrame(draw);
    };

    drawFrame();
    if (!prefersReduced && width >= 768) {
      rafId = requestAnimationFrame(draw);
    }

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      obs?.disconnect();
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerleave', onPointerLeave);
    };
  }, [theme]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 w-full h-full ${className}`}
    />
  );
};
