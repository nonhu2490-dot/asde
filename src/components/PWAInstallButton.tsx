import React, { useState } from 'react';
import { Download, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'primary' | 'secondary' | 'compact';
  className?: string;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  variant = 'secondary',
  className = '',
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);
  const [installing, setInstalling] = useState(false);

  if (isInstalled) {
    return null;
  }

  const inIframe = typeof window !== 'undefined' && window.self !== window.top;

  const baseStyles =
    variant === 'primary'
      ? 'bg-[#D4AF37] text-neutral-950 hover:bg-[#c5a02e] font-semibold shadow-sm'
      : variant === 'compact'
        ? 'border border-neutral-300 dark:border-neutral-700 text-neutral-900 dark:text-neutral-100 bg-white/80 dark:bg-transparent hover:bg-neutral-100 dark:hover:bg-neutral-900 text-xs font-semibold'
        : 'border border-neutral-300 dark:border-neutral-700 bg-white/90 dark:bg-neutral-900/80 backdrop-blur-sm text-neutral-900 dark:text-neutral-100 hover:border-[#D4AF37] font-semibold';

  // When embedded in a preview iframe without native prompt access, open standalone tab directly without intermediate modal
  if (inIframe && !isInstallable) {
    return (
      <a
        href={typeof window !== 'undefined' ? window.location.href : '/'}
        target="_blank"
        rel="noopener noreferrer"
        className={`inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 min-h-[44px] text-sm transition-all duration-150 active:scale-[0.98] whitespace-nowrap shrink-0 cursor-pointer ${baseStyles} ${className}`}
      >
        <Download className="w-4 h-4 shrink-0" />
        <span>Instalar App</span>
      </a>
    );
  }

  const handleClick = async () => {
    if (installing) return;
    setInstalling(true);
    try {
      const result = await install();
      if (result === 'accepted' || result === 'dismissed') {
        return;
      }
      if (isIOS) {
        setShowIOSGuide(true);
      } else {
        setShowIOSGuide(true);
      }
    } finally {
      setInstalling(false);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        disabled={installing}
        className={`inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 min-h-[44px] text-sm transition-all duration-150 active:scale-[0.98] whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60 ${baseStyles} ${className}`}
      >
        <Download className="w-4 h-4 shrink-0" />
        <span>{installing ? 'Instalando...' : 'Instalar App'}</span>
      </button>

      {showIOSGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
          onClick={() => setShowIOSGuide(false)}
        >
          <div
            className="w-full max-w-sm rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#121212] p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3">
                <img
                  src="/pwa-192x192.png"
                  alt="JS Barbearia"
                  className="w-12 h-12 rounded-xl object-cover border border-neutral-200 dark:border-neutral-800"
                />
                <div>
                  <h3 className="font-display text-base font-bold text-neutral-950 dark:text-neutral-50">
                    Instalar JS Barbearia
                  </h3>
                  <p className="text-xs text-neutral-500 dark:text-neutral-400">
                    {isIOS ? 'Para iPhone e iPad (Safari)' : 'Adicionar na tela inicial'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                aria-label="Fechar"
                className="p-2 rounded-lg text-neutral-500 hover:text-neutral-900 dark:hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="mt-4 space-y-3">
              <p className="text-sm text-neutral-600 dark:text-neutral-300 leading-relaxed">
                {isIOS
                  ? 'No Safari, toque no botão Compartilhar na barra inferior e escolha '
                  : 'No menu do navegador (⋮), toque em '}
                <strong className="text-neutral-950 dark:text-white">
                  Adicionar à Tela de Início / Instalar aplicativo
                </strong>
                .
              </p>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="w-full rounded-xl bg-neutral-950 dark:bg-white text-white dark:text-neutral-950 py-2.5 text-sm font-semibold hover:opacity-90 transition-opacity cursor-pointer"
              >
                Entendi
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
