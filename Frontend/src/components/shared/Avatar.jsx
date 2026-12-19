import React, { useEffect, useState } from 'react';
import { UserRound } from 'lucide-react';

export default function Avatar({ src, name = '', className = '' }) {
  const [broken, setBroken] = useState(false);

  useEffect(() => setBroken(false), [src]);

  const initial = name.trim().charAt(0).toUpperCase();

  if (src && !broken) {
    return (
      <img
        className={`avatar-img ${className}`}
        src={src}
        alt={name || 'Profile photo'}
        onError={() => setBroken(true)}
      />
    );
  }

  return (
    <div className={`default-avatar ${className}`} role="img" aria-label={name || 'Default avatar'}>
      {initial || <UserRound size="55%" strokeWidth={2.2} />}
    </div>
  );
}