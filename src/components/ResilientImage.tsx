import React, { useEffect, useState } from 'react';
import { Scissors } from 'lucide-react';
import {
  BARBERSHOP_LOGO_FALLBACK,
  BARBERSHOP_LOGO_REMOTE,
  JOAO_PHOTO_FALLBACK,
  JOAO_PHOTO_REMOTE,
} from '../data/defaults';

interface ResilientImageProps {
  src: string;
  fallbackSrc?: string;
  alt: string;
  className?: string;
  loading?: 'lazy' | 'eager';
  fetchPriority?: 'high' | 'low' | 'auto';
}

function resolveFastSrc(src: string): string {
  if (src === BARBERSHOP_LOGO_REMOTE) return BARBERSHOP_LOGO_FALLBACK;
  if (src === JOAO_PHOTO_REMOTE) return JOAO_PHOTO_FALLBACK;
  return src;
}

export const ResilientImage: React.FC<ResilientImageProps> = ({
  src,
  fallbackSrc,
  alt,
  className = '',
  loading = 'lazy',
  fetchPriority = 'auto',
}) => {
  const [currentSrc, setCurrentSrc] = useState(() => resolveFastSrc(src));
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setCurrentSrc(resolveFastSrc(src));
    setFailed(false);
  }, [src]);

  if (failed || !currentSrc) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex flex-col items-center justify-center bg-neutral-100 dark:bg-neutral-900 text-neutral-400 dark:text-neutral-600 ${className}`}
      >
        <Scissors className="w-7 h-7 stroke-[1.5]" />
      </div>
    );
  }

  return (
    <img
      src={currentSrc}
      alt={alt}
      loading={loading}
      decoding="async"
      fetchPriority={fetchPriority}
      referrerPolicy="no-referrer"
      onError={() => {
        if (fallbackSrc && currentSrc !== fallbackSrc) {
          setCurrentSrc(fallbackSrc);
        } else {
          setFailed(true);
        }
      }}
      className={className}
    />
  );
};
