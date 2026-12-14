import React, { useState } from 'react';
import { X, Star, Send } from 'lucide-react';
import {
  CommunityCategoryId,
  CommunityPost,
  CommunityTextColor,
  CommunityUserProfile
} from '../../types/community';
import {
  COMMUNITY_CATEGORIES,
  COMMUNITY_EMOJIS,
  COMMUNITY_TEXT_COLORS
} from '../../utils/communitySafeUtils';
import {
  createCommunityPost,
  updateMyCommunityPost
} from '../../services/communityService';

interface CommunityPostModalProps {
  profile: CommunityUserProfile;
  editingPost?: CommunityPost | null;
  onClose: () => void;
  onSaved: (post: CommunityPost, isEdit: boolean) => void;
}

export const CommunityPostModal: React.FC<CommunityPostModalProps> = ({
  profile,
  editingPost = null,
  onClose,
  onSaved
}) => {
  const isEdit = Boolean(editingPost);
  const [category, setCategory] = useState<CommunityCategoryId>(
    editingPost?.category || 'shopping-deals'
  );
  const [title, setTitle] = useState(editingPost?.title || '');
  const [body, setBody] = useState(editingPost?.body || '');
  const [textColor, setTextColor] = useState<CommunityTextColor>(
    editingPost?.textColor || 'default'
  );
  const [rating, setRating] = useState<number | null>(editingPost?.rating ?? null);
  const [externalLink, setExternalLink] = useState(editingPost?.externalLink || '');
  const [externalLinkLabel, setExternalLinkLabel] = useState(
    editingPost?.externalLinkLabel || ''
  );
  const [tagsInput, setTagsInput] = useState((editingPost?.tags || []).join(', '));
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const appendEmoji = (emoji: string) => {
    setBody(prev => `${prev}${prev && !prev.endsWith(' ') ? ' ' : ''}${emoji} `);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);
    try {
      const tags = tagsInput
        .split(',')
        .map(t => t.trim())
        .filter(Boolean);

      const payload = {
        title,
        body,
        category,
        rating,
        textColor,
        externalLink,
        externalLinkLabel,
        tags
      };

      const saved = editingPost
        ? await updateMyCommunityPost(editingPost.id, profile, payload)
        : await createCommunityPost(profile, payload);

      onSaved(saved, isEdit);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'पोस्ट सेव करने में त्रुटि हुई।');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="community-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={isEdit ? 'Edit community discussion' : 'Create new community discussion'}
    >
      <div className="community-modal-dialog">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
          <h2 style={{ fontSize: '1.15rem', fontWeight: 800, color: '#0f172a' }}>
            {isEdit ? 'चर्चा संपादित करें (Edit Post)' : 'नई चर्चा / पोस्ट लिखें'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close post composer"
            className="community-touch-icon-btn"
          >
            <X size={20} />
          </button>
        </div>

        <p
          style={{
            fontSize: '0.8rem',
            color: '#92400e',
            backgroundColor: '#fffbeb',
            border: '1px solid #fde68a',
            borderRadius: '10px',
            padding: '8px 12px',
            marginBottom: '14px'
          }}
        >
          {isEdit
            ? 'सुरक्षा नियम: संपादन सेव करने के बाद यह पोस्ट दोबारा Pending Review में जाएगी और Admin Approval के बाद Public Feed में दिखेगी।'
            : 'सुरक्षा और गुणवत्ता के लिए सभी नई पोस्ट Pending Review में जाती हैं और Admin Approval के बाद Public Feed में दिखती हैं।'}
        </p>

        {error && (
          <div
            style={{
              backgroundColor: '#fee2e2',
              color: '#991b1b',
              borderRadius: '10px',
              padding: '9px 12px',
              fontSize: '0.84rem',
              fontWeight: 600,
              marginBottom: '12px'
            }}
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <div>
            <label htmlFor="comm-post-category" className="community-field-label">
              Category चुनें
            </label>
            <select
              id="comm-post-category"
              className="community-select"
              value={category}
              onChange={(e) => setCategory(e.target.value as CommunityCategoryId)}
            >
              {COMMUNITY_CATEGORIES.map(c => (
                <option key={c.id} value={c.id}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="comm-post-title" className="community-field-label">
              शीर्षक (Title — 4 से 140 अक्षर)
            </label>
            <input
              id="comm-post-title"
              type="text"
              required
              minLength={4}
              maxLength={140}
              className="community-input"
              placeholder="उदा: Best budget laptop deal या SSC form update..."
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </div>

          <div>
            <label htmlFor="comm-post-body" className="community-field-label">
              विवरण (Plain text, **bold** और https:// लिंक समर्थित)
            </label>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginBottom: '6px' }}>
              {COMMUNITY_EMOJIS.map(emoji => (
                <button
                  key={emoji}
                  type="button"
                  onClick={() => appendEmoji(emoji)}
                  className="community-emoji-btn"
                  aria-label={`Insert ${emoji}`}
                >
                  {emoji}
                </button>
              ))}
            </div>
            <textarea
              id="comm-post-body"
              rows={5}
              required
              minLength={8}
              maxLength={3000}
              className="community-textarea"
              placeholder="अपना अनुभव, सवाल या उपयोगी जानकारी लिखें..."
              value={body}
              onChange={(e) => setBody(e.target.value)}
            />
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '16px', alignItems: 'center' }}>
            <div>
              <span className="community-field-label">Text Color (Preset)</span>
              <div style={{ display: 'flex', gap: '4px', alignItems: 'center' }}>
                {COMMUNITY_TEXT_COLORS.map(col => (
                  <button
                    key={col.id}
                    type="button"
                    onClick={() => setTextColor(col.id)}
                    aria-label={`Select color ${col.label}`}
                    className={`community-color-swatch ${textColor === col.id ? 'active' : ''}`}
                  >
                    <span
                      className="community-color-dot"
                      style={{ backgroundColor: col.swatch }}
                    />
                  </button>
                ))}
              </div>
            </div>

            <div>
              <span className="community-field-label">Rating (वैकल्पिक 1–5)</span>
              <div style={{ display: 'flex', alignItems: 'center', gap: '2px' }}>
                {[1, 2, 3, 4, 5].map(star => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setRating(rating === star ? null : star)}
                    aria-label={`Rate ${star} stars`}
                    className="community-touch-icon-btn"
                  >
                    <Star
                      size={18}
                      color="#f59e0b"
                      fill={rating !== null && star <= rating ? '#f59e0b' : 'none'}
                    />
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: '10px' }}>
            <div>
              <label htmlFor="comm-post-link" className="community-field-label">
                Reference URL (केवल वैकल्पिक https:// लिंक)
              </label>
              <input
                id="comm-post-link"
                type="url"
                className="community-input"
                placeholder="https://example.com"
                value={externalLink}
                onChange={(e) => setExternalLink(e.target.value)}
              />
            </div>

            {externalLink.trim() && (
              <div>
                <label htmlFor="comm-post-link-label" className="community-field-label">
                  लिंक का नाम (Button Label)
                </label>
                <input
                  id="comm-post-link-label"
                  type="text"
                  maxLength={60}
                  className="community-input"
                  placeholder="उदा: Official Notification / Deal Link"
                  value={externalLinkLabel}
                  onChange={(e) => setExternalLinkLabel(e.target.value)}
                />
              </div>
            )}
          </div>

          <div>
            <label htmlFor="comm-post-tags" className="community-field-label">
              Tags (कॉमा से अलग करें, अधिकतम 5)
            </label>
            <input
              id="comm-post-tags"
              type="text"
              className="community-input"
              placeholder="deals, flipkart, ssc, tech"
              value={tagsInput}
              onChange={(e) => setTagsInput(e.target.value)}
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '6px' }}>
            <button type="button" onClick={onClose} className="community-secondary-btn">
              रद्द करें
            </button>
            <button type="submit" disabled={isSubmitting} className="community-primary-btn">
              <Send size={15} />
              <span>
                {isSubmitting
                  ? 'सबमिट हो रहा है...'
                  : isEdit
                    ? 'अपडेट कर Review भेजें'
                    : 'Review के लिए सबमिट करें'}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
