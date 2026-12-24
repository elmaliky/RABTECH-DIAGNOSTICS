import { useState } from 'react';
import { Microscope } from 'lucide-react';

interface SafeImageProps {
  src: string;
  alt: string;
  className?: string;
  fallbackLabel?: string;
}

export function SafeImage({ src, alt, className = '', fallbackLabel }: SafeImageProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#F3F7FB] to-[#E6F0F8] text-[#0B2545] p-6 text-center ${className}`}
        role="img"
        aria-label={alt}
      >
        <Microscope className="w-8 h-8 text-[#0D9488] mb-2 opacity-80" strokeWidth={1.6} />
        <span className="text-xs font-medium text-slate-600 max-w-[200px]">
          {fallbackLabel || alt}
        </span>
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
