import React from 'react';

export type BrandLoaderVariant = 'deals' | 'blog' | 'sarkari' | 'community' | 'route';

interface BrandLoaderProps {
  variant?: BrandLoaderVariant;
  message?: string;
  subMessage?: string;
  compact?: boolean;
  fullHeight?: boolean;
  showSkeletonBars?: boolean;
}

const VARIANT_COPY: Record<BrandLoaderVariant, { message: string; subMessage: string }> = {
  deals: {
    message: 'Finding the best verified deals…',
    subMessage: 'Checking latest offers across Amazon, Flipkart, Meesho & AJIO'
  },
  blog: {
    message: 'आपकी हिंदी गाइड तैयार हो रही है…',
    subMessage: 'SAINIWALAA ज्ञान ब्लॉग खुल रहा है'
  },
  sarkari: {
    message: 'सरकारी काम की जानकारी खुल रही है…',
    subMessage: 'केंद्र और राज्य पोर्टल गाइड तैयार की जा रही है'
  },
  community: {
    message: 'कम्युनिटी फ़ीड तैयार हो रही है…',
    subMessage: 'सदस्यों की चर्चाएँ और सवाल लाए जा रहे हैं'
  },
  route: {
    message: 'Opening page…',
    subMessage: 'SAINIWALAA Deals'
  }
};

