import React from 'react';
import { CommunityTextColor } from '../../types/community';
import { tokenizeSafeRichText } from '../../utils/communitySafeUtils';

interface SafeRichTextProps {
  text: string;
  color?: CommunityTextColor;
  className?: string;
}

const COLOR_CLASS_MAP: Record<CommunityTextColor, string> = {
  default: 'comm-text-default',
  navy: 'comm-text-navy',
  amber: 'comm-text-amber',
  emerald: 'comm-text-emerald',
  rose: 'comm-text-rose',
  indigo: 'comm-text-indigo'
};

export const SafeRichText: React.FC<SafeRichTextProps> = ({
  text,
  color = 'default',
  className = ''
}) => {
  const tokens = tokenizeSafeRichText(text);
  const colorClass = COLOR_CLASS_MAP[color] || 'comm-text-default';

  return (
    <div
      className={`${colorClass} ${className}`.trim()}
      style={{ fontSize: '0.93rem', lineHeight: 1.65, overflowWrap: 'anywhere' }}
    >
      {tokens.map((tok, idx) => {
        if (tok.type === 'newline') {
          return <br key={idx} />;
        }
        if (tok.type === 'bold') {
          return <strong key={idx}>{tok.value}</strong>;
        }
        if (tok.type === 'link') {
          return (
            <a
              key={idx}
              href={tok.value}
              target="_blank"
              rel="noopener noreferrer ugc"
              className="comm-inline-link"
            >
              {tok.value}
            </a>
          );
        }
        return <React.Fragment key={idx}>{tok.value}</React.Fragment>;
      })}
    </div>
  );
};
