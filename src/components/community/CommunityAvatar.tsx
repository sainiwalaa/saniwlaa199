import React, { useState } from 'react';
import { validateOptionalHttpsUrl } from '../../utils/communitySafeUtils';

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
  const [imgError, setImgError] = useState(false);
  const validUrl = validateOptionalHttpsUrl(avatarUrl, 500);
  const showImage = Boolean(validUrl.valid && validUrl.url && !imgError);
  const initial = (name.trim().charAt(0) || 'S').toUpperCase();

  if (showImage) {
    return (
      <img
        src={validUrl.url}
        alt={`${name} profile avatar`}
        width={size}
        height={size}
        loading="lazy"
        onError={() => setImgError(true)}
        style={{
          width: `${size}px`,
          height: `${size}px`,
          borderRadius: '50%',
          objectFit: 'cover',
          flexShrink: 0,
          border: '2px solid #fde68a'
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
        background: 'linear-gradient(135deg, #0f172a, #1e3a8a)',
        color: '#fbbf24',
        fontWeight: 800,
        fontSize: `${Math.max(13, Math.round(size * 0.42))}px`,
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
        border: '2px solid #fde68a'
      }}
    >
      {initial}
    </span>
  );
};
