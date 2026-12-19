import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Loader2,
  RotateCcw,
  Save,
  Upload,
  X
} from 'lucide-react';
import { CommunityUserProfile, SocialAccountEntry } from '../../types/community';
import {
  checkUsernameAvailability,
  createUserProfileAtomic,
  updateMyUserProfile,
  uploadMyProfilePhoto
} from '../../services/communityService';
import {
  buildLegacySocialLinksFromAccounts,
  getSocialAccountDedupeKey,
  loadSocialAccounts,
  sanitizeSocialAccountsList,
  saveSocialAccounts
} from '../../services/socialAccountsService';
import {
  createSocialAccountInFirestore,
  deleteSocialAccountInFirestore,
  fetchSocialAccountsFromFirestore,
  mergeSocialAccountsSources,
  migrateLocalSocialAccountsToFirestore,
  syncLegacySocialLinksToUserDoc,
  updateSocialAccountInFirestore
} from '../../services/socialAccountsFirestore';
import { isFirebaseStorageConfigured } from '../../services/firebaseClient';
import {
  normalizeUsername,
  validateOptionalHttpsUrl,
  validateSocialLinks,
  validateUsername
} from '../../utils/communitySafeUtils';
import { getCommunityProfilePath, SITE_ORIGIN } from '../../utils/urlUtils';
import { CommunityAvatar } from './CommunityAvatar';
import { SmartSocialLinksManager } from './SmartSocialLinksManager';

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
  const storageConfigured = isFirebaseStorageConfigured();

  const safeGoogleAvatar = useMemo(() => {
    const res = validateOptionalHttpsUrl(defaultAvatarUrl || '', 500);
    return res.valid ? res.url : '';
  }, [defaultAvatarUrl]);

  const initialAvatar = useMemo(() => {
    const existing = validateOptionalHttpsUrl(existingProfile?.avatarUrl || '', 500);
    if (existing.valid && existing.url) return existing.url;
    return isNew ? safeGoogleAvatar : '';
  }, [existingProfile?.avatarUrl, isNew, safeGoogleAvatar]);

  const [username, setUsername] = useState(existingProfile?.username || '');
  const [displayName, setDisplayName] = useState(
    existingProfile?.displayName || defaultDisplayName || ''
  );
  const [bio, setBio] = useState(existingProfile?.bio || '');
  const [city, setCity] = useState(existingProfile?.city || '');
  const [avatarUrl, setAvatarUrl] = useState(initialAvatar);

  const [socialAccounts, setSocialAccounts] = useState<SocialAccountEntry[]>(() =>
    loadSocialAccounts(uid, existingProfile?.socialLinks, existingProfile?.socialAccounts, {
      isCurrentOwner: true
    })
  );
  const [firestoreSocialAccounts, setFirestoreSocialAccounts] = useState<SocialAccountEntry[]>([]);
  const [firestoreSocialReady, setFirestoreSocialReady] = useState(false);
  const [firestoreSocialNotice, setFirestoreSocialNotice] = useState<string | null>(null);
  const [migratingLocal, setMigratingLocal] = useState(false);
  const [migrationFeedback, setMigrationFeedback] = useState<string | null>(null);
  const [busySocialAccountId, setBusySocialAccountId] = useState<string | null>(null);
  const [socialDraftError, setSocialDraftError] = useState<string | null>(null);

  const [usernameCheckState, setUsernameCheckState] = useState<{
    checking: boolean;
    available: boolean | null;
    message: string | null;
  }>({ checking: false, available: null, message: null });

  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [uploadPercent, setUploadPercent] = useState(0);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const uploadAbortRef = useRef<AbortController | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [isSaving, setIsSaving] = useState(false);
  const [touchedSubmit, setTouchedSubmit] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      uploadAbortRef.current?.abort();
    };
  }, []);

  // Load canonical Firestore users/{uid}/socialAccounts for existing profiles (bounded limit <= 30)
  useEffect(() => {
    if (isNew || !uid) return;
    let cancelled = false;
    (async () => {
      const res = await fetchSocialAccountsFromFirestore(uid);
      if (cancelled) return;
      if (!res.ok) {
        setFirestoreSocialReady(false);
        setFirestoreSocialNotice(
          res.error?.message ||
            'Firestore सोशल खाते अभी लोड नहीं हो सके — स्थानीय खाते सुरक्षित हैं।'
        );
        return;
      }
      setFirestoreSocialAccounts(res.accounts);
      setFirestoreSocialReady(true);
      setFirestoreSocialNotice(null);
      const merged = mergeSocialAccountsSources({
        uid,
        firestoreAccounts: res.accounts,
        legacySocialLinks: existingProfile?.socialLinks,
        isCurrentOwner: true
      });
      setSocialAccounts(merged.merged);
    })();
    return () => {
      cancelled = true;
    };
  }, [existingProfile?.socialLinks, isNew, uid]);

  const socialMergeInfo = useMemo(
    () =>
      mergeSocialAccountsSources({
        uid,
        firestoreAccounts: firestoreSocialReady ? firestoreSocialAccounts : existingProfile?.socialAccounts,
        legacySocialLinks: existingProfile?.socialLinks,
        isCurrentOwner: true,
        includeLocalCache: true
      }),
    [existingProfile?.socialAccounts, existingProfile?.socialLinks, firestoreSocialAccounts, firestoreSocialReady, uid]
  );

  const syncedSocialKeys = useMemo(() => {
    const keys = new Set<string>(socialMergeInfo.syncedKeys);
    for (const acc of firestoreSocialAccounts) {
      keys.add(getSocialAccountDedupeKey(acc.platform, acc.profileUrl, acc.username));
    }
    return keys;
  }, [firestoreSocialAccounts, socialMergeInfo.syncedKeys]);

  const pendingMigrationAccounts = useMemo(() => {
    if (isNew || !firestoreSocialReady) return [];
    const fsKeys = new Set(
      firestoreSocialAccounts.map((acc) =>
        getSocialAccountDedupeKey(acc.platform, acc.profileUrl, acc.username)
      )
    );
    return socialMergeInfo.localOnlyPending.filter(
      (acc) => !fsKeys.has(getSocialAccountDedupeKey(acc.platform, acc.profileUrl, acc.username))
    );
  }, [firestoreSocialAccounts, firestoreSocialReady, isNew, socialMergeInfo.localOnlyPending]);

  const handleConfirmLocalMigration = async () => {
    if (migratingLocal || isNew || !uid) return;
    setMigratingLocal(true);
    setMigrationFeedback(null);
    setError(null);
    try {
      const res = await migrateLocalSocialAccountsToFirestore(uid);
      setFirestoreSocialAccounts(res.accounts);
      const merged = mergeSocialAccountsSources({
        uid,
        firestoreAccounts: res.accounts,
        legacySocialLinks: existingProfile?.socialLinks,
        isCurrentOwner: true
      });
      setSocialAccounts(merged.merged);
      if (res.verified) {
        setMigrationFeedback(
          `सफलतापूर्वक ${res.migratedCount} स्थानीय खाते Firestore प्रोफ़ाइल में सेव व सत्यापित किए गए।`
        );
      } else {
        setMigrationFeedback(
          `${res.migratedCount} खाते सेव हुए, ${res.failed.length} असफल, ${res.skippedOverLimitCount} सीमा से बाहर। स्थानीय बैकअप सुरक्षित रखा गया है।`
        );
      }
    } catch (err) {
      setMigrationFeedback(
        err instanceof Error
          ? `${err.message} स्थानीय बैकअप सुरक्षित रखा गया है।`
          : 'Migration पूरा नहीं हो सका। स्थानीय बैकअप सुरक्षित रखा गया है।'
      );
    } finally {
      setMigratingLocal(false);
    }
  };

  const handleAddSocialAccount = async (entry: SocialAccountEntry): Promise<boolean> => {
    if (isNew || !firestoreSocialReady) {
      setSocialAccounts((prev) => [...prev, entry]);
      return true;
    }
    const created = await createSocialAccountInFirestore(uid, entry, {
      existingAccounts: firestoreSocialAccounts
    });
    const nextFs = [...firestoreSocialAccounts, created];
    setFirestoreSocialAccounts(nextFs);
    const nextMerged = [...socialAccounts.filter((a) => a.id !== created.id), created];
    setSocialAccounts(nextMerged);
    try {
      await syncLegacySocialLinksToUserDoc(uid, nextMerged);
    } catch {
      // Non-fatal: legacy fields also sync on full profile save
    }
    return true;
  };

  const handleUpdateSocialAccount = async (
    accountId: string,
    entry: SocialAccountEntry
  ): Promise<boolean> => {
    const isInFirestore = firestoreSocialAccounts.some((acc) => acc.id === accountId);
    if (isNew || !firestoreSocialReady || !isInFirestore) {
      setSocialAccounts((prev) => prev.map((acc) => (acc.id === accountId ? entry : acc)));
      return true;
    }
    setBusySocialAccountId(accountId);
    try {
      const updated = await updateSocialAccountInFirestore(uid, accountId, entry, {
        existingAccounts: firestoreSocialAccounts
      });
      const nextFs = firestoreSocialAccounts.map((acc) => (acc.id === accountId ? updated : acc));
      setFirestoreSocialAccounts(nextFs);
      const nextMerged = socialAccounts.map((acc) => (acc.id === accountId ? updated : acc));
      setSocialAccounts(nextMerged);
      try {
        await syncLegacySocialLinksToUserDoc(uid, nextMerged);
      } catch {
        // Non-fatal
      }
      return true;
    } finally {
      setBusySocialAccountId(null);
    }
  };

  const handleDeleteSocialAccount = async (accountId: string): Promise<boolean> => {
    const isInFirestore = firestoreSocialAccounts.some((acc) => acc.id === accountId);
    if (isNew || !firestoreSocialReady || !isInFirestore) {
      setSocialAccounts((prev) => prev.filter((acc) => acc.id !== accountId));
      return true;
    }
    setBusySocialAccountId(accountId);
    try {
      await deleteSocialAccountInFirestore(uid, accountId);
      const nextFs = firestoreSocialAccounts.filter((acc) => acc.id !== accountId);
      setFirestoreSocialAccounts(nextFs);
      const nextMerged = socialAccounts.filter((acc) => acc.id !== accountId);
      setSocialAccounts(nextMerged);
      try {
        await syncLegacySocialLinksToUserDoc(uid, nextMerged);
      } catch {
        // Non-fatal
      }
      return true;
    } finally {
      setBusySocialAccountId(null);
    }
  };

  const usernameValidation = useMemo(() => validateUsername(username), [username]);

  const socialLinksObj = useMemo(
    () => buildLegacySocialLinksFromAccounts(socialAccounts),
    [socialAccounts]
  );

  const socialValidation = useMemo(
    () => validateSocialLinks(socialLinksObj),
    [socialLinksObj]
  );

  const cleanDisplayNameLen = displayName.trim().length;
  const displayNameError =
    touchedSubmit && (cleanDisplayNameLen < 2 || cleanDisplayNameLen > 50)
      ? 'Display Name 2 से 50 अक्षरों का होना चाहिए।'
      : null;

  // Debounced live username availability check during profile creation
  useEffect(() => {
    if (!isNew) return;
    const raw = username.trim();
    if (!raw) {
      setUsernameCheckState({ checking: false, available: null, message: null });
      return;
    }
    if (!usernameValidation.valid) {
      setUsernameCheckState({
        checking: false,
        available: false,
        message: usernameValidation.error || 'अमान्य Username'
      });
      return;
    }

    let cancelled = false;
    setUsernameCheckState({ checking: true, available: null, message: null });

    const timer = window.setTimeout(async () => {
      const res = await checkUsernameAvailability(raw);
      if (cancelled) return;
      if (!res.valid) {
        setUsernameCheckState({
          checking: false,
          available: false,
          message: res.error || 'अमान्य Username'
        });
      } else if (res.available === true) {
        setUsernameCheckState({
          checking: false,
          available: true,
          message: `@${res.normalized} उपलब्ध है`
        });
      } else if (res.available === false) {
        setUsernameCheckState({
          checking: false,
          available: false,
          message: res.error || `@${res.normalized} पहले से उपयोग में है।`
        });
      } else {
        setUsernameCheckState({
          checking: false,
          available: null,
          message: null
        });
      }
    }, 350);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [isNew, username, usernameValidation.valid, usernameValidation.error]);

  const handlePhotoFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setPhotoError(null);
    setUploadingPhoto(true);
    setUploadPercent(0);
    uploadAbortRef.current?.abort();
    const controller = new AbortController();
    uploadAbortRef.current = controller;

    try {
      const downloadUrl = await uploadMyProfilePhoto(
        uid,
        file,
        (pct) => setUploadPercent(pct),
        controller.signal
      );
      setAvatarUrl(downloadUrl);
    } catch (err) {
      setPhotoError(
        err instanceof Error
          ? err.message
          : 'फ़ोटो अपलोड नहीं हो सकी। कृपया बाद में पुनः प्रयास करें।'
      );
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSaving || uploadingPhoto) return;

    setTouchedSubmit(true);
    setError(null);

    if (isNew && !usernameValidation.valid) {
      setError(usernameValidation.error || 'कृपया मान्य @Username दर्ज करें।');
      return;
    }
    if (isNew && usernameCheckState.available === false) {
      setError(usernameCheckState.message || 'यह Username पहले से किसी सदस्य के पास है।');
      return;
    }
    if (cleanDisplayNameLen < 2 || cleanDisplayNameLen > 50) {
      setError('Display Name 2 से 50 अक्षरों का होना चाहिए।');
      return;
    }
    if (socialDraftError) {
      setError(socialDraftError);
      return;
    }
    if (!socialValidation.valid) {
      setError(socialValidation.error || 'कृपया मान्य https:// Social Link दर्ज करें।');
      return;
    }

    setIsSaving(true);
    try {
      const sanitizedDraftAccounts = sanitizeSocialAccountsList(socialAccounts);
      const safeLegacyLinks = validateSocialLinks(
        buildLegacySocialLinksFromAccounts(sanitizedDraftAccounts)
      ).sanitized;

      if (isNew) {
        const created = await createUserProfileAtomic({
          uid,
          username: normalizeUsername(username),
          displayName,
          bio,
          city,
          avatarUrl,
          socialLinks: safeLegacyLinks
        });
        const savedSocial = saveSocialAccounts(uid, socialAccounts);
        const migratedNow: SocialAccountEntry[] = [];
        for (const acc of savedSocial.sanitizedAccounts) {
          try {
            const fsAcc = await createSocialAccountInFirestore(uid, acc, {
              existingAccounts: migratedNow
            });
            migratedNow.push(fsAcc);
          } catch {
            // Keep local backup untouched if any subcollection write fails
          }
        }
        onSaved({
          ...created,
          socialAccounts: migratedNow.length > 0 ? migratedNow : savedSocial.sanitizedAccounts
        });
      } else {
        const sanitized = await updateMyUserProfile(uid, {
          displayName,
          bio,
          city,
          avatarUrl,
          socialLinks: safeLegacyLinks
        });
        const savedLocalOnly = (() => {
          if (!firestoreSocialReady) {
            return { sanitizedAccounts: sanitizedDraftAccounts };
          }
          const fsKeys = new Set(
            firestoreSocialAccounts.map((acc) =>
              getSocialAccountDedupeKey(acc.platform, acc.profileUrl, acc.username)
            )
          );
          const localOnlyAccounts = sanitizedDraftAccounts.filter(
            (acc) => !fsKeys.has(getSocialAccountDedupeKey(acc.platform, acc.profileUrl, acc.username))
          );
          if (localOnlyAccounts.length > 0) {
            saveSocialAccounts(uid, localOnlyAccounts);
          }
          return { sanitizedAccounts: sanitizedDraftAccounts };
        })();
        onSaved({
          ...existingProfile,
          ...sanitized,
          socialAccounts: savedLocalOnly.sanitizedAccounts,
          updatedAt: Date.now()
        });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'प्रोफ़ाइल सेव करने में त्रुटि हुई।');
    } finally {
      setIsSaving(false);
    }
  };

  const previewUsername = normalizeUsername(username);
  const publicProfilePreviewUrl =
    previewUsername && usernameValidation.valid
      ? `${SITE_ORIGIN}${getCommunityProfilePath(previewUsername)}`
      : `${SITE_ORIGIN}/community/@sunil.saini`;

  return (
    <div
      className="community-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={isNew ? 'Create community profile' : 'Edit community profile'}
    >
      <div className="community-modal-dialog">
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '10px',
            marginBottom: '12px'
          }}
        >
          <h2 style={{ fontSize: '1.15rem', fontWeight: 800, color: '#24213A', minWidth: 0 }}>
            {isNew ? 'अपनी कम्युनिटी प्रोफ़ाइल पूरी करें' : 'प्रोफ़ाइल संपादित करें'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close profile editor"
            className="community-touch-icon-btn"
          >
            <X size={20} />
          </button>
        </div>

        {error && (
          <div className="community-composer-error" role="alert">
            {error}
          </div>
        )}

        <form
          onSubmit={handleSubmit}
          noValidate
          style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}
        >
          {/* 1. Username (required) */}
          <div>
            <label htmlFor="comm-prof-username" className="community-field-label">
              अपना Username चुनें *{' '}
              <span style={{ fontWeight: 600, color: '#85819A' }}>
                {isNew ? '(बाद में बदला नहीं जाएगा)' : '(स्थायी)'}
              </span>
            </label>
            <input
              id="comm-prof-username"
              type="text"
              required
              disabled={!isNew}
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              autoComplete="username"
              className="community-input"
              placeholder="sunil.saini"
              aria-describedby="comm-prof-username-hint"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
            />
            <p
              id="comm-prof-username-hint"
              style={{ fontSize: '0.75rem', color: '#5A5572', marginTop: '5px', lineHeight: 1.5 }}
            >
              केवल username/handle लिखें (उदा: <code>sunil.saini</code>; <code>sainiwalaa</code> / <code>admin</code> जैसे ब्रांड नाम आरक्षित हैं) — वेबसाइट या प्रोफ़ाइल लिंक यहाँ न डालें। केवल <code>a-z</code>, <code>0-9</code>, <code>_</code> और <code>.</code> (3–30 अक्षर)।
            </p>
            <div className="community-username-preview" aria-live="polite">
              <span>आपका प्रोफ़ाइल URL (स्वतः बनेगा): </span>
              <code>{publicProfilePreviewUrl}</code>
            </div>
            {isNew && username.trim() && (
              <div
                className={`community-inline-feedback ${
                  usernameCheckState.checking
                    ? 'neutral'
                    : usernameCheckState.available === true
                      ? 'success'
                      : usernameCheckState.available === false
                        ? 'error'
                        : 'neutral'
                }`}
              >
                {usernameCheckState.checking ? (
                  <>
                    <Loader2 size={13} className="comm-spin" />
                    <span>उपलब्धता जाँची जा रही है...</span>
                  </>
                ) : usernameCheckState.available === true ? (
                  <>
                    <CheckCircle2 size={13} />
                    <span>{usernameCheckState.message}</span>
                  </>
                ) : usernameCheckState.message ? (
                  <span>{usernameCheckState.message}</span>
                ) : null}
              </div>
            )}
          </div>

          {/* 2. Display Name (required) */}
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
              placeholder="उदा: सुनील सैनी"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
            />
            {displayNameError && <p className="community-field-error">{displayNameError}</p>}
          </div>

          {/* 3. City / State (optional) */}
          <div>
            <label htmlFor="comm-prof-city" className="community-field-label">
              शहर / राज्य (वैकल्पिक)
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

          {/* 4. Profile Photo (optional) */}
          <div>
            <span className="community-field-label">प्रोफ़ाइल फोटो (वैकल्पिक)</span>
            <div className="community-photo-box">
              <CommunityAvatar
                name={displayName || defaultDisplayName || 'S'}
                avatarUrl={avatarUrl}
                size={52}
              />
              <div style={{ flex: 1, minWidth: 0 }}>
                {storageConfigured ? (
                  <>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handlePhotoFileChange}
                      style={{ display: 'none' }}
                    />
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                      <button
                        type="button"
                        disabled={uploadingPhoto}
                        onClick={() => fileInputRef.current?.click()}
                        className="community-secondary-btn"
                      >
                        {uploadingPhoto ? (
                          <Loader2 size={14} className="comm-spin" />
                        ) : (
                          <Upload size={14} />
                        )}
                        <span>
                          {uploadingPhoto
                            ? `अपलोड ${uploadPercent}%`
                            : 'फ़ोटो अपलोड करें'}
                        </span>
                      </button>
                      {avatarUrl && (
                        <button
                          type="button"
                          onClick={() => setAvatarUrl('')}
                          className="community-secondary-btn"
                        >
                          <RotateCcw size={13} />
                          <span>डिफ़ॉल्ट रखें</span>
                        </button>
                      )}
                    </div>
                    <p style={{ fontSize: '0.74rem', color: '#85819A', marginTop: '6px' }}>
                      केवल JPG, PNG या WebP (अधिकतम 2 MB)
                    </p>
                  </>
                ) : (
                  <div>
                    {(safeGoogleAvatar || avatarUrl) && (
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginBottom: '8px' }}>
                        {safeGoogleAvatar && avatarUrl !== safeGoogleAvatar && (
                          <button
                            type="button"
                            onClick={() => setAvatarUrl(safeGoogleAvatar)}
                            className="community-secondary-btn"
                          >
                            Google फ़ोटो उपयोग करें
                          </button>
                        )}
                        {avatarUrl && (
                          <button
                            type="button"
                            onClick={() => setAvatarUrl('')}
                            className="community-secondary-btn"
                          >
                            डिफ़ॉल्ट अवतार रखें
                          </button>
                        )}
                      </div>
                    )}
                    <p style={{ fontSize: '0.77rem', color: '#5A5572', lineHeight: 1.5 }}>
                      प्रोफ़ाइल फोटो अपलोड की सुविधा जल्द उपलब्ध होगी। फिलहाल आपका Google प्रोफ़ाइल फोटो या SAINIWALAA डिफ़ॉल्ट अवतार इस्तेमाल होगा।
                    </p>
                  </div>
                )}
                {photoError && <p className="community-field-error">{photoError}</p>}
              </div>
            </div>
          </div>

          {/* 5. Bio (optional) */}
          <div>
            <div className="community-label-with-counter">
              <label htmlFor="comm-prof-bio" className="community-field-label" style={{ marginBottom: 0 }}>
                Bio (वैकल्पिक — अधिकतम 280 अक्षर)
              </label>
              <span className={`community-char-counter ${bio.length > 280 ? 'over' : ''}`}>
                {bio.length}/280
              </span>
            </div>
            <textarea
              id="comm-prof-bio"
              rows={3}
              maxLength={280}
              className="community-textarea"
              placeholder="अपने बारे में या अपने पसंदीदा विषय लिखें..."
              value={bio}
              onChange={(e) => setBio(e.target.value)}
            />
          </div>

          {/* 6. Smart Social Media Profiles (optional) */}
          <div
            className="community-social-grid community-social-section-shell"
            style={{ borderTop: '1px solid #EAE6F2', paddingTop: '12px' }}
          >
            <SmartSocialLinksManager
              accounts={socialAccounts}
              onChange={setSocialAccounts}
              onPendingValidationError={setSocialDraftError}
              syncedKeys={isNew ? undefined : syncedSocialKeys}
              onAddAccount={isNew ? undefined : handleAddSocialAccount}
              onUpdateAccount={isNew ? undefined : handleUpdateSocialAccount}
              onDeleteAccount={isNew ? undefined : handleDeleteSocialAccount}
              busyAccountId={busySocialAccountId}
              migrationBanner={
                <>
                  {firestoreSocialNotice && (
                    <div className="community-social-hint-box is-warning" role="status">
                      <span>{firestoreSocialNotice}</span>
                    </div>
                  )}
                  {pendingMigrationAccounts.length > 0 && (
                    <div className="community-social-hint-box is-info" role="region" aria-label="Migrate local social accounts">
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', width: '100%' }}>
                        <span>
                          इस डिवाइस पर {pendingMigrationAccounts.length} स्थानीय सोशल खाते मिले जो अभी सार्वजनिक Firestore प्रोफ़ाइल में सेव नहीं हैं। आपकी पुष्टि के बिना इन्हें बदला या हटाया नहीं जाएगा।
                        </span>
                        <div>
                          <button
                            type="button"
                            disabled={migratingLocal}
                            onClick={() => void handleConfirmLocalMigration()}
                            className="community-secondary-btn"
                          >
                            {migratingLocal ? 'Migration जारी...' : `Firestore में Migrate करें (${pendingMigrationAccounts.length})`}
                          </button>
                        </div>
                      </div>
                    </div>
                  )}
                  {migrationFeedback && (
                    <div className="community-social-hint-box is-info" role="status">
                      <span>{migrationFeedback}</span>
                    </div>
                  )}
                </>
              }
            />
          </div>

          <div className="community-modal-actions">
            <button type="button" onClick={onClose} className="community-secondary-btn">
              बंद करें
            </button>
            <button
              type="submit"
              disabled={isSaving || uploadingPhoto}
              className="community-primary-btn"
            >
              <Save size={15} />
              <span>{isSaving ? 'सेव हो रहा है...' : 'प्रोफ़ाइल सेव करें'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
