import { useEffect } from 'react';

export function useGsapChoreography(enabled: boolean) {
  useEffect(() => {
    if (!enabled) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (window.matchMedia('(max-width: 767px)').matches) return;

    let cancelled = false;
    let revertFn: (() => void) | null = null;

    const timer = window.setTimeout(() => {
      void (async () => {
        const [{ default: gsap }, { ScrollTrigger }] = await Promise.all([
          import('gsap'),
          import('gsap/ScrollTrigger'),
        ]);
        if (cancelled) return;

        gsap.registerPlugin(ScrollTrigger);
        const mm = gsap.matchMedia();

        mm.add('(min-width: 768px)', () => {
          gsap.utils.toArray<HTMLElement>('[data-gsap-reveal]').forEach((el) => {
            gsap.from(el, {
              y: 12,
              duration: 0.26,
              ease: 'power2.out',
              clearProps: 'transform',
              scrollTrigger: {
                trigger: el,
                start: 'top 96%',
                once: true,
              },
            });
          });

          gsap.utils.toArray<HTMLElement>('[data-gsap-stagger-group]').forEach((group) => {
            const items = group.querySelectorAll<HTMLElement>('[data-gsap-stagger-item]');
            if (items.length === 0) return;

            gsap.from(items, {
              y: 10,
              duration: 0.24,
              stagger: 0.035,
              ease: 'power2.out',
              clearProps: 'transform',
              scrollTrigger: {
                trigger: group,
                start: 'top 96%',
                once: true,
              },
            });
          });
        });

        revertFn = () => mm.revert();
      })();
    }, 120);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      revertFn?.();
    };
  }, [enabled]);
}
