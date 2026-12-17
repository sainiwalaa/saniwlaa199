import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  ExternalLink,
  Image as ImageIcon,
  Loader2,
  RotateCcw,
  Send,
  Sparkles,
  Star,
  Tag,
  Trash2,
  X
} from 'lucide-react';
import {
  CommunityCategoryId,
  CommunityPost,
  CommunityTextColor,
  CommunityUserProfile
} from '../../types/community';
import {
  COMMUNITY_CATEGORIES,
  COMMUNITY_EMOJIS,
  COMMUNITY_TEXT_COLORS,
  validateOptionalHttpsImageUrls,
  validateOptionalHttpsUrl
} from '../../utils/communitySafeUtils';
import {
  discardPostDraft,
  hasMeaningfulDraftContent,
  loadPostDraft,
  savePostDraft
} from '../../utils/communityStorage';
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
  const editPostId = editingPost?.id || null;

  const existingDraft = useMemo(
    () => loadPostDraft(profile.uid, editPostId),
    [profile.uid, editPostId]
  );

  const [category, setCategory] = useState<CommunityCategoryId>(
    existingDraft?.category || editingPost?.category || 'shopping-deals'
  );
  const [title, setTitle] = useState(
    existingDraft?.title ?? editingPost?.title ?? ''
  );
  const [body, setBody] = useState(
    existingDraft?.body ?? editingPost?.body ?? ''
  );
  const [textColor, setTextColor] = useState<CommunityTextColor>(
    existingDraft?.textColor || editingPost?.textColor || 'default'
  );
  const [rating, setRating] = useState<number | null>(
    existingDraft ? existingDraft.rating : editingPost?.rating ?? null
  );
  const [externalLink, setExternalLink] = useState(
    existingDraft?.externalLink ?? editingPost?.externalLink ?? ''
  );
  const [externalLinkLabel, setExternalLinkLabel] = useState(
    existingDraft?.externalLinkLabel ?? editingPost?.externalLinkLabel ?? ''
  );
  const [imageUrl1, setImageUrl1] = useState(
    existingDraft?.imageUrls?.[0] ?? editingPost?.imageUrls?.[0] ?? ''
  );
  const [imageUrl2, setImageUrl2] = useState(
    existingDraft?.imageUrls?.[1] ?? editingPost?.imageUrls?.[1] ?? ''
  );
  const [tagsInput, setTagsInput] = useState(
    existingDraft?.tagsInput ?? (editingPost?.tags || []).join(', ')
  );

  const [draftRestoredNotice, setDraftRestoredNotice] = useState<boolean>(
    Boolean(existingDraft)
  );
  const [draftStatus, setDraftStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>(
    existingDraft ? 'saved' : 'idle'
  );
  const [draftErrorMsg, setDraftErrorMsg] = useState<string | null>(null);
  const [confirmDiscard, setConfirmDiscard] = useState(false);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [touchedSubmit, setTouchedSubmit] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isFirstRenderRef = useRef(true);

  const parsedTags = useMemo(
    () =>
      tagsInput
        .split(',')
        .map(t => t.trim().replace(/^#/, '').slice(0, 24))
        .filter(Boolean)
        .slice(0, 5),
    [tagsInput]
  );

  const titleTrimmedLen = title.trim().length;
  const bodyTrimmedLen = body.trim().length;
  const linkCheck = useMemo(() => validateOptionalHttpsUrl(externalLink, 400), [externalLink]);
  const imagesCheck = useMemo(
    () => validateOptionalHttpsImageUrls([imageUrl1, imageUrl2], 2, 500),
    [imageUrl1, imageUrl2]
  );

  const titleValidationMsg =
    touchedSubmit && (titleTrimmedLen < 4 || titleTrimmedLen > 140)
      ? 'शीर्षक कम से कम 4 और अधिकतम 140 अक्षरों का होना चाहिए।'
      : null;

  const bodyValidationMsg =
    touchedSubmit && (bodyTrimmedLen < 8 || bodyTrimmedLen > 3000)
      ? 'विवरण कम से कम 8 और अधिकतम 3000 अक्षरों का होना चाहिए।'
      : null;

  useEffect(() => {
    if (isFirstRenderRef.current) {
      isFirstRenderRef.current = false;
      return;
    }

    const currentDraftPayload = {
      mode: isEdit ? ('edit' as const) : ('create' as const),
      postId: editPostId,
      uid: profile.uid,
      category,
      title,
      body,
      textColor,
      rating,
      externalLink,
      externalLinkLabel,
      imageUrls: [imageUrl1, imageUrl2],
      tagsInput
    };

    if (!hasMeaningfulDraftContent(currentDraftPayload)) {
      discardPostDraft(editPostId);
      setDraftStatus('idle');
      setDraftErrorMsg(null);
      return;
    }

    setDraftStatus('saving');
    setDraftErrorMsg(null);

    const timer = window.setTimeout(() => {
      const res = savePostDraft(currentDraftPayload);
      if (res.ok) {
        setDraftStatus('saved');
      } else {
        setDraftStatus('error');
        setDraftErrorMsg(res.error || 'ड्राफ्ट सेव नहीं हो सका।');
      }
    }, 450);

    return () => window.clearTimeout(timer);
  }, [
    isEdit,
    editPostId,
    profile.uid,
    category,
    title,
    body,
    textColor,
    rating,
    externalLink,
    externalLinkLabel,
    imageUrl1,
    imageUrl2,
    tagsInput
  ]);

  const appendEmoji = (emoji: string) => {
    setBody(prev => `${prev}${prev && !prev.endsWith(' ') ? ' ' : ''}${emoji} `);
  };

  const handleDiscardDraft = () => {
    discardPostDraft(editPostId);
    setDraftRestoredNotice(false);
    setDraftStatus('idle');
    setDraftErrorMsg(null);
    setConfirmDiscard(false);

    if (editingPost) {
      setCategory(editingPost.category);
      setTitle(editingPost.title);
      setBody(editingPost.body);
      setTextColor(editingPost.textColor);
      setRating(editingPost.rating ?? null);
      setExternalLink(editingPost.externalLink || '');
      setExternalLinkLabel(editingPost.externalLinkLabel || '');
      setImageUrl1(editingPost.imageUrls?.[0] || '');
      setImageUrl2(editingPost.imageUrls?.[1] || '');
      setTagsInput((editingPost.tags || []).join(', '));
    } else {
      setCategory('shopping-deals');
      setTitle('');
      setBody('');
      setTextColor('default');
      setRating(null);
      setExternalLink('');
      setExternalLinkLabel('');
      setImageUrl1('');
      setImageUrl2('');
      setTagsInput('');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    setTouchedSubmit(true);
    setError(null);

    if (titleTrimmedLen < 4 || titleTrimmedLen > 140) {
      setError('कृपया 4 से 140 अक्षरों के बीच मान्य शीर्षक लिखें।');
      return;
    }
    if (bodyTrimmedLen < 8 || bodyTrimmedLen > 3000) {
      setError('कृपया 8 से 3000 अक्षरों के बीच मान्य विवरण लिखें।');
      return;
    }
    if (!linkCheck.valid) {
      setError(`Reference URL: ${linkCheck.error}`);
      return;
    }
    if (!imagesCheck.valid) {
      setError(imagesCheck.error || 'अमान्य इमेज URL');
      return;
    }

    setIsSubmitting(true);
    try {
      const payload = {
        title,
        body,
        category,
        rating,
        textColor,
        externalLink,
        externalLinkLabel,
        imageUrls: imagesCheck.urls,
        tags: parsedTags
      };

      const saved = editingPost
        ? await updateMyCommunityPost(editingPost.id, profile, payload, editingPost)
        : await createCommunityPost(profile, payload);

      // Clear draft ONLY after publish/update succeeds; failures keep the draft intact
      discardPostDraft(editPostId);
      onSaved(saved, isEdit);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'पोस्ट प्रकाशित करने में त्रुटि हुई। आपका ड्राफ्ट सुरक्षित है।');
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
      <div className="community-modal-dialog community-composer-dialog">
        <div className="community-composer-header">
          <div style={{ minWidth: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              <h2 style={{ fontSize: '1.18rem', fontWeight: 800, color: '#ffffff' }}>
                {isEdit ? 'चर्चा संपादित करें (Edit Post)' : 'नई चर्चा / पोस्ट प्रकाशित करें'}
              </h2>
              {draftStatus === 'saving' && (
                <span className="community-draft-badge saving">
                  <Loader2 size={12} className="comm-spin" />
                  <span>Saving…</span>
                </span>
              )}
              {draftStatus === 'saved' && (
                <span className="community-draft-badge saved">
                  <CheckCircle2 size={12} />
                  <span>Draft saved</span>
                </span>
              )}
            </div>
            <p style={{ fontSize: '0.78rem', color: '#cbd5e1', marginTop: '3px' }}>
              @{profile.username} &bull; SAINIWALAA Community
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close post composer"
            className="community-composer-close-btn"
          >
            <X size={20} />
          </button>
        </div>

        <div className="community-composer-body">
          <div className="community-publish-notice">
            <Sparkles size={16} color="#0f766e" style={{ flexShrink: 0, marginTop: '1px' }} />
            <span>
              {isEdit
                ? editingPost?.status === 'approved'
                  ? 'त्वरित अपडेट: संपादन सेव करते ही आपकी पोस्ट Public Feed में तुरंत अपडेट हो जाएगी।'
                  : `यह पोस्ट वर्तमान में ${editingPost?.status} स्थिति में है — संपादन सुरक्षित रूप से सेव होगा और Admin समीक्षा स्थिति बनी रहेगी।`
                : 'तुरंत प्रकाशन (Direct Auto-Publish): अब योग्य सदस्यों की पोस्ट बिना प्रतीक्षा के तुरंत Public Community Feed में प्रकाशित हो जाती है।'}
            </span>
          </div>

          {draftRestoredNotice && (
            <div className="community-draft-restore-bar">
              <span>आपका पिछला अधूरा ड्राफ्ट स्वचालित रूप से लोड हो गया है।</span>
              {!confirmDiscard ? (
                <button
                  type="button"
                  onClick={() => setConfirmDiscard(true)}
                  className="community-inline-danger-btn"
                >
                  <Trash2 size={13} />
                  <span>Discard Draft</span>
                </button>
              ) : (
                <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                  <button
                    type="button"
                    onClick={handleDiscardDraft}
                    className="community-inline-danger-btn confirm"
                  >
                    हाँ, हटाएँ
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDiscard(false)}
                    className="community-secondary-btn"
                    style={{ minHeight: '32px', padding: '4px 10px', fontSize: '0.75rem' }}
                  >
                    रखें
                  </button>
                </div>
              )}
            </div>
          )}

          {draftStatus === 'error' && draftErrorMsg && (
            <div className="community-field-warning" role="status">
              {draftErrorMsg}
            </div>
          )}

          {error && (
            <div className="community-composer-error" role="alert">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div className="community-composer-row-2">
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
                <span className="community-field-label">Rating (वैकल्पिक 1–5)</span>
                <div style={{ display: 'flex', alignItems: 'center', gap: '2px', minHeight: '42px' }}>
                  {[1, 2, 3, 4, 5].map(star => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setRating(rating === star ? null : star)}
                      aria-label={`Rate ${star} stars`}
                      className="community-touch-icon-btn"
                    >
                      <Star
                        size={19}
                        color="#f59e0b"
                        fill={rating !== null && star <= rating ? '#f59e0b' : 'none'}
                      />
                    </button>
                  ))}
                  {rating !== null && (
                    <span style={{ fontSize: '0.78rem', fontWeight: 700, color: '#92400e', marginLeft: '6px' }}>
                      {rating}/5
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div>
              <div className="community-label-with-counter">
                <label htmlFor="comm-post-title" className="community-field-label" style={{ marginBottom: 0 }}>
                  शीर्षक (Title — 4 से 140 अक्षर)
                </label>
                <span className={`community-char-counter ${titleTrimmedLen > 140 ? 'over' : ''}`}>
                  {title.length}/140
                </span>
              </div>
              <input
                id="comm-post-title"
                type="text"
                required
                minLength={4}
                maxLength={140}
                className="community-input community-input-lg"
                placeholder="उदा: Best budget laptop deal, SSC form update या टूल गाइड..."
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
              {titleValidationMsg && (
                <p className="community-field-error">{titleValidationMsg}</p>
              )}
            </div>

            <div>
              <div className="community-label-with-counter">
                <label htmlFor="comm-post-body" className="community-field-label" style={{ marginBottom: 0 }}>
                  विवरण (Plain text, **bold** और https:// लिंक समर्थित)
                </label>
                <span className={`community-char-counter ${bodyTrimmedLen > 3000 ? 'over' : ''}`}>
                  {body.length}/3000
                </span>
              </div>

              <div className="community-editor-toolbar">
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '5px', alignItems: 'center' }}>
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
                <div style={{ display: 'flex', gap: '2px', alignItems: 'center', marginLeft: 'auto' }}>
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

              <textarea
                id="comm-post-body"
                rows={7}
                required
                minLength={8}
                maxLength={3000}
                className="community-textarea community-textarea-lg"
                placeholder="अपना अनुभव, सवाल, डील विश्लेषण या उपयोगी जानकारी विस्तार से लिखें..."
                value={body}
                onChange={(e) => setBody(e.target.value)}
              />
              {bodyValidationMsg && (
                <p className="community-field-error">{bodyValidationMsg}</p>
              )}
            </div>

            <div className="community-composer-subcard">
              <div className="community-subcard-title">
                <ExternalLink size={15} color="#1d4ed8" />
                <span>Reference Link (वैकल्पिक — केवल https://)</span>
              </div>
              <div className="community-composer-row-2">
                <div>
                  <label htmlFor="comm-post-link" className="community-field-label">
                    Reference URL
                  </label>
                  <input
                    id="comm-post-link"
                    type="url"
                    className="community-input"
                    placeholder="https://example.com"
                    value={externalLink}
                    onChange={(e) => setExternalLink(e.target.value)}
                  />
                  {externalLink.trim() && !linkCheck.valid && (
                    <p className="community-field-error">{linkCheck.error}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="comm-post-link-label" className="community-field-label">
                    लिंक बटन का नाम (Label)
                  </label>
                  <input
                    id="comm-post-link-label"
                    type="text"
                    maxLength={60}
                    disabled={!externalLink.trim()}
                    className="community-input"
                    placeholder="उदा: Official Notification / Deal Link"
                    value={externalLinkLabel}
                    onChange={(e) => setExternalLinkLabel(e.target.value)}
                  />
                </div>
              </div>
            </div>

            <div className="community-composer-subcard">
              <div className="community-subcard-title">
                <ImageIcon size={15} color="#0f766e" />
                <span>इमेज URL जोड़ें (वैकल्पिक, अधिकतम 2 — केवल सुरक्षित https:// URL)</span>
              </div>
              <div className="community-composer-row-2">
                <div>
                  <label htmlFor="comm-post-image-1" className="community-field-label">
                    Image URL #1 (https://)
                  </label>
                  <input
                    id="comm-post-image-1"
                    type="url"
                    maxLength={500}
                    className="community-input"
                    placeholder="https://cdn.example.com/deal-image.jpg"
                    value={imageUrl1}
                    onChange={(e) => setImageUrl1(e.target.value)}
                  />
                </div>

                <div>
                  <label htmlFor="comm-post-image-2" className="community-field-label">
                    Image URL #2 (https://)
                  </label>
                  <input
                    id="comm-post-image-2"
                    type="url"
                    maxLength={500}
                    className="community-input"
                    placeholder="https://cdn.example.com/screenshot.png"
                    value={imageUrl2}
                    onChange={(e) => setImageUrl2(e.target.value)}
                  />
                </div>
              </div>
              {!imagesCheck.valid && (
                <p className="community-field-error">{imagesCheck.error}</p>
              )}
              {imagesCheck.valid && imagesCheck.urls.length > 0 && (
                <div className="community-composer-img-preview-grid">
                  {imagesCheck.urls.map((imgUrl, idx) => (
                    <div key={`${imgUrl}_${idx}`} className="community-composer-img-preview-card">
                      <img
                        src={imgUrl}
                        alt={`Post attachment preview ${idx + 1}`}
                        loading="lazy"
                        referrerPolicy="no-referrer"
                      />
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div>
              <label htmlFor="comm-post-tags" className="community-field-label">
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                  <Tag size={14} color="#475569" />
                  <span>Tags (कॉमा से अलग करें, अधिकतम 5)</span>
                </span>
              </label>
              <input
                id="comm-post-tags"
                type="text"
                className="community-input"
                placeholder="deals, flipkart, ssc, tech"
                value={tagsInput}
                onChange={(e) => setTagsInput(e.target.value)}
              />
              {parsedTags.length > 0 && (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginTop: '8px' }}>
                  {parsedTags.map(tag => (
                    <span key={tag} className="community-tag-preview-pill">
                      #{tag}
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div className="community-composer-footer">
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                {draftStatus === 'saved' && !draftRestoredNotice && (
                  !confirmDiscard ? (
                    <button
                      type="button"
                      onClick={() => setConfirmDiscard(true)}
                      className="community-secondary-btn"
                    >
                      <RotateCcw size={14} />
                      <span>Discard Draft</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={handleDiscardDraft}
                      className="community-inline-danger-btn confirm"
                      style={{ minHeight: '40px', padding: '7px 14px' }}
                    >
                      Confirm Discard Draft
                    </button>
                  )
                )}
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', flexWrap: 'wrap', marginLeft: 'auto' }}>
                <button
                  type="button"
                  onClick={onClose}
                  disabled={isSubmitting}
                  className="community-secondary-btn"
                >
                  रद्द करें
                </button>
                <button type="submit" disabled={isSubmitting} className="community-primary-btn">
                  {isSubmitting ? <Loader2 size={15} className="comm-spin" /> : <Send size={15} />}
                  <span>
                    {isSubmitting
                      ? isEdit
                        ? 'अपडेट हो रहा है...'
                        : 'प्रकाशित हो रहा है...'
                      : isEdit
                        ? 'संपादन सेव करें'
                        : 'तुरंत प्रकाशित करें'}
                  </span>
                </button>
              </div>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};
