/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { lazy, Suspense, useCallback, useEffect, useState, type ComponentType } from 'react';
import { AdminPanel } from './components/AdminPanel';
import { BookingSection } from './components/BookingSection';
import { CustomCursor } from './components/CustomCursor';
import { FloatingWhatsApp } from './components/FloatingWhatsApp';
import { Header } from './components/Header';
import { HeroSection } from './components/HeroSection';
import { IntroOverlay } from './components/IntroOverlay';
import { OfflineIndicator } from './components/OfflineIndicator';
import { ScrollProgressLine } from './components/ScrollProgressLine';
import { ServicesSection } from './components/ServicesSection';
import { useGsapChoreography } from './hooks/useGsapChoreography';

function lazyWithRetry<T extends ComponentType<any>>(
  factory: () => Promise<{ default: T }>
) {
  return lazy(async () => {
    const retryDelays = [250, 700];
    let lastError: unknown;
    for (let attempt = 0; attempt <= retryDelays.length; attempt++) {
      try {
        const mod = await factory();
        if (typeof window !== 'undefined') {
          sessionStorage.removeItem('js_chunk_reload_attempted');
        }
        return mod;
      } catch (err) {
        lastError = err;
        if (attempt < retryDelays.length) {
          await new Promise((resolve) => setTimeout(resolve, retryDelays[attempt]));
        }
      }
    }

    if (typeof window !== 'undefined' && !sessionStorage.getItem('js_chunk_reload_attempted')) {
      sessionStorage.setItem('js_chunk_reload_attempted', '1');
      window.location.reload();
    }
    throw lastError;
  });
}

const CatalogSections = lazyWithRetry(() =>
  import('./components/CatalogSections').then((mod) => ({ default: mod.CatalogSections }))
);
const FaqSection = lazyWithRetry(() =>
  import('./components/FaqSection').then((mod) => ({ default: mod.FaqSection }))
);
const Footer = lazyWithRetry(() =>
  import('./components/Footer').then((mod) => ({ default: mod.Footer }))
);

function shouldShowIntroOnEntry(): boolean {
  if (typeof window === 'undefined') return false;
  return !window.location.pathname.startsWith('/admin');
}

export default function App() {
  const [isAdminRoute, setIsAdminRoute] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return window.location.pathname.startsWith('/admin');
  });
  const [showIntro, setShowIntro] = useState<boolean>(shouldShowIntroOnEntry);
  const [preselectedServiceId, setPreselectedServiceId] = useState<string | null>(null);
  const [preselectedProId, setPreselectedProId] = useState<string | null>(null);

  const handleIntroComplete = useCallback(() => {
    setShowIntro(false);
  }, []);

  useGsapChoreography(!showIntro && !isAdminRoute);

  useEffect(() => {
    const onPopState = () => {
      setIsAdminRoute(window.location.pathname.startsWith('/admin'));
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigateTo = (path: string) => {
    window.history.pushState({}, '', path);
    setIsAdminRoute(path.startsWith('/admin'));
    if (path.startsWith('/admin')) {
      setShowIntro(false);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (isAdminRoute) {
    return (
      <>
        <AdminPanel onExitAdmin={() => navigateTo('/')} />
        <OfflineIndicator />
      </>
    );
  }

  return (
    <div className="min-h-screen w-full overflow-x-clip bg-white dark:bg-[#0A0A0A] text-neutral-950 dark:text-neutral-50 flex flex-col">
      {showIntro && <IntroOverlay onComplete={handleIntroComplete} />}
      <CustomCursor />
      <ScrollProgressLine />
      <Header onOpenAdmin={() => navigateTo('/admin')} />
      <main className="flex-1 w-full min-w-0">
        <HeroSection />
        <ServicesSection onSelectService={(id) => setPreselectedServiceId(id)} />
        <BookingSection
          preselectedServiceId={preselectedServiceId}
          preselectedProId={preselectedProId}
        />
        <Suspense fallback={null}>
          <CatalogSections onSelectProfessional={(id) => setPreselectedProId(id)} />
          <FaqSection />
        </Suspense>
      </main>
      <Suspense fallback={null}>
        <Footer onOpenAdmin={() => navigateTo('/admin')} />
      </Suspense>
      <FloatingWhatsApp />
      <OfflineIndicator />
    </div>
  );
}
