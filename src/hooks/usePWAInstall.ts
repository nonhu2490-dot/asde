import { useCallback, useEffect, useState } from 'react';

export interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

declare global {
  interface Window {
    __deferredInstallPrompt?: BeforeInstallPromptEvent | null;
  }
}

export function usePWAInstall() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(
    typeof window !== 'undefined' ? window.__deferredInstallPrompt ?? null : null
  );
  const [isInstalled, setIsInstalled] = useState(false);
  const [isIOS, setIsIOS] = useState(false);

  useEffect(() => {
    const checkStandalone = () =>
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true;

    setIsInstalled(checkStandalone());

    const ua = window.navigator.userAgent.toLowerCase();
    const isAppleMobile =
      /iphone|ipad|ipod/.test(ua) ||
      (ua.includes('macintosh') && 'ontouchend' in document);
    setIsIOS(isAppleMobile);

    if (window.__deferredInstallPrompt) {
      setDeferredPrompt(window.__deferredInstallPrompt);
    }

    const syncFromWindow = () => {
      if (window.__deferredInstallPrompt) {
        setDeferredPrompt(window.__deferredInstallPrompt);
      }
    };

    const onBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      const promptEvent = e as BeforeInstallPromptEvent;
      window.__deferredInstallPrompt = promptEvent;
      setDeferredPrompt(promptEvent);
    };

    const onAppInstalled = () => {
      window.__deferredInstallPrompt = null;
      setDeferredPrompt(null);
      setIsInstalled(true);
    };

    const standaloneMedia = window.matchMedia('(display-mode: standalone)');
    const onDisplayModeChange = (e: MediaQueryListEvent) => {
      if (e.matches) {
        setIsInstalled(true);
        setDeferredPrompt(null);
      }
    };

    window.addEventListener('beforeinstallprompt', onBeforeInstallPrompt);
    window.addEventListener('pwa-prompt-ready', syncFromWindow);
    window.addEventListener('appinstalled', onAppInstalled);
    standaloneMedia.addEventListener?.('change', onDisplayModeChange);

    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstallPrompt);
      window.removeEventListener('pwa-prompt-ready', syncFromWindow);
      window.removeEventListener('appinstalled', onAppInstalled);
      standaloneMedia.removeEventListener?.('change', onDisplayModeChange);
    };
  }, []);

  const install = useCallback(async (): Promise<'accepted' | 'dismissed' | 'unavailable'> => {
    let promptEvent = deferredPrompt || window.__deferredInstallPrompt;

    // Wait briefly in case Service Worker finished activating just before click
    if (!promptEvent) {
      promptEvent = await new Promise<BeforeInstallPromptEvent | null>((resolve) => {
        if (window.__deferredInstallPrompt) {
          resolve(window.__deferredInstallPrompt);
          return;
        }
        const timer = window.setTimeout(() => {
          window.removeEventListener('beforeinstallprompt', onPrompt);
          window.removeEventListener('pwa-prompt-ready', onReady);
          resolve(window.__deferredInstallPrompt ?? null);
        }, 400);

        const onPrompt = (e: Event) => {
          e.preventDefault();
          const ev = e as BeforeInstallPromptEvent;
          window.__deferredInstallPrompt = ev;
          setDeferredPrompt(ev);
          window.clearTimeout(timer);
          window.removeEventListener('beforeinstallprompt', onPrompt);
          window.removeEventListener('pwa-prompt-ready', onReady);
          resolve(ev);
        };
        const onReady = () => {
          if (window.__deferredInstallPrompt) {
            window.clearTimeout(timer);
            window.removeEventListener('beforeinstallprompt', onPrompt);
            window.removeEventListener('pwa-prompt-ready', onReady);
            resolve(window.__deferredInstallPrompt);
          }
        };
        window.addEventListener('beforeinstallprompt', onPrompt);
        window.addEventListener('pwa-prompt-ready', onReady);
      });
    }

    if (!promptEvent) {
      return 'unavailable';
    }

    await promptEvent.prompt();
    const { outcome } = await promptEvent.userChoice;
    window.__deferredInstallPrompt = null;
    setDeferredPrompt(null);
    if (outcome === 'accepted') {
      setIsInstalled(true);
    }
    return outcome;
  }, [deferredPrompt]);

  return {
    isInstallable: !!deferredPrompt,
    isInstalled,
    isIOS,
    install,
  };
}
