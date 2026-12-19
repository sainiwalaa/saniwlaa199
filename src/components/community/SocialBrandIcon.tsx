import React from 'react';
import { Globe } from 'lucide-react';
import { SocialPlatformId } from '../../types/community';

export interface SocialPlatformMeta {
  id: SocialPlatformId;
  label: string;
  shortLabel: string;
  color: string;
  softBg: string;
  borderColor: string;
  placeholder: string;
  supportsUsernameToUrl: boolean;
  hasAuthorizedPublicApi: boolean;
  apiNote: string;
}

export const SOCIAL_PLATFORM_ORDER: SocialPlatformId[] = [
  'instagram',
  'facebook',
  'youtube',
  'x',
  'telegram',
  'whatsapp',
  'linkedin',
  'pinterest',
  'github',
  'snapchat',
  'threads',
  'website'
];

export const SOCIAL_PLATFORMS: Record<SocialPlatformId, SocialPlatformMeta> = {
  instagram: {
    id: 'instagram',
    label: 'Instagram',
    shortLabel: 'Instagram',
    color: '#E1306C',
    softBg: '#FDF2F6',
    borderColor: '#F7D0DF',
    placeholder: 'username या https://www.instagram.com/username/',
    supportsUsernameToUrl: true,
    hasAuthorizedPublicApi: false,
    apiNote: 'Meta Graph API (OAuth + App credentials) आवश्यक है।'
  },
  facebook: {
    id: 'facebook',
    label: 'Facebook',
    shortLabel: 'Facebook',
    color: '#1877F2',
    softBg: '#EEF5FE',
    borderColor: '#C8DEFA',
    placeholder: 'username या https://www.facebook.com/username',
    supportsUsernameToUrl: true,
    hasAuthorizedPublicApi: false,
    apiNote: 'Meta Graph API (OAuth + App credentials) आवश्यक है।'
  },
  youtube: {
    id: 'youtube',
    label: 'YouTube',
    shortLabel: 'YouTube',
    color: '#FF0000',
    softBg: '#FEF2F2',
    borderColor: '#FACDCD',
    placeholder: '@channel या https://www.youtube.com/@channel',
    supportsUsernameToUrl: true,
    hasAuthorizedPublicApi: false,
    apiNote: 'YouTube Data API v3 key (server-side) आवश्यक है।'
  },
  x: {
    id: 'x',
    label: 'X (Twitter)',
    shortLabel: 'X',
    color: '#14171A',
    softBg: '#F1F2F4',
    borderColor: '#D5D8DD',
    placeholder: '@username या https://x.com/username',
    supportsUsernameToUrl: true,
    hasAuthorizedPublicApi: false,
    apiNote: 'X API v2 Bearer Token / OAuth आवश्यक है।'
  },
  telegram: {
    id: 'telegram',
    label: 'Telegram',
    shortLabel: 'Telegram',
    color: '#229ED9',
    softBg: '#EFF8FD',
    borderColor: '#C7E7F7',
    placeholder: '@username या https://t.me/username',
    supportsUsernameToUrl: true,
    hasAuthorizedPublicApi: false,
    apiNote: 'Telegram Bot API Token (server-side) आवश्यक है।'
  },
  whatsapp: {
    id: 'whatsapp',
    label: 'WhatsApp',
    shortLabel: 'WhatsApp',
    color: '#16A34A',
    softBg: '#EEFBF3',
    borderColor: '#C1EED2',
    placeholder: 'https://whatsapp.com/channel/... या https://chat.whatsapp.com/...',
    supportsUsernameToUrl: false,
    hasAuthorizedPublicApi: false,
    apiNote: 'WhatsApp सार्वजनिक प्रोफ़ाइल लुकअप API उपलब्ध नहीं है।'
  },
  linkedin: {
    id: 'linkedin',
    label: 'LinkedIn',
    shortLabel: 'LinkedIn',
    color: '#0A66C2',
    softBg: '#EEF5FC',
    borderColor: '#C6DCF2',
    placeholder: 'https://www.linkedin.com/in/your-profile',
    supportsUsernameToUrl: false,
    hasAuthorizedPublicApi: false,
    apiNote: 'LinkedIn API OAuth 2.0 व Partner access आवश्यक है।'
  },
  pinterest: {
    id: 'pinterest',
    label: 'Pinterest',
    shortLabel: 'Pinterest',
    color: '#E60023',
    softBg: '#FDF1F3',
    borderColor: '#F6C8CF',
    placeholder: 'username या https://www.pinterest.com/username/',
    supportsUsernameToUrl: true,
    hasAuthorizedPublicApi: false,
    apiNote: 'Pinterest API v5 OAuth access token आवश्यक है।'
  },
  github: {
    id: 'github',
    label: 'GitHub',
    shortLabel: 'GitHub',
    color: '#24292F',
    softBg: '#F2F4F7',
    borderColor: '#D4D9E0',
    placeholder: 'username या https://github.com/username',
    supportsUsernameToUrl: true,
    hasAuthorizedPublicApi: true,
    apiNote: 'GitHub Official Public REST API v3 (बिना token, CORS समर्थित)।'
  },
  snapchat: {
    id: 'snapchat',
    label: 'Snapchat',
    shortLabel: 'Snapchat',
    color: '#C7A600',
    softBg: '#FEFCE8',
    borderColor: '#F7EA9B',
    placeholder: 'username या https://www.snapchat.com/add/username',
    supportsUsernameToUrl: true,
    hasAuthorizedPublicApi: false,
    apiNote: 'Snapchat सार्वजनिक प्रोफ़ाइल लुकअप API उपलब्ध नहीं है।'
  },
  threads: {
    id: 'threads',
    label: 'Threads',
    shortLabel: 'Threads',
    color: '#1E1B2E',
    softBg: '#F3F2F8',
    borderColor: '#DCD9E8',
    placeholder: '@username या https://www.threads.net/@username',
    supportsUsernameToUrl: true,
    hasAuthorizedPublicApi: false,
    apiNote: 'Meta Threads API OAuth access token आवश्यक है।'
  },
  website: {
    id: 'website',
    label: 'Website',
    shortLabel: 'Website',
    color: '#6D4AFF',
    softBg: '#EEE9FF',
    borderColor: '#D6CCFF',
    placeholder: 'https://yourwebsite.com',
    supportsUsernameToUrl: false,
    hasAuthorizedPublicApi: false,
    apiNote: 'ब्राउज़र CORS सुरक्षा के कारण बाहरी साइट मेटाडेटा सीधे फ़ेच नहीं होता।'
  }
};

