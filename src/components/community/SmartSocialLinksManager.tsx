import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Edit3,
  ExternalLink,
  Info,
  Loader2,
  Plus,
  RefreshCw,
  Trash2,
  X
} from 'lucide-react';
import {
  SocialAccountEntry,
  SocialDiscoveryStatus,
  SocialPlatformId
} from '../../types/community';
import {
  MAX_SOCIAL_ACCOUNTS,
  SOCIAL_UNAVAILABLE_MESSAGE,
  buildSocialAccountId,
  detectSocialPlatform,
  fetchPublicSocialProfile,
  getLocalOnlySocialAccountIds,
  getSocialAccountDedupeKey,
  isAllowedGitHubAvatarUrl,
  isExtendedAccountOutsideLegacy,
  isWhatsAppPhoneUrl,
  maskWhatsAppDisplayLabel
} from '../../services/socialAccountsService';
import { SOCIAL_PLATFORM_ORDER, SOCIAL_PLATFORMS, SocialBrandIcon } from './SocialBrandIcon';

interface SmartSocialLinksManagerProps {
  accounts: SocialAccountEntry[];
  onChange: (nextAccounts: SocialAccountEntry[]) => void;
  onPendingValidationError?: (message: string | null) => void;
  syncedKeys?: Set<string>;
  migrationBanner?: React.ReactNode;
  onAddAccount?: (entry: SocialAccountEntry) => Promise<boolean>;
  onUpdateAccount?: (accountId: string, entry: SocialAccountEntry) => Promise<boolean>;
  onDeleteAccount?: (accountId: string) => Promise<boolean>;
  busyAccountId?: string | null;
}

function getStatusBadgeMeta(status: SocialDiscoveryStatus): {
  label: string;
  className: string;
} {
  switch (status) {
    case 'verified':
      return { label: 'Public handle found (GitHub API)', className: 'is-info' };
    case 'checking':
      return { label: 'जाँच जारी...', className: 'is-checking' };
    case 'not-found':
      return { label: 'Account Not Found', className: 'is-error' };
    case 'rate-limited':
      return { label: 'API Limit — Link Ready', className: 'is-warning' };
    case 'invalid':
      return { label: 'Invalid Format', className: 'is-error' };
    case 'format-valid':
      return { label: 'Format Valid', className: 'is-info' };
    case 'url-generated':
      return { label: 'Profile URL Ready', className: 'is-info' };
    case 'unavailable':
    default:
      return { label: 'Discovery Unavailable', className: 'is-neutral' };
  }
}

