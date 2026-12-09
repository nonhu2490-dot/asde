import React from 'react';
import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div className="fixed bottom-4 left-4 right-20 sm:right-auto z-50 flex items-center gap-2 rounded-xl border border-amber-300 dark:border-amber-500/30 bg-amber-50/95 dark:bg-amber-950/90 text-amber-950 dark:text-amber-100 px-3.5 py-2 text-xs font-medium shadow-lg backdrop-blur-md max-w-[calc(100vw-5.5rem)]">
      <WifiOff className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
      <span className="truncate">Modo offline — exibindo dados em cache</span>
    </div>
  );
};