export interface SocialBrandIconProps {
  platform: SocialPlatformId;
  size?: number;
  className?: string;
}

export const SocialBrandIcon: React.FC<SocialBrandIconProps> = ({
  platform,
  size = 18,
  className
}) => {
  const color = SOCIAL_PLATFORMS[platform]?.color || '#6D4AFF';
  const commonProps = {
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    fill: 'none',
    className,
    'aria-hidden': true as const,
    focusable: 'false' as const
  };

  switch (platform) {
    case 'instagram':
      return (
        <svg {...commonProps}>
          <rect x="3" y="3" width="18" height="18" rx="5" stroke={color} strokeWidth="2.1" />
          <circle cx="12" cy="12" r="4.1" stroke={color} strokeWidth="2.1" />
          <circle cx="17.4" cy="6.6" r="1.25" fill={color} />
        </svg>
      );
    case 'facebook':
      return (
        <svg {...commonProps}>
          <path
            d="M14.2 21v-8.1h2.7l.4-3.2h-3.1V7.6c0-.9.3-1.6 1.6-1.6h1.7V3.2c-.3 0-1.3-.2-2.5-.2-2.5 0-4.2 1.5-4.2 4.3v2.4H8v3.2h2.8V21h3.4Z"
            fill={color}
          />
        </svg>
      );
    case 'youtube':
      return (
        <svg {...commonProps}>
          <path
            d="M21.6 7.2a2.7 2.7 0 0 0-1.9-1.9C18 4.8 12 4.8 12 4.8s-6 0-7.7.5a2.7 2.7 0 0 0-1.9 1.9C2 8.9 2 12 2 12s0 3.1.4 4.8a2.7 2.7 0 0 0 1.9 1.9c1.7.5 7.7.5 7.7.5s6 0 7.7-.5a2.7 2.7 0 0 0 1.9-1.9c.4-1.7.4-4.8.4-4.8s0-3.1-.4-4.8Z"
            fill={color}
          />
          <path d="m10 15.1 5.2-3.1L10 8.9v6.2Z" fill="#FFFFFF" />
        </svg>
      );
    case 'x':
      return (
        <svg {...commonProps}>
          <path
            d="M17.8 3h3l-6.6 7.5L22 21h-6l-4.7-6.2L5.9 21h-3l7-8.1L2.3 3h6.2l4.2 5.6L17.8 3Zm-1 16.2h1.7L7.5 4.7H5.7l11.1 14.5Z"
            fill={color}
          />
        </svg>
      );
    case 'telegram':
      return (
        <svg {...commonProps}>
          <path
            d="M21.5 4.6 18.6 19c-.2 1-.8 1.2-1.6.8l-4.5-3.3-2.2 2.1c-.2.2-.4.4-.9.4l.3-4.6L18 6.8c.4-.3-.1-.5-.6-.2L7.1 13.1l-4.4-1.4c-1-.3-1-1 .2-1.4L20.1 3.7c.8-.3 1.6.2 1.4.9Z"
            fill={color}
          />
        </svg>
      );
    case 'whatsapp':
      return (
        <svg {...commonProps}>
          <path
            d="M12 2.8a9 9 0 0 0-7.8 13.5L3 21.2l5-1.3A9 9 0 1 0 12 2.8Z"
            stroke={color}
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path
            d="M9.4 8.7c-.2-.5-.4-.5-.7-.5h-.6c-.2 0-.6.1-.8.4-.3.3-1 1-1 2.4s1 2.8 1.2 3c.1.2 2 3.1 4.9 4.2 2.4.9 2.9.8 3.4.7.5 0 1.7-.7 1.9-1.3.2-.7.2-1.2.2-1.3-.1-.1-.3-.2-.6-.4l-1.9-.9c-.3-.1-.5-.2-.7.1-.2.3-.7.9-.9 1.1-.2.2-.3.2-.6.1a7.4 7.4 0 0 1-2.2-1.4 8.2 8.2 0 0 1-1.5-1.9c-.2-.3 0-.4.1-.6l.5-.5.3-.5c.1-.2 0-.4 0-.5l-.9-2Z"
            fill={color}
          />
        </svg>
      );
    case 'linkedin':
      return (
        <svg {...commonProps}>
          <rect x="3" y="3" width="18" height="18" rx="3.2" fill={color} />
          <path
            d="M7.6 10.1v7.1M7.6 7.2v.1M11.1 17.2v-7.1m0 2.5c0-1.6 1.1-2.7 2.6-2.7 1.5 0 2.6 1 2.6 2.9v4.4"
            stroke="#FFFFFF"
            strokeWidth="1.9"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );
    case 'pinterest':
      return (
        <svg {...commonProps}>
          <circle cx="12" cy="12" r="9.2" fill={color} />
          <path
            d="M12.4 7.1c-2.9 0-4.4 2-4.4 3.8 0 .9.5 1.8 1.3 2.1.2.1.3 0 .3-.2l.2-.7c0-.1 0-.2-.1-.3-.3-.3-.4-.8-.4-1.3 0-1.4 1-2.7 2.8-2.7 1.5 0 2.4.9 2.4 2.3 0 1.7-.8 3-1.9 3-.6 0-1.1-.5-.9-1.2.2-.7.5-1.5.5-2 0-.5-.2-.8-.8-.8-.6 0-1.1.6-1.1 1.5 0 .6.2.9.2.9l-.8 3.4c-.2.9-.1 1.9 0 2.1l.1.1c.1 0 .6-.7.8-1.4l.4-1.5c.2.4.9.8 1.6.8 2.1 0 3.5-1.9 3.5-4.3 0-2-1.7-3.6-4.1-3.6Z"
            fill="#FFFFFF"
          />
        </svg>
      );
    case 'github':
      return (
        <svg {...commonProps}>
          <path
            fillRule="evenodd"
            clipRule="evenodd"
            d="M12 2.5a9.5 9.5 0 0 0-3 18.5c.5.1.7-.2.7-.5v-1.8c-2.7.6-3.3-1.2-3.3-1.2-.4-1.1-1.1-1.4-1.1-1.4-.9-.6.1-.6.1-.6 1 .1 1.5 1 1.5 1 .9 1.5 2.3 1.1 2.9.8.1-.6.3-1.1.6-1.3-2.2-.2-4.5-1.1-4.5-4.8 0-1.1.4-2 1-2.7-.1-.2-.4-1.2.1-2.6 0 0 .8-.3 2.7 1a9.4 9.4 0 0 1 4.9 0c1.9-1.3 2.7-1 2.7-1 .5 1.4.2 2.4.1 2.6.6.7 1 1.6 1 2.7 0 3.7-2.3 4.6-4.5 4.8.4.3.7.9.7 1.8v2.7c0 .3.2.6.7.5A9.5 9.5 0 0 0 12 2.5Z"
            fill={color}
          />
        </svg>
      );
    case 'snapchat':
      return (
        <svg {...commonProps}>
          <path
            d="M12 3.2c-2.6 0-4.3 1.8-4.3 4.4 0 .6.1 1.5.2 2.1-.3.2-.8.1-1.1-.1-.2-.1-.5-.1-.7.1-.2.2-.2.6 0 .8.4.3 1 .6 1.6.8-.4.9-1.3 2-2.7 2.5-.3.1-.4.4-.3.7.2.4.9.7 1.9.8.1.3.2.8.5.9.3.1.8 0 1.4-.1.7-.1 1.2 0 1.8.4.5.4 1.1.8 1.7.8s1.2-.4 1.7-.8c.6-.4 1.1-.5 1.8-.4.6.1 1.1.2 1.4.1.3-.1.4-.6.5-.9 1-.1 1.7-.4 1.9-.8.1-.3 0-.6-.3-.7-1.4-.5-2.3-1.6-2.7-2.5.6-.2 1.2-.5 1.6-.8.2-.2.2-.6 0-.8-.2-.2-.5-.2-.7-.1-.3.2-.8.3-1.1.1.1-.6.2-1.5.2-2.1 0-2.6-1.7-4.4-4.3-4.4Z"
            fill="#FFFC00"
            stroke="#24213A"
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
        </svg>
      );
    case 'threads':
      return (
        <svg {...commonProps}>
          <path
            d="M16.7 11.4c-.1-.1-.3-.2-.4-.3-.3-2.6-1.8-4.1-4.3-4.1-1.6 0-2.9.7-3.7 1.9l1.4 1c.6-.8 1.3-1.2 2.3-1.2 1.3 0 2.1.7 2.4 1.9-.9-.2-1.9-.2-2.9-.1-2.1.2-3.4 1.4-3.4 3.1 0 1.7 1.3 2.9 3.2 2.9 1.6 0 2.8-.6 3.5-1.8.5-.8.8-1.7.8-2.8.5.3.9.8 1 1.4.3 1.2.1 3.1-1.6 4.7-1.3 1.2-2.9 1.7-5 1.7-2.5 0-4.4-.8-5.6-2.3-1.1-1.4-1.7-3.3-1.7-5.6 0-2.3.6-4.2 1.7-5.6C6.6 4.6 8.5 3.8 11 3.8c2.6 0 4.5.8 5.7 2.4.6.8 1 1.7 1.3 2.8l1.6-.4c-.3-1.3-.9-2.5-1.6-3.5-1.5-2-3.9-3-7-3-3.1 0-5.4 1-6.9 2.9-1.4 1.7-2.1 4-2.1 6.7s.7 5 2.1 6.7C5.6 20.3 7.9 21.3 11 21.3c2.6 0 4.6-.7 6.2-2.2 2.2-2.1 2.4-4.7 2-6.4-.3-.8-.8-1.5-1.5-1.9Zm-5.4 3.7c-1 0-1.6-.5-1.6-1.2 0-.8.8-1.3 2.1-1.4.8-.1 1.6 0 2.4.2-.2 1.6-1.2 2.4-2.9 2.4Z"
            fill={color}
          />
        </svg>
      );
    case 'website':
    default:
      return <Globe size={size} color={color} className={className} aria-hidden="true" />;
  }
};
