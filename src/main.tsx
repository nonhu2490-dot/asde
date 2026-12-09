import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App.tsx';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import { ShopProvider } from './context/ShopContext.tsx';
import type { BeforeInstallPromptEvent } from './hooks/usePWAInstall.ts';
import './index.css';

// Capture native PWA install event before React mounts
window.addEventListener('beforeinstallprompt', (e: Event) => {
  e.preventDefault();
  window.__deferredInstallPrompt = e as BeforeInstallPromptEvent;
  window.dispatchEvent(new Event('pwa-prompt-ready'));
});

registerSW({ immediate: true });

createRoot(document.getElementById('root')!).render(
  <ErrorBoundary>
    <ShopProvider>
      <App />
    </ShopProvider>
  </ErrorBoundary>
);