export const BrandLoader: React.FC<BrandLoaderProps> = ({
  variant = 'route',
  message,
  subMessage,
  compact = false,
  fullHeight = false,
  showSkeletonBars = false
}) => {
  const defaults = VARIANT_COPY[variant];
  const resolvedMessage = message ?? defaults.message;
  const resolvedSub = subMessage ?? defaults.subMessage;

  if (compact) {
    return (
      <div
        className="brand-loader-compact"
        role="status"
        aria-live="polite"
        aria-busy="true"
      >
        <div className="brand-loader-mascot-wrap brand-loader-mascot-wrap--sm" aria-hidden="true">
          <svg
            className="brand-loader-mascot"
            width="36"
            height="36"
            viewBox="0 0 64 64"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            {/* Friendly navy shopping bag handle */}
            <path
              d="M22 24C22 16.82 26.48 12 32 12C37.52 12 42 16.82 42 24"
              stroke="#0f172a"
              strokeWidth="4.5"
              strokeLinecap="round"
            />
            {/* Amber bag body */}
            <path
              d="M14 23C14 20.79 15.79 19 18 19H46C48.21 19 50 20.79 50 23L53 47C53.36 49.94 51.07 52.5 48.11 52.5H15.89C12.93 52.5 10.64 49.94 11 47L14 23Z"
              fill="#f59e0b"
              stroke="#0f172a"
              strokeWidth="3"
              strokeLinejoin="round"
            />
            {/* Highlight ribbon */}
            <path
              d="M18 23.5H46"
              stroke="#fde68a"
              strokeWidth="2.5"
              strokeLinecap="round"
              opacity="0.85"
            />
            {/* Friendly eyes */}
            <circle cx="25.5" cy="34.5" r="2.6" fill="#0f172a" />
            <circle cx="38.5" cy="34.5" r="2.6" fill="#0f172a" />
            <circle cx="26.4" cy="33.6" r="0.9" fill="#ffffff" />
            <circle cx="39.4" cy="33.6" r="0.9" fill="#ffffff" />
            {/* Warm smile */}
            <path
              d="M27.5 40.5C29 42.8 35 42.8 36.5 40.5"
              stroke="#0f172a"
              strokeWidth="2.6"
              strokeLinecap="round"
            />
            {/* Little walking feet */}
            <g className="brand-loader-leg-left">
              <ellipse cx="25" cy="56" rx="4.2" ry="2.6" fill="#0f172a" />
            </g>
            <g className="brand-loader-leg-right">
              <ellipse cx="39" cy="56" rx="4.2" ry="2.6" fill="#0f172a" />
            </g>
          </svg>
        </div>
        <div className="brand-loader-compact-text">
          <span className="brand-loader-compact-title">{resolvedMessage}</span>
          {resolvedSub && <span className="brand-loader-compact-sub">{resolvedSub}</span>}
        </div>
      </div>
    );
  }

  return (
    <div
      className={`brand-loader-shell${fullHeight ? ' brand-loader-shell--tall' : ''}`}
      role="status"
      aria-live="polite"
      aria-busy="true"
    >
      <div className="brand-loader-card">
        <div className="brand-loader-stage" aria-hidden="true">
          <div className="brand-loader-mascot-wrap">
            <svg
              className="brand-loader-mascot"
              width="68"
              height="68"
              viewBox="0 0 64 64"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              {/* Handle */}
              <path
                d="M22 24C22 16.82 26.48 12 32 12C37.52 12 42 16.82 42 24"
                stroke="#0f172a"
                strokeWidth="4.2"
                strokeLinecap="round"
              />
              {/* Sparkle star */}
              <path
                className="brand-loader-spark"
                d="M54 9L55.3 12.7L59 14L55.3 15.3L54 19L52.7 15.3L49 14L52.7 12.7L54 9Z"
                fill="#f59e0b"
              />
              {/* Bag body */}
              <path
                d="M14 23C14 20.79 15.79 19 18 19H46C48.21 19 50 20.79 50 23L53 47C53.36 49.94 51.07 52.5 48.11 52.5H15.89C12.93 52.5 10.64 49.94 11 47L14 23Z"
                fill="#fbbf24"
                stroke="#0f172a"
                strokeWidth="2.8"
                strokeLinejoin="round"
              />
              {/* Lower amber shade for depth */}
              <path
                d="M12 42H52L53 47C53.36 49.94 51.07 52.5 48.11 52.5H15.89C12.93 52.5 10.64 49.94 11 47L12 42Z"
                fill="#f59e0b"
                opacity="0.55"
              />
              {/* Rim highlight */}
              <path
                d="M18.5 23.5H45.5"
                stroke="#fef3c7"
                strokeWidth="2.4"
                strokeLinecap="round"
              />
              {/* Handle rivets */}
              <circle cx="22" cy="24.5" r="2.2" fill="#0f172a" />
              <circle cx="42" cy="24.5" r="2.2" fill="#0f172a" />
              {/* Cute eyes */}
              <circle cx="25.5" cy="34.5" r="2.7" fill="#0f172a" />
              <circle cx="38.5" cy="34.5" r="2.7" fill="#0f172a" />
              <circle cx="26.4" cy="33.5" r="0.95" fill="#ffffff" />
              <circle cx="39.4" cy="33.5" r="0.95" fill="#ffffff" />
              {/* Rosy cheeks */}
              <ellipse cx="20.5" cy="38.5" rx="2.4" ry="1.3" fill="#e11d48" opacity="0.28" />
              <ellipse cx="43.5" cy="38.5" rx="2.4" ry="1.3" fill="#e11d48" opacity="0.28" />
              {/* Smile */}
              <path
                d="M27.2 40.2C29 43 35 43 36.8 40.2"
                stroke="#0f172a"
                strokeWidth="2.5"
                strokeLinecap="round"
              />
              {/* Walking feet */}
              <g className="brand-loader-leg-left">
                <ellipse cx="25" cy="56" rx="4.5" ry="2.7" fill="#0f172a" />
              </g>
              <g className="brand-loader-leg-right">
                <ellipse cx="39" cy="56" rx="4.5" ry="2.7" fill="#0f172a" />
              </g>
            </svg>
          </div>
          <div className="brand-loader-shadow" />
        </div>

        <p className="brand-loader-title">{resolvedMessage}</p>
        {resolvedSub && <p className="brand-loader-sub">{resolvedSub}</p>}

        <div className="brand-loader-dots" aria-hidden="true">
          <span className="brand-loader-dot" />
          <span className="brand-loader-dot" />
          <span className="brand-loader-dot" />
        </div>

        {showSkeletonBars && (
          <div className="brand-loader-skeletons" aria-hidden="true">
            <div className="skeleton-shimmer brand-loader-sk-bar brand-loader-sk-bar--lg" />
            <div className="skeleton-shimmer brand-loader-sk-bar brand-loader-sk-bar--md" />
            <div className="skeleton-shimmer brand-loader-sk-bar brand-loader-sk-bar--sm" />
          </div>
        )}
      </div>
    </div>
  );
};
