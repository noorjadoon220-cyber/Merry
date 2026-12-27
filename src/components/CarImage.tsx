import { useState } from 'react';
import { CarFront } from 'lucide-react';

interface CarImageProps {
  src: string;
  alt: string;
  brand: string;
  model: string;
  className?: string;
}

export function CarImage({ src, alt, brand, model, className = '' }: CarImageProps) {
  const [failed, setFailed] = useState(false);

  if (failed || !src) {
    return (
      <div
        className={`w-full h-full bg-gradient-to-br from-[#ECEBE6] via-[#E2E1DC] to-[#D4D2CC] flex flex-col items-center justify-center p-6 text-center ${className}`}
        role="img"
        aria-label={alt}
      >
        <CarFront className="w-10 h-10 text-[#5A6068] mb-2" strokeWidth={1.5} aria-hidden="true" />
        <span className="text-xs font-medium text-[#5A6068]">{brand}</span>
        <span className="font-display text-sm font-semibold text-[#141619]">{model}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`w-full h-full object-cover ${className}`}
      loading="lazy"
    />
  );
}
