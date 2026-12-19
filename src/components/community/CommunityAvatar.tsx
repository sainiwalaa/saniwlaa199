import React, { useEffect, useState } from 'react';
import { resolveAvatarFallback } from '../../utils/profilePhotoHelpers';

interface CommunityAvatarProps {
  name: string;
  avatarUrl?: string;
  size?: number;
}

export const CommunityAvatar: React.FC<CommunityAvatarProps> = ({
  name,
  avatarUrl = '',
  size = 40
}) => {
  const { primarySrc, fallbackLogoSrc } = resolveAvatarFallback(avatarUrl);
  const [tier, setTier] = useState<'custom' | 'logo' | 'initial'>(() =>
    primarySrc ? 'custom' : 'logo'
  );

  useEffect(() => {
    setTier(primarySrc ? 'custom' : 'logo');
  }, [primarySrc]);

  const initial = (name.trim().charAt(0) || 'S').toUpperCase();
  const imgSrc = tier === 'custom' ? primarySrc : tier === 'logo' ? fallbackLogoSrc : null;

  if (imgSrc) {
    return (
      <img
        src={imgSrc}
        alt={`${name} profile avatar`}
        width={size}
        height={size}
        loading="lazy"
        referrerPolicy="no-referrer"
        onError={() => {
          setTier((prev) => (prev === 'custom' ? 'logo' : 'initial'));
        }}
        style={{
          width: `${size}px`,
          height: `${size}px`,
          borderRadius: '50%',
          objectFit: 'cover',
          flexShrink: 0,
          backgroundColor: '#EEE9FF',
          border: '2px solid #D6CCFF'
        }}
      />
    );
  }

  return (
    <span
      aria-label={`${name} avatar`}
      style={{
        width: `${size}px`,
        height: `${size}px`,
        borderRadius: '50%',
        backgroundColor: '#EEE9FF',
        color: '#5135C9',
        fontWeight: 800,
        fontSize: `${Math.max(13, Math.round(size * 0.42))}px`,
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
        border: '2px solid #D6CCFF'
      }}
    >
      {initial}
    </span>
  );
};
