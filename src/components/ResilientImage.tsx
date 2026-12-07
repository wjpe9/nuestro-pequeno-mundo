import { useEffect, useState } from 'react';
import { Sparkles } from 'lucide-react';
import { resolveAssetUrl } from '../utils/worldLogic';

interface ResilientImageProps {
  src?: string;
  alt: string;
  className?: string;
  fallbackLabel?: string;
}

export function ResilientImage({
  src,
  alt,
  className = '',
  fallbackLabel,
}: ResilientImageProps) {
  const [failed, setFailed] = useState(false);
  const resolvedSrc = resolveAssetUrl(src, import.meta.env.BASE_URL || '/');

  useEffect(() => {
    setFailed(false);
  }, [resolvedSrc]);

  if (!resolvedSrc || failed) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex flex-col items-center justify-center bg-[var(--theme-surface-muted)] text-[var(--theme-text-muted)] p-6 text-center ${className}`}
      >
        <Sparkles className="w-6 h-6 mb-2 text-[var(--theme-gold)]" aria-hidden="true" />
        <span className="text-sm font-medium text-[var(--theme-text)]">
          {fallbackLabel || alt}
        </span>
      </div>
    );
  }

  return (
    <img
      src={resolvedSrc}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
