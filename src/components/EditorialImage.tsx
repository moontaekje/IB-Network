import { useState } from 'react';

interface EditorialImageProps {
  src: string;
  alt: string;
  className?: string;
  fallbackTitle: string;
}

export function EditorialImage({ src, alt, className = '', fallbackTitle }: EditorialImageProps) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-[#EEF1F5] text-[#556070] p-8 text-center ${className}`}
        role="img"
        aria-label={alt}
      >
        <svg className="w-10 h-10 text-[#1B3B6F]/50 mb-3" viewBox="0 0 40 40" fill="none" aria-hidden="true">
          <circle cx="20" cy="20" r="16" stroke="currentColor" strokeWidth="1.2" />
          <circle cx="20" cy="20" r="10" stroke="currentColor" strokeWidth="1.2" />
          <circle cx="20" cy="20" r="4" fill="currentColor" />
        </svg>
        <span className="font-serif text-sm text-[#111827]">{fallbackTitle}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
