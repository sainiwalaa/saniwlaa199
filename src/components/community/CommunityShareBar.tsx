import React, { useState } from 'react';
import { Check, Copy, Share2 } from 'lucide-react';

interface CommunityShareBarProps {
  url: string;
  title: string;
  excerpt?: string;
}

export const CommunityShareBar: React.FC<CommunityShareBarProps> = ({
  url,
  title,
  excerpt = ''
}) => {
  const [copied, setCopied] = useState(false);

  const shareSummary = excerpt.trim()
    ? `${title} — ${excerpt.trim()} | SAINIWALAA Community`
    : `${title} – SAINIWALAA Community`;

  const handleCopy = async () => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(url);
      } else {
        const input = document.createElement('input');
        input.value = url;
        document.body.appendChild(input);
        input.select();
        document.execCommand('copy');
        input.remove();
      }
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard failure
    }
  };

  const handleNativeShare = async () => {
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title,
          text: shareSummary,
          url
        });
      } catch {
        // User cancelled
      }
    } else {
      handleCopy();
    }
  };

  const encodedUrl = encodeURIComponent(url);
  const encodedText = encodeURIComponent(shareSummary);

  return (
    <div className="community-action-group" role="group" aria-label="Share options">
      <button
        type="button"
        onClick={handleCopy}
        className="community-icon-btn"
        aria-label="Copy discussion link"
      >
        {copied ? <Check size={14} color="#16a34a" /> : <Copy size={14} />}
        <span>{copied ? 'Copied' : 'Copy'}</span>
      </button>

      <a
        href={`https://wa.me/?text=${encodedText}%20${encodedUrl}`}
        target="_blank"
        rel="noopener noreferrer"
        className="community-icon-btn"
        aria-label="Share on WhatsApp"
      >
        <span>WhatsApp</span>
      </a>

      <a
        href={`https://t.me/share/url?url=${encodedUrl}&text=${encodedText}`}
        target="_blank"
        rel="noopener noreferrer"
        className="community-icon-btn"
        aria-label="Share on Telegram"
      >
        <span>Telegram</span>
      </a>

      <a
        href={`https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`}
        target="_blank"
        rel="noopener noreferrer"
        className="community-icon-btn"
        aria-label="Share on Facebook"
      >
        <span>Facebook</span>
      </a>

      <button
        type="button"
        onClick={handleNativeShare}
        className="community-icon-btn"
        aria-label="Share via device"
      >
        <Share2 size={14} />
      </button>
    </div>
  );
};
