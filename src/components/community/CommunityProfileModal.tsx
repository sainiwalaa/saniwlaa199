import React, { useState } from 'react';
import { X, Save } from 'lucide-react';
import { CommunityUserProfile } from '../../types/community';
import {
  createUserProfileAtomic,
  updateMyUserProfile
} from '../../services/communityService';
import { normalizeUsername } from '../../utils/communitySafeUtils';

interface CommunityProfileModalProps {
  uid: string;
  defaultDisplayName: string;
  defaultAvatarUrl: string;
  existingProfile: CommunityUserProfile | null;
  onClose: () => void;
  onSaved: (profile: CommunityUserProfile) => void;
}

export const CommunityProfileModal: React.FC<CommunityProfileModalProps> = ({
  uid,
  defaultDisplayName,
  defaultAvatarUrl,
  existingProfile,
  onClose,
  onSaved
}) => {
  const isNew = !existingProfile;

  const [username, setUsername] = useState(existingProfile?.username || '');
  const [displayName, setDisplayName] = useState(
    existingProfile?.displayName || defaultDisplayName || ''
  );
  const [bio, setBio] = useState(existingProfile?.bio || '');
  const [city, setCity] = useState(existingProfile?.city || '');
  const [avatarUrl, setAvatarUrl] = useState(
    existingProfile?.avatarUrl || defaultAvatarUrl || ''
  );
  const [instagram, setInstagram] = useState(existingProfile?.socialLinks.instagram || '');
  const [facebook, setFacebook] = useState(existingProfile?.socialLinks.facebook || '');
  const [youtube, setYoutube] = useState(existingProfile?.socialLinks.youtube || '');
  const [website, setWebsite] = useState(existingProfile?.socialLinks.website || '');
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsSaving(true);
    try {
      const socialLinks = {
        instagram: instagram.trim(),
        facebook: facebook.trim(),
        youtube: youtube.trim(),
        website: website.trim()
      };

      if (isNew) {
        const created = await createUserProfileAtomic({
          uid,
          username: normalizeUsername(username),
          displayName,
          bio,
          city,
          avatarUrl,
          socialLinks
        });
        onSaved(created);
      } else {
        await updateMyUserProfile(uid, {
          displayName,
          bio,
          city,
          avatarUrl,
          socialLinks
        });
        onSaved({
          ...existingProfile,
          displayName: displayName.trim(),
          bio: bio.trim(),
          city: city.trim(),
          avatarUrl: avatarUrl.trim(),
          socialLinks,
          updatedAt: Date.now()
        });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'प्रोफ़ाइल सेव करने में त्रुटि हुई।');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div
      className="community-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={isNew ? 'Create community profile' : 'Edit community profile'}
    >
      <div className="community-modal-dialog">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
          <h2 style={{ fontSize: '1.15rem', fontWeight: 800, color: '#0f172a' }}>
            {isNew ? 'अपनी @Username प्रोफ़ाइल बनाएं' : 'प्रोफ़ाइल संपादित करें'}
          </h2>
          {!isNew && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close profile editor"
              className="community-touch-icon-btn"
            >
              <X size={20} />
            </button>
          )}
        </div>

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

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '11px' }}>
          <div>
            <label htmlFor="comm-prof-username" className="community-field-label">
              Unique @Username {isNew ? '(a-z, 0-9, _ — बाद में बदला नहीं जाएगा)' : '(स्थायी)'}
            </label>
            <input
              id="comm-prof-username"
              type="text"
              required
              disabled={!isNew}
              className="community-input"
              placeholder="rahul_jaipur"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
            />
          </div>

          <div>
            <label htmlFor="comm-prof-name" className="community-field-label">
              Display Name *
            </label>
            <input
              id="comm-prof-name"
              type="text"
              required
              minLength={2}
              maxLength={50}
              className="community-input"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
            />
          </div>

          <div>
            <label htmlFor="comm-prof-city" className="community-field-label">
              शहर / राज्य (City)
            </label>
            <input
              id="comm-prof-city"
              type="text"
              maxLength={60}
              className="community-input"
              placeholder="उदा: Jaipur, Rajasthan"
              value={city}
              onChange={(e) => setCity(e.target.value)}
            />
          </div>

          <div>
            <label htmlFor="comm-prof-bio" className="community-field-label">
              Bio (अधिकतम 280 अक्षर)
            </label>
            <textarea
              id="comm-prof-bio"
              rows={3}
              maxLength={280}
              className="community-textarea"
              placeholder="अपने बारे में या अपने विषय लिखें..."
              value={bio}
              onChange={(e) => setBio(e.target.value)}
            />
          </div>

          <div>
            <label htmlFor="comm-prof-avatar" className="community-field-label">
              Profile Photo URL (https:// वैकल्पिक)
            </label>
            <input
              id="comm-prof-avatar"
              type="url"
              className="community-input"
              placeholder="https://..."
              value={avatarUrl}
              onChange={(e) => setAvatarUrl(e.target.value)}
            />
          </div>

          <div style={{ borderTop: '1px solid #e2e8f0', paddingTop: '10px' }}>
            <div style={{ fontSize: '0.82rem', fontWeight: 800, color: '#0f172a', marginBottom: '8px' }}>
              Social Links (केवल सुरक्षित https:// लिंक — वैकल्पिक)
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '9px' }}>
              <input
                type="url"
                className="community-input"
                placeholder="https://instagram.com/..."
                aria-label="Instagram URL"
                value={instagram}
                onChange={(e) => setInstagram(e.target.value)}
              />
              <input
                type="url"
                className="community-input"
                placeholder="https://facebook.com/..."
                aria-label="Facebook URL"
                value={facebook}
                onChange={(e) => setFacebook(e.target.value)}
              />
              <input
                type="url"
                className="community-input"
                placeholder="https://youtube.com/@..."
                aria-label="YouTube URL"
                value={youtube}
                onChange={(e) => setYoutube(e.target.value)}
              />
              <input
                type="url"
                className="community-input"
                placeholder="https://yourwebsite.com"
                aria-label="Website URL"
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
              />
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '8px' }}>
            <button type="button" onClick={onClose} className="community-secondary-btn">
              बंद करें
            </button>
            <button type="submit" disabled={isSaving} className="community-primary-btn">
              <Save size={15} />
              <span>{isSaving ? 'सेव हो रहा है...' : 'प्रोफ़ाइल सेव करें'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
