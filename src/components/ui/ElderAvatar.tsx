import { useState } from 'react';
import { User } from 'lucide-react';
import { resolvePublicAssetUrl } from '../../lib/api';

interface ElderAvatarProps {
  src?: string | null;
  name: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

const SIZE_MAP = {
  sm: 'w-9 h-9 text-sm',
  md: 'w-11 h-11 text-base',
  lg: 'w-14 h-14 text-lg',
  xl: 'w-20 h-20 text-2xl',
};

export function ElderAvatar({ src, name, size = 'md', className = '' }: ElderAvatarProps) {
  const [failed, setFailed] = useState(false);
  const resolvedSrc = resolvePublicAssetUrl(src);

  if (!resolvedSrc || failed) {
    return (
      <div
        className={`${SIZE_MAP[size]} rounded-full bg-[#EEF0FD] text-[#5A6BD8] border border-[#D4D9FA] flex items-center justify-center font-semibold shrink-0 select-none ${className}`}
        aria-label={name}
      >
        {name ? name.slice(0, 1) : <User className="w-4 h-4" />}
      </div>
    );
  }

  return (
    <img
      src={resolvedSrc}
      alt={name}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`${SIZE_MAP[size]} rounded-full object-cover border border-[#D4D9FA] bg-[#EEF0FD] shrink-0 ${className}`}
    />
  );
}