export const SmartSocialLinksManager: React.FC<SmartSocialLinksManagerProps> = ({
  accounts,
  onChange,
  onPendingValidationError,
  syncedKeys,
  migrationBanner,
  onAddAccount,
  onUpdateAccount,
  onDeleteAccount,
  busyAccountId
}) => {
  const [rawInput, setRawInput] = useState('');
  const [manualPlatform, setManualPlatform] = useState<SocialPlatformId | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [whatsappConsent, setWhatsappConsent] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [savingDraft, setSavingDraft] = useState(false);
  const [brokenAvatarUrls, setBrokenAvatarUrls] = useState<Record<string, boolean>>({});

  const [discoveryState, setDiscoveryState] = useState<{
    key: string;
    loading: boolean;
    status: SocialDiscoveryStatus;
    displayName?: string;
    avatarUrl?: string;
    discoverySource?: string;
    note?: string;
    followersCount?: number;
    publicReposCount?: number;
  }>({ key: '', loading: false, status: 'idle' });

  const abortRef = useRef<AbortController | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const detection = useMemo(
    () => detectSocialPlatform(rawInput, manualPlatform),
    [rawInput, manualPlatform]
  );

  const effectivePlatform = detection.platform || manualPlatform;
  const activeUrl = detection.parsedUrl;
  const activeUsername = detection.extractedUsername;
  const currentLookupKey =
    effectivePlatform && activeUrl ? `${effectivePlatform}::${activeUrl}` : '';

  const isDuplicate = useMemo(() => {
    if (!effectivePlatform || !activeUrl) return false;
    const targetKey = getSocialAccountDedupeKey(effectivePlatform, activeUrl, activeUsername);
    return accounts.some(
      acc =>
        acc.id !== editingId &&
        getSocialAccountDedupeKey(acc.platform, acc.profileUrl, acc.username) === targetKey
    );
  }, [accounts, activeUrl, activeUsername, editingId, effectivePlatform]);

  const localOnlyIds = useMemo(() => {
    if (syncedKeys) {
      const unsynced = new Set<string>();
      for (const acc of accounts) {
        const key = getSocialAccountDedupeKey(acc.platform, acc.profileUrl, acc.username);
        if (!syncedKeys.has(key)) {
          unsynced.add(acc.id);
        }
      }
      return unsynced;
    }
    return getLocalOnlySocialAccountIds(accounts);
  }, [accounts, syncedKeys]);

  const extendedPendingRules = useMemo(
    () => (syncedKeys ? localOnlyIds.size > 0 : isExtendedAccountOutsideLegacy(accounts)),
    [accounts, localOnlyIds.size, syncedKeys]
  );

  const requiresWhatsAppConsent =
    effectivePlatform === 'whatsapp' &&
    Boolean(detection.containsPhoneNumber) &&
    !whatsappConsent;

  useEffect(() => {
    if (!onPendingValidationError) return;
    if (rawInput.trim() && detection.error) {
      onPendingValidationError(detection.error);
    } else {
      onPendingValidationError(null);
    }
  }, [detection.error, onPendingValidationError, rawInput]);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  // Debounced auto-discovery ONLY for platforms with an authorized public API (GitHub)
  useEffect(() => {
    if (!effectivePlatform || !activeUrl || detection.error || detection.requiresPlatformSelection) {
      abortRef.current?.abort();
      setDiscoveryState({ key: '', loading: false, status: 'idle' });
      return;
    }

    const meta = SOCIAL_PLATFORMS[effectivePlatform];
    if (!meta.hasAuthorizedPublicApi) {
      abortRef.current?.abort();
      setDiscoveryState({
        key: currentLookupKey,
        loading: false,
        status: 'unavailable',
        note: SOCIAL_UNAVAILABLE_MESSAGE
      });
      return;
    }

    let cancelled = false;
    const timer = window.setTimeout(async () => {
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;
      setDiscoveryState({
        key: currentLookupKey,
        loading: true,
        status: 'checking',
        note: 'आधिकारिक API से प्रोफ़ाइल जाँची जा रही है...'
      });

      const res = await fetchPublicSocialProfile(effectivePlatform, activeUrl, {
        signal: controller.signal
      });
      if (cancelled || controller.signal.aborted) return;

      setDiscoveryState({
        key: currentLookupKey,
        loading: false,
        status: res.discoveryStatus,
        displayName: res.displayName,
        avatarUrl: res.avatarUrl,
        discoverySource: res.discoverySource,
        note: res.discoveryNote,
        followersCount: res.followersCount,
        publicReposCount: res.publicReposCount
      });
    }, 520);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [activeUrl, currentLookupKey, detection.error, detection.requiresPlatformSelection, effectivePlatform]);

  const handleManualFetch = async () => {
    setActionError(null);
    if (!rawInput.trim()) {
      setActionError('कृपया पहले Username या Profile Link दर्ज करें।');
      return;
    }
    if (detection.requiresPlatformSelection || !effectivePlatform) {
      setActionError('कृपया नीचे से सही सोशल मीडिया प्लेटफॉर्म चुनें।');
      return;
    }
    if (detection.error || !activeUrl) {
      setActionError(detection.error || 'कृपया मान्य Username या https:// लिंक दर्ज करें।');
      return;
    }

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setDiscoveryState({
      key: currentLookupKey,
      loading: true,
      status: 'checking',
      note: 'प्रोफ़ाइल जानकारी जाँची जा रही है...'
    });

    const res = await fetchPublicSocialProfile(effectivePlatform, activeUrl, {
      signal: controller.signal
    });
    if (controller.signal.aborted) return;

    setDiscoveryState({
      key: currentLookupKey,
      loading: false,
      status: res.discoveryStatus,
      displayName: res.displayName,
      avatarUrl: res.avatarUrl,
      discoverySource: res.discoverySource,
      note: res.discoveryNote,
      followersCount: res.followersCount,
      publicReposCount: res.publicReposCount
    });
  };

  const resetDraft = () => {
    abortRef.current?.abort();
    setRawInput('');
    setManualPlatform(null);
    setEditingId(null);
    setWhatsappConsent(false);
    setActionError(null);
    setDiscoveryState({ key: '', loading: false, status: 'idle' });
  };

  const handleAddOrUpdate = async () => {
    setActionError(null);
    if (savingDraft) return;

    if (!editingId && accounts.length >= MAX_SOCIAL_ACCOUNTS) {
      setActionError(`अधिकतम ${MAX_SOCIAL_ACCOUNTS} सोशल अकाउंट ही जोड़े जा सकते हैं।`);
      return;
    }
    if (!rawInput.trim()) {
      setActionError('कृपया Username या Social Media Profile Link दर्ज करें।');
      return;
    }
    if (detection.requiresPlatformSelection || !effectivePlatform) {
      setActionError('प्लेटफॉर्म पहचाना नहीं जा सका — कृपया सही प्लेटफॉर्म चुनें।');
      return;
    }
    if (detection.error || !activeUrl) {
      setActionError(detection.error || 'कृपया मान्य Username या https:// Profile Link दर्ज करें।');
      return;
    }
    if (effectivePlatform === 'whatsapp' && detection.containsPhoneNumber && !whatsappConsent) {
      setActionError('WhatsApp नंबर सार्वजनिक रूप से साझा करने से पहले सहमति checkbox चुनें।');
      return;
    }
    if (isDuplicate) {
      setActionError('यह सोशल अकाउंट पहले से जोड़ा जा चुका है।');
      return;
    }

    const editingOriginal = editingId ? accounts.find(a => a.id === editingId) : undefined;
    if (editingOriginal && editingOriginal.platform !== effectivePlatform) {
      setActionError('मौजूदा अकाउंट का प्लेटफॉर्म बदला नहीं जा सकता। नया अकाउंट जोड़ने के लिए पहले इसे हटाएं।');
      return;
    }

    const matchedDiscovery = discoveryState.key === currentLookupKey ? discoveryState : null;
    const finalStatus: SocialDiscoveryStatus =
      matchedDiscovery && matchedDiscovery.status !== 'idle' && matchedDiscovery.status !== 'checking'
        ? matchedDiscovery.status
        : SOCIAL_PLATFORMS[effectivePlatform].hasAuthorizedPublicApi
          ? 'url-generated'
          : 'unavailable';

    const entry: SocialAccountEntry = {
      id: editingId || buildSocialAccountId(effectivePlatform, activeUsername),
      platform: effectivePlatform,
      username: activeUsername,
      profileUrl: activeUrl,
      displayName: matchedDiscovery?.status === 'verified' ? matchedDiscovery.displayName : undefined,
      avatarUrl: matchedDiscovery?.status === 'verified' ? matchedDiscovery.avatarUrl : undefined,
      discoveryStatus: finalStatus,
      discoverySource: matchedDiscovery?.status === 'verified' ? matchedDiscovery.discoverySource : undefined,
      discoveryNote:
        matchedDiscovery?.note ||
        (SOCIAL_PLATFORMS[effectivePlatform].hasAuthorizedPublicApi
          ? 'Profile link तैयार है।'
          : SOCIAL_UNAVAILABLE_MESSAGE),
      followersCount: matchedDiscovery?.status === 'verified' ? matchedDiscovery.followersCount : undefined,
      publicReposCount: matchedDiscovery?.status === 'verified' ? matchedDiscovery.publicReposCount : undefined,
      whatsappPhoneConsent:
        effectivePlatform === 'whatsapp' && detection.containsPhoneNumber ? true : undefined,
      isLegacySynced: ['instagram', 'facebook', 'youtube', 'website'].includes(effectivePlatform),
      updatedAt: Date.now()
    };

    if (editingId && onUpdateAccount) {
      setSavingDraft(true);
      try {
        const ok = await onUpdateAccount(editingId, entry);
        if (ok) resetDraft();
      } catch (err) {
        setActionError(err instanceof Error ? err.message : 'अकाउंट अपडेट नहीं हो सका।');
      } finally {
        setSavingDraft(false);
      }
      return;
    }

    if (!editingId && onAddAccount) {
      setSavingDraft(true);
      try {
        const ok = await onAddAccount(entry);
        if (ok) resetDraft();
      } catch (err) {
        setActionError(err instanceof Error ? err.message : 'अकाउंट सेव नहीं हो सका।');
      } finally {
        setSavingDraft(false);
      }
      return;
    }

    if (editingId) {
      onChange(accounts.map(acc => (acc.id === editingId ? entry : acc)));
    } else {
      onChange([...accounts, entry]);
    }
    resetDraft();
  };

  const handleEdit = (acc: SocialAccountEntry) => {
    setActionError(null);
    setEditingId(acc.id);
    setManualPlatform(acc.platform);
    setRawInput(acc.profileUrl);
    setWhatsappConsent(Boolean(acc.whatsappPhoneConsent));
    setDiscoveryState({
      key: `${acc.platform}::${acc.profileUrl}`,
      loading: false,
      status: acc.discoveryStatus,
      displayName: acc.displayName,
      avatarUrl: acc.avatarUrl,
      discoverySource: acc.discoverySource,
      note: acc.discoveryNote,
      followersCount: acc.followersCount,
      publicReposCount: acc.publicReposCount
    });
    inputRef.current?.focus();
  };

  const handleRemove = async (id: string) => {
    setActionError(null);
    if (onDeleteAccount) {
      try {
        const ok = await onDeleteAccount(id);
        if (ok && editingId === id) resetDraft();
      } catch (err) {
        setActionError(err instanceof Error ? err.message : 'अकाउंट हटाया नहीं जा सका।');
      }
      return;
    }
    if (editingId === id) resetDraft();
    onChange(accounts.filter(acc => acc.id !== id));
  };

  const handleInputChange = (val: string) => {
    setRawInput(val);
    setActionError(null);
    const nextDetect = detectSocialPlatform(val, null);
    if (nextDetect.inputKind === 'url' && nextDetect.platform) {
      setManualPlatform(nextDetect.platform);
    }
    if (!nextDetect.containsPhoneNumber) {
      setWhatsappConsent(false);
    }
  };

  const previewBadge = getStatusBadgeMeta(
    discoveryState.key === currentLookupKey ? discoveryState.status : activeUrl ? 'url-generated' : 'format-valid'
  );

  return (
    <div className="community-social-manager">
      <div className="community-social-manager-header">
        <div>
          <div className="community-social-manager-title">
            Smart Social Media Profiles (पूरी तरह वैकल्पिक)
          </div>
          <p className="community-social-manager-subtitle">
            Username लिखें या प्रोफ़ाइल लिंक पेस्ट करें — प्लेटफॉर्म की पहचान व लिंक अपने-आप बनेगा। एक ही प्लेटफॉर्म के कई अकाउंट जोड़े जा सकते हैं।
          </p>
        </div>
      </div>

      {migrationBanner}

      {/* Universal Smart Input */}
      <div className="community-social-universal-row">
        <div className="community-social-input-wrap">
          <span className="community-social-input-icon" aria-hidden="true">
            {effectivePlatform ? (
              <SocialBrandIcon platform={effectivePlatform} size={18} />
            ) : (
              <SocialBrandIcon platform="website" size={18} />
            )}
          </span>
          <input
            ref={inputRef}
            id="comm-smart-social-input"
            type="text"
            className="community-input community-social-universal-input"
            aria-label="Universal social media username or profile link"
            placeholder="अपना Username या Social Media Profile Link डालें"
            value={rawInput}
            onChange={(e) => handleInputChange(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                void handleAddOrUpdate();
              }
            }}
          />
          {rawInput && (
            <button
              type="button"
              onClick={resetDraft}
              aria-label="Clear social input"
              className="community-social-clear-btn"
            >
              <X size={16} />
            </button>
          )}
        </div>
        <button
          type="button"
          onClick={() => void handleManualFetch()}
          disabled={!rawInput.trim() || discoveryState.loading}
          className="community-secondary-btn community-social-fetch-btn"
        >
          {discoveryState.loading ? <Loader2 size={14} className="comm-spin" /> : <RefreshCw size={14} />}
          <span>Fetch Profile</span>
        </button>
      </div>

      {/* Platform Selector Grid (preserves community-social-grid class) */}
      <div className="community-social-grid community-social-platform-picker" role="group" aria-label="Select social platform">
        {SOCIAL_PLATFORM_ORDER.map((pid) => {
          const meta = SOCIAL_PLATFORMS[pid];
          const isSelected = effectivePlatform === pid;
          return (
            <button
              key={pid}
              type="button"
              disabled={Boolean(editingId && !isSelected)}
              aria-pressed={isSelected}
              onClick={() => {
                if (editingId) return;
                setManualPlatform(isSelected ? null : pid);
                setActionError(null);
              }}
              className={`community-platform-chip ${isSelected ? 'active' : ''}`}
              style={{
                borderColor: isSelected ? meta.color : undefined,
                backgroundColor: isSelected ? meta.softBg : undefined
              }}
            >
              <SocialBrandIcon platform={pid} size={16} />
              <span>{meta.shortLabel}</span>
            </button>
          );
        })}
      </div>

      {/* Ambiguous / Error / Privacy notices */}
      {rawInput.trim() && detection.requiresPlatformSelection && !manualPlatform && (
        <div className="community-social-hint-box is-warning" role="status">
          <Info size={15} />
          <span>
            {detection.inputKind === 'phone'
              ? 'यह नंबर जैसा लग रहा है। कृपया WhatsApp चुनें (सार्वजनिक सहमति आवश्यक है) या पूरा प्रोफ़ाइल लिंक डालें।'
              : 'प्लेटफॉर्म की स्वतः पहचान नहीं हो सकी — कृपया ऊपर से सही प्लेटफॉर्म चुनें।'}
          </span>
        </div>
      )}

      {rawInput.trim() && detection.error && (
        <div className="community-social-hint-box is-error" role="alert">
          <AlertCircle size={15} />
          <span>{detection.error}</span>
        </div>
      )}

      {actionError && (
        <div className="community-social-hint-box is-error" role="alert">
          <AlertCircle size={15} />
          <span>{actionError}</span>
        </div>
      )}

      {/* Live Profile Preview Card */}
      {effectivePlatform && activeUrl && !detection.error && (
        <div className="community-social-preview-card" aria-live="polite">
          <div className="community-social-preview-top">
            <div
              className="community-social-preview-avatar-box"
              style={{
                backgroundColor: SOCIAL_PLATFORMS[effectivePlatform].softBg,
                borderColor: SOCIAL_PLATFORMS[effectivePlatform].borderColor
              }}
            >
              {discoveryState.key === currentLookupKey &&
              discoveryState.status === 'verified' &&
              discoveryState.avatarUrl &&
              isAllowedGitHubAvatarUrl(discoveryState.avatarUrl) &&
              !brokenAvatarUrls[discoveryState.avatarUrl] ? (
                <img
                  src={discoveryState.avatarUrl}
                  alt={discoveryState.displayName || activeUsername}
                  className="community-social-preview-avatar-img"
                  referrerPolicy="no-referrer"
                  onError={() => {
                    const failedUrl = discoveryState.avatarUrl;
                    if (failedUrl) {
                      setBrokenAvatarUrls(prev => ({ ...prev, [failedUrl]: true }));
                    }
                  }}
                />
              ) : (
                <SocialBrandIcon platform={effectivePlatform} size={22} />
              )}
            </div>

            <div style={{ minWidth: 0, flex: 1 }}>
              <div className="community-social-preview-heading">
                <span className="community-social-preview-platform">
                  {SOCIAL_PLATFORMS[effectivePlatform].label}
                </span>
                <span className={`community-social-status-pill ${previewBadge.className}`}>
                  {discoveryState.loading ? (
                    <Loader2 size={11} className="comm-spin" />
                  ) : discoveryState.status === 'verified' ? (
                    <Info size={11} aria-hidden="true" />
                  ) : null}
                  <span>{previewBadge.label}</span>
                </span>
              </div>

              {discoveryState.key === currentLookupKey &&
                discoveryState.status === 'verified' &&
                discoveryState.displayName && (
                  <div className="community-social-preview-name">
                    {discoveryState.displayName}
                  </div>
                )}

              <div className="community-social-preview-handle">
                {effectivePlatform === 'whatsapp' && detection.containsPhoneNumber
                  ? maskWhatsAppDisplayLabel(activeUrl, whatsappConsent)
                  : activeUsername.startsWith('@') || effectivePlatform === 'website'
                    ? activeUsername
                    : `@${activeUsername}`}
              </div>

              {requiresWhatsAppConsent ? (
                <span
                  className="community-social-preview-url is-disabled"
                  aria-disabled="true"
                >
                  <span>https://wa.me/••••••• (Consent आवश्यक)</span>
                </span>
              ) : (
                <a
                  href={activeUrl}
                  target="_blank"
                  rel="noopener noreferrer ugc"
                  className="community-social-preview-url"
                >
                  <span>{activeUrl}</span>
                  <ExternalLink size={12} />
                </a>
              )}

              {discoveryState.key === currentLookupKey && discoveryState.note && (
                <p className="community-social-preview-note">{discoveryState.note}</p>
              )}

              {discoveryState.key === currentLookupKey &&
                discoveryState.status === 'verified' &&
                typeof discoveryState.publicReposCount === 'number' && (
                  <div className="community-social-preview-stats">
                    <span>Public Repos: {discoveryState.publicReposCount}</span>
                    {typeof discoveryState.followersCount === 'number' && (
                      <span>• Followers: {discoveryState.followersCount}</span>
                    )}
                  </div>
                )}
            </div>
          </div>

          {effectivePlatform === 'whatsapp' && detection.containsPhoneNumber && (
            <label className="community-social-consent-row">
              <input
                type="checkbox"
                checked={whatsappConsent}
                onChange={(e) => setWhatsappConsent(e.target.checked)}
              />
              <span>
                मैं सार्वजनिक रूप से अपना WhatsApp नंबर/लिंक कम्युनिटी प्रोफ़ाइल पर दिखाने की सहमति देता/देती हूँ।
              </span>
            </label>
          )}

          {isDuplicate && (
            <div className="community-social-hint-box is-warning" role="status">
              <Info size={14} />
              <span>यह अकाउंट पहले से आपकी सूची में मौजूद है। अलग username वाला दूसरा अकाउंट जोड़ा जा सकता है।</span>
            </div>
          )}

          <div className="community-social-preview-actions">
            {requiresWhatsAppConsent ? (
              <button
                type="button"
                disabled
                aria-disabled="true"
                className="community-secondary-btn"
              >
                <ExternalLink size={14} />
                <span>Open Profile</span>
              </button>
            ) : (
              <a
                href={activeUrl}
                target="_blank"
                rel="noopener noreferrer ugc"
                className="community-secondary-btn"
              >
                <ExternalLink size={14} />
                <span>Open Profile</span>
              </a>
            )}
            <button
              type="button"
              disabled={isDuplicate || savingDraft}
              onClick={() => void handleAddOrUpdate()}
              className="community-primary-btn"
            >
              {savingDraft ? <Loader2 size={15} className="comm-spin" /> : <Plus size={15} />}
              <span>
                {savingDraft
                  ? 'सेव हो रहा है...'
                  : editingId
                    ? 'Save Account Update'
                    : 'Add Social Account'}
              </span>
            </button>
            {editingId && (
              <button type="button" onClick={resetDraft} className="community-secondary-btn">
                Cancel Edit
              </button>
            )}
          </div>
        </div>
      )}

      {/* Saved Accounts List */}
      {accounts.length > 0 && (
        <div className="community-social-saved-list" aria-label="Added social accounts">
          <div className="community-social-saved-title">
            जोड़े गए सोशल अकाउंट ({accounts.length})
          </div>
          {accounts.map((acc) => {
            const meta = SOCIAL_PLATFORMS[acc.platform];
            const badge = getStatusBadgeMeta(acc.discoveryStatus);
            const displayHandle =
              acc.platform === 'whatsapp' && acc.whatsappPhoneConsent
                ? maskWhatsAppDisplayLabel(acc.profileUrl, true)
                : acc.username.startsWith('@') || acc.platform === 'website'
                  ? acc.username
                  : `@${acc.username}`;
            const isLocalOnly = localOnlyIds.has(acc.id);
            const isUnconsentedWa =
              acc.platform === 'whatsapp' &&
              isWhatsAppPhoneUrl(acc.profileUrl) &&
              !acc.whatsappPhoneConsent;
            const hasSafeSavedAvatar =
              acc.discoveryStatus === 'verified' &&
              Boolean(acc.avatarUrl) &&
              isAllowedGitHubAvatarUrl(acc.avatarUrl) &&
              !brokenAvatarUrls[acc.avatarUrl!];
            return (
              <div key={acc.id} className="community-social-saved-card">
                <div
                  className="community-social-saved-icon"
                  style={{
                    backgroundColor: meta.softBg,
                    borderColor: meta.borderColor
                  }}
                >
                  {hasSafeSavedAvatar ? (
                    <img
                      src={acc.avatarUrl}
                      alt={acc.displayName || acc.username}
                      className="community-social-preview-avatar-img"
                      referrerPolicy="no-referrer"
                      onError={() => {
                        const failedUrl = acc.avatarUrl;
                        if (failedUrl) {
                          setBrokenAvatarUrls(prev => ({ ...prev, [failedUrl]: true }));
                        }
                      }}
                    />
                  ) : (
                    <SocialBrandIcon platform={acc.platform} size={18} />
                  )}
                </div>
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div className="community-social-preview-heading">
                    <span className="community-social-saved-platform">{meta.label}</span>
                    <span className={`community-social-status-pill ${badge.className}`}>
                      {badge.label}
                    </span>
                    {isLocalOnly && (
                      <span className="community-local-only-pill">
                        Local only — not yet public
                      </span>
                    )}
                  </div>
                  <div className="community-social-saved-handle">
                    {acc.displayName ? `${acc.displayName} · ` : ''}
                    {displayHandle}
                  </div>
                  {isUnconsentedWa ? (
                    <span
                      className="community-social-preview-url is-disabled"
                      aria-disabled="true"
                    >
                      <span>https://wa.me/••••••• (Consent आवश्यक)</span>
                    </span>
                  ) : (
                    <a
                      href={acc.profileUrl}
                      target="_blank"
                      rel="noopener noreferrer ugc"
                      className="community-social-preview-url"
                    >
                      <span>{acc.profileUrl}</span>
                      <ExternalLink size={11} />
                    </a>
                  )}
                </div>
                <div className="community-social-saved-actions">
                  <button
                    type="button"
                    disabled={busyAccountId === acc.id}
                    onClick={() => handleEdit(acc)}
                    aria-label={`Edit ${meta.label} ${acc.username}`}
                    className="community-social-action-btn"
                  >
                    <Edit3 size={14} />
                    <span>Edit</span>
                  </button>
                  <button
                    type="button"
                    disabled={busyAccountId === acc.id}
                    onClick={() => void handleRemove(acc.id)}
                    aria-label={`Remove ${meta.label} ${acc.username}`}
                    className="community-social-action-btn is-danger"
                  >
                    {busyAccountId === acc.id ? <Loader2 size={14} className="comm-spin" /> : <Trash2 size={14} />}
                    <span>Remove</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {extendedPendingRules && (
        <div className="community-social-hint-box is-info" role="note">
          <Info size={15} />
          <span>
            Instagram, Facebook, YouTube और Website का मुख्य लिंक Firestore प्रोफ़ाइल में भी सिंक रहेगा। "Local only — not yet public" लेबल वाली एंट्री अभी केवल इस डिवाइस पर हैं — इन्हें सभी विज़िटर्स को सार्वजनिक रूप से दिखाने के लिए ऊपर दिए गए Migrate बटन से Firestore में सहेजें।
          </span>
        </div>
      )}
    </div>
  );
};
