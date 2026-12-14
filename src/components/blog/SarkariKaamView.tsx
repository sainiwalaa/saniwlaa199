import React, { useMemo, useState } from 'react';
import { SARKARI_ARTICLES } from '../../data/blogData';
import {
  SARKARI_PENDING_ITEMS,
  SARKARI_STATES,
  SARKARI_SUBGROUPS
} from '../../data/sarkari/sarkariCatalog';
import { BlogArticle, SarkariSubGroupId } from '../../types/blog';
import {
  getBlogArticlePath,
  getResourcesPath
} from '../../utils/urlUtils';
import {
  Search,
  X,
  Building2,
  ShieldCheck,
  AlertTriangle,
  ArrowRight,
  Clock,
  Calendar,
  ExternalLink,
  MapPin,
  Sparkles,
  FileWarning,
  BookOpen,
  Landmark
} from 'lucide-react';

interface SarkariKaamViewProps {
  onOpenArticle: (slug: string) => void;
  onOpenResourcesIndex: () => void;
  onGoHomeDeals: () => void;
}

const POPULAR_TOPIC_TAGS = [
  'Aadhaar',
  'PAN Card',
  'PM Kisan',
  'Voter ID',
  'Surya Ghar',
  'Ayushman',
  'Bhulekh',
  'Sanchar Saathi',
  'NSP',
  'Parivahan'
];

export const SarkariKaamView: React.FC<SarkariKaamViewProps> = ({
  onOpenArticle,
  onOpenResourcesIndex,
  onGoHomeDeals
}) => {
  const [selectedGroupId, setSelectedGroupId] = useState<'all' | SarkariSubGroupId>('all');
  const [query, setQuery] = useState('');
  const [selectedStateId, setSelectedStateId] = useState<string>('all');

  const groupArticleCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    SARKARI_ARTICLES.forEach(article => {
      if (article.subGroupId) {
        counts[article.subGroupId] = (counts[article.subGroupId] || 0) + 1;
      }
    });
    return counts;
  }, []);

  const popularArticles = useMemo(() => {
    return SARKARI_ARTICLES.filter(a => a.popularSarkari);
  }, []);

  const filteredArticles = useMemo(() => {
    const trimmed = query.trim().toLowerCase();
    return SARKARI_ARTICLES.filter(article => {
      if (selectedGroupId !== 'all' && article.subGroupId !== selectedGroupId) {
        return false;
      }
      if (!trimmed) return true;
      const haystack = [
        article.title,
        article.introduction,
        article.seoDescription,
        article.whatIsIt || '',
        ...article.keywords,
        ...article.officialLinks.map(l => `${l.label} ${l.url}`)
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(trimmed);
    });
  }, [selectedGroupId, query]);

  const visibleStates = useMemo(() => {
    if (selectedStateId === 'all') return SARKARI_STATES;
    return SARKARI_STATES.filter(s => s.id === selectedStateId);
  }, [selectedStateId]);

  const activeGroupObj = useMemo(
    () => SARKARI_SUBGROUPS.find(g => g.id === selectedGroupId) || null,
    [selectedGroupId]
  );

  return (
    <div style={{ width: '100%' }}>
      {/* Band 1: Hero & Search */}
      <section className="blog-hero-band">
        <div className="blog-container">
          {/* Breadcrumb */}
          <nav
            aria-label="Sarkari Kaam ब्रेडक्रंब"
            style={{
              display: 'flex',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '8px',
              fontSize: '0.82rem',
              color: '#94a3b8',
              marginBottom: '16px'
            }}
          >
            <a
              href="/"
              onClick={(e) => {
                e.preventDefault();
                onGoHomeDeals();
              }}
              style={{ color: '#cbd5e1', textDecoration: 'underline', fontWeight: 600 }}
            >
              Home
            </a>
            <span>/</span>
            <a
              href={getResourcesPath()}
              onClick={(e) => {
                e.preventDefault();
                onOpenResourcesIndex();
              }}
              style={{ color: '#fbbf24', textDecoration: 'underline', fontWeight: 700 }}
            >
              ज्ञान ब्लॉग (/resources)
            </a>
            <span>/</span>
            <span style={{ color: '#ffffff', fontWeight: 700 }}>Sarkari Kaam</span>
          </nav>

          <div className="blog-hero-grid">
            <div style={{ minWidth: 0 }}>
              <div
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '7px',
                  backgroundColor: 'rgba(16, 185, 129, 0.16)',
                  border: '1px solid rgba(52, 211, 153, 0.45)',
                  color: '#6ee7b7',
                  padding: '5px 14px',
                  borderRadius: '999px',
                  fontSize: '0.78rem',
                  fontWeight: 700,
                  marginBottom: '14px'
                }}
              >
                <Building2 size={15} />
                <span>Sarkari Kaam • 12 श्रेणियाँ (A–L) • केवल सत्यापित पोर्टल</span>
              </div>

              <h1
                style={{
                  fontSize: 'clamp(1.55rem, 3vw, 2.45rem)',
                  fontWeight: 800,
                  lineHeight: 1.28,
                  marginBottom: '12px',
                  color: '#ffffff'
                }}
              >
                Sarkari Kaam – सरकारी काम और Online Citizen Services
              </h1>

              <p
                style={{
                  fontSize: 'clamp(0.92rem, 1.3vw, 1.02rem)',
                  color: '#cbd5e1',
                  lineHeight: 1.72,
                  marginBottom: '20px',
                  maxWidth: '740px'
                }}
              >
                आधार, पैन, पासपोर्ट, वोटर कार्ड, किसान सम्मान निधि, छात्रवृत्ति (NSP), पीएम आवास, सूर्य घर सोलर, Parivahan, Sanchar Saathi, EPFO, भूलेख (10 राज्य) व आयुष्मान कार्ड की संपूर्ण हिंदी जानकारी व सत्यापित .gov.in लिंक्स।
              </p>

              {/* Government Service Search Box */}
              <div className="blog-hero-search">
                <div style={{ paddingLeft: '16px', paddingRight: '10px', display: 'flex', alignItems: 'center' }}>
                  <Search size={19} color="#fbbf24" />
                </div>
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="सरकारी सेवा खोजें (जैसे Aadhaar, PM Kisan, Bhulekh, Ration, Passport)..."
                  aria-label="सरकारी सेवा खोजें"
                  style={{
                    flex: 1,
                    minWidth: 0,
                    height: '100%',
                    background: 'transparent',
                    border: 'none',
                    outline: 'none',
                    color: '#ffffff',
                    fontSize: '0.92rem',
                    fontFamily: 'inherit',
                    paddingRight: '12px'
                  }}
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => setQuery('')}
                    aria-label="खोज साफ करें"
                    style={{
                      color: '#94a3b8',
                      padding: '0 14px',
                      height: '100%',
                      display: 'flex',
                      alignItems: 'center'
                    }}
                  >
                    <X size={17} />
                  </button>
                )}
              </div>

              {/* Popular Topics */}
              <div
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  alignItems: 'center',
                  gap: '8px',
                  marginTop: '14px'
                }}
              >
                <span style={{ fontSize: '0.76rem', color: '#94a3b8', fontWeight: 600 }}>
                  तेज़ खोज:
                </span>
                {POPULAR_TOPIC_TAGS.map(tag => (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => setQuery(tag)}
                    style={{
                      fontSize: '0.73rem',
                      fontWeight: 600,
                      color: '#fde68a',
                      backgroundColor: 'rgba(30, 41, 59, 0.85)',
                      border: '1px solid rgba(251, 191, 36, 0.25)',
                      padding: '4px 10px',
                      borderRadius: '999px'
                    }}
                  >
                    {tag}
                  </button>
                ))}
              </div>
            </div>

            {/* Right Column Summary Card */}
            <div
              style={{
                backgroundColor: 'rgba(15, 23, 42, 0.78)',
                border: '1px solid rgba(52, 211, 153, 0.28)',
                borderRadius: '18px',
                padding: '18px'
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  marginBottom: '12px'
                }}
              >
                <span style={{ fontSize: '0.86rem', fontWeight: 800, color: '#6ee7b7' }}>
                  सत्यापित Sarkari Kaam डायरेक्टरी
                </span>
                <span style={{ fontSize: '0.74rem', color: '#cbd5e1', fontWeight: 700 }}>
                  {SARKARI_ARTICLES.length} संपूर्ण गाइड
                </span>
              </div>

              <ul
                style={{
                  listStyle: 'none',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '9px',
                  fontSize: '0.83rem',
                  color: '#e2e8f0',
                  lineHeight: 1.55,
                  marginBottom: '14px'
                }}
              >
                <li>• 12 मुख्य समूह (Group A से Group L तक)</li>
                <li>• 10 प्रमुख राज्यों के सत्यापित नागरिक व भूलेख पोर्टल</li>
                <li>• हर लेख में दस्तावेज़, स्टेप्स, स्टेटस चेक व सावधानियाँ</li>
                <li>• अपुष्ट जानकारी को पारदर्शी रूप से "सत्यापन लंबित" चिह्नित</li>
              </ul>

              <div
                style={{
                  backgroundColor: 'rgba(245, 158, 11, 0.14)',
                  border: '1px solid rgba(251, 191, 36, 0.35)',
                  borderRadius: '12px',
                  padding: '10px 12px',
                  fontSize: '0.76rem',
                  color: '#fde68a',
                  lineHeight: 1.55
                }}
              >
                <strong>स्पष्ट सूचना:</strong> SAINIWALAA Deals एक निजी सूचनात्मक वेबसाइट है—किसी सरकारी विभाग या CSC से संबद्ध नहीं। यहाँ अपना आधार, OTP या बैंक विवरण न भरें।
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Band 2: 12 Category-Wise Service Cards (Sub-Groups A to L) */}
      <section aria-label="सरकारी काम सेवा श्रेणियाँ A से L" className="blog-categories-band">
        <div className="blog-container">
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '10px',
              marginBottom: '18px'
            }}
          >
            <div>
              <h2 style={{ fontSize: 'clamp(1.18rem, 2vw, 1.45rem)', fontWeight: 800, color: '#0f172a' }}>
                सेवा श्रेणी चुनें (Groups A – L)
              </h2>
              <p style={{ fontSize: '0.86rem', color: '#475569', marginTop: '2px' }}>
                किसी भी समूह पर क्लिक करके संबंधित सत्यापित सरकारी गाइड फ़िल्टर करें
              </p>
            </div>

            {selectedGroupId !== 'all' && (
              <button
                type="button"
                onClick={() => setSelectedGroupId('all')}
                className="blog-pill-btn"
                style={{
                  fontSize: '0.84rem',
                  fontWeight: 700,
                  color: '#0f172a',
                  backgroundColor: '#fef3c7',
                  border: '1px solid #f59e0b',
                  padding: '8px 14px',
                  borderRadius: '10px'
                }}
              >
                सभी 12 समूह दिखाएँ
              </button>
            )}
          </div>

          <div className="sarkari-subgroups-grid">
            {SARKARI_SUBGROUPS.map(group => {
              const isSelected = selectedGroupId === group.id;
              const count = groupArticleCounts[group.id] || 0;
              return (
                <button
                  key={group.id}
                  type="button"
                  onClick={() => {
                    setSelectedGroupId(isSelected ? 'all' : group.id);
                    const target = document.getElementById('sarkari-guides-list');
                    target?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                  }}
                  className="blog-card-interactive"
                  style={{
                    textAlign: 'left',
                    backgroundColor: isSelected ? '#0f172a' : '#ffffff',
                    color: isSelected ? '#ffffff' : '#0f172a',
                    border: isSelected ? '2px solid #f59e0b' : '1.5px solid #cbd5e1',
                    borderTop: `4px solid ${isSelected ? '#fbbf24' : group.accentColor}`,
                    borderRadius: '16px',
                    padding: '16px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '8px',
                    height: '100%'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%' }}>
                    <span
                      style={{
                        fontSize: '0.73rem',
                        fontWeight: 800,
                        padding: '3px 10px',
                        borderRadius: '999px',
                        backgroundColor: isSelected ? '#fbbf24' : group.bgTint,
                        color: '#0f172a'
                      }}
                    >
                      {group.codeLabel}
                    </span>
                    <span
                      style={{
                        fontSize: '0.74rem',
                        fontWeight: 700,
                        color: isSelected ? '#cbd5e1' : '#475569'
                      }}
                    >
                      {count} गाइड
                    </span>
                  </div>

                  <div style={{ fontSize: '0.98rem', fontWeight: 800, lineHeight: 1.38 }}>
                    {group.titleHi}
                  </div>
                  <div
                    style={{
                      fontSize: '0.74rem',
                      fontWeight: 600,
                      color: isSelected ? '#fde68a' : group.accentColor
                    }}
                  >
                    {group.titleEn}
                  </div>

                  <p
                    style={{
                      fontSize: '0.82rem',
                      color: isSelected ? '#cbd5e1' : '#475569',
                      lineHeight: 1.55,
                      flexGrow: 1
                    }}
                  >
                    {group.description}
                  </p>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Band 3: Popular Sarkari Kaam Highlights */}
      {selectedGroupId === 'all' && query.trim() === '' && popularArticles.length > 0 && (
        <section aria-label="लोकप्रिय सरकारी काम" className="blog-featured-band">
          <div className="blog-container">
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '18px' }}>
              <div
                style={{
                  width: '36px',
                  height: '36px',
                  borderRadius: '10px',
                  backgroundColor: '#0f172a',
                  color: '#fbbf24',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}
              >
                <Sparkles size={18} />
              </div>
              <div>
                <h2 style={{ fontSize: 'clamp(1.18rem, 2vw, 1.45rem)', fontWeight: 800, color: '#0f172a' }}>
                  लोकप्रिय सरकारी काम (Popular Citizen Services)
                </h2>
                <p style={{ fontSize: '0.84rem', color: '#78350f' }}>
                  सबसे अधिक खोजे जाने वाले आधार, पैन, किसान, राशन, वाहन, भूलेख और आयुष्मान गाइड
                </p>
              </div>
            </div>

            <div className="blog-latest-grid">
              {popularArticles.slice(0, 8).map(article => (
                <SarkariGuideCard
                  key={article.slug}
                  article={article}
                  onOpen={() => onOpenArticle(article.slug)}
                  highlight
                />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Band 4: All / Filtered Government Service Guides */}
      <section
        id="sarkari-guides-list"
        aria-label="सरकारी सेवा गाइड सूची"
        className="blog-latest-band"
        style={{ scrollMarginTop: '76px' }}
      >
        <div className="blog-container">
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '10px',
              marginBottom: '18px'
            }}
          >
            <div>
              <h2 style={{ fontSize: 'clamp(1.18rem, 2vw, 1.45rem)', fontWeight: 800, color: '#0f172a' }}>
                {activeGroupObj
                  ? `${activeGroupObj.codeLabel}: ${activeGroupObj.titleHi} (${filteredArticles.length})`
                  : query.trim()
                    ? `खोज परिणाम (${filteredArticles.length})`
                    : `सभी सत्यापित सरकारी सेवा गाइड (${filteredArticles.length})`}
              </h2>
            </div>

            {(selectedGroupId !== 'all' || query.trim()) && (
              <button
                type="button"
                onClick={() => {
                  setSelectedGroupId('all');
                  setQuery('');
                }}
                style={{
                  fontSize: '0.82rem',
                  fontWeight: 700,
                  color: '#0f172a',
                  backgroundColor: '#fef3c7',
                  border: '1px solid #f59e0b',
                  padding: '7px 14px',
                  borderRadius: '9px'
                }}
              >
                सभी फ़िल्टर हटाएँ
              </button>
            )}
          </div>

          {filteredArticles.length === 0 ? (
            <div
              style={{
                backgroundColor: '#ffffff',
                border: '1px solid #cbd5e1',
                borderRadius: '18px',
                padding: '40px 20px',
                textAlign: 'center'
              }}
            >
              <p style={{ fontSize: '1.05rem', fontWeight: 800, color: '#0f172a', marginBottom: '6px' }}>
                इस खोज से जुड़ी कोई सत्यापित गाइड नहीं मिली
              </p>
              <p style={{ fontSize: '0.86rem', color: '#64748b', marginBottom: '16px' }}>
                कृपया नीचे राज्यवार अनुभाग या "सत्यापन लंबित" सूची भी जांचें।
              </p>
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  setSelectedGroupId('all');
                }}
                style={{
                  backgroundColor: '#f59e0b',
                  color: '#0f172a',
                  fontWeight: 800,
                  fontSize: '0.88rem',
                  padding: '10px 18px',
                  borderRadius: '10px'
                }}
              >
                सभी सरकारी सेवा गाइड देखें
              </button>
            </div>
          ) : (
            <div className="blog-latest-grid">
              {filteredArticles.map(article => (
                <SarkariGuideCard
                  key={article.slug}
                  article={article}
                  onOpen={() => onOpenArticle(article.slug)}
                />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Band 5: State-Wise Government Services (10 Required States) */}
      <section aria-label="राज्यों के अनुसार सरकारी पोर्टल" className="blog-section-band" style={{ backgroundColor: '#ffffff', borderTop: '1px solid #e2e8f0' }}>
        <div className="blog-container">
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '12px',
              marginBottom: '18px'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <div
                style={{
                  width: '38px',
                  height: '38px',
                  borderRadius: '10px',
                  backgroundColor: '#dbeafe',
                  color: '#1d4ed8',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}
              >
                <MapPin size={19} />
              </div>
              <div>
                <h2 style={{ fontSize: 'clamp(1.18rem, 2vw, 1.45rem)', fontWeight: 800, color: '#0f172a' }}>
                  राज्यवार सरकारी पोर्टल निर्देशिका (10 प्रमुख राज्य)
                </h2>
                <p style={{ fontSize: '0.84rem', color: '#475569' }}>
                  केवल सत्यापित राज्य e-District व भूलेख पोर्टल दिए गए हैं; असत्यापित राज्य योजनाएँ स्पष्ट रूप से लंबित चिह्नित हैं
                </p>
              </div>
            </div>

            <select
              aria-label="राज्य चुनें"
              value={selectedStateId}
              onChange={(e) => setSelectedStateId(e.target.value)}
              style={{
                padding: '9px 14px',
                borderRadius: '10px',
                border: '1.5px solid #cbd5e1',
                backgroundColor: '#f8fafc',
                fontWeight: 700,
                fontSize: '0.86rem',
                color: '#0f172a',
                maxWidth: '100%'
              }}
            >
              <option value="all">सभी 10 राज्य देखें</option>
              {SARKARI_STATES.map(st => (
                <option key={st.id} value={st.id}>
                  {st.nameHi} ({st.nameEn})
                </option>
              ))}
            </select>
          </div>

          <div className="sarkari-states-grid">
            {visibleStates.map(state => (
              <div
                key={state.id}
                style={{
                  backgroundColor: '#f8fafc',
                  border: '1.5px solid #cbd5e1',
                  borderRadius: '16px',
                  padding: '18px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '11px'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
                  <h3 style={{ fontSize: '1.06rem', fontWeight: 800, color: '#0f172a', minWidth: 0, overflowWrap: 'anywhere' }}>
                    {state.nameHi} ({state.nameEn})
                  </h3>
                  <span
                    style={{
                      fontSize: '0.7rem',
                      fontWeight: 800,
                      backgroundColor: '#dcfce7',
                      color: '#166534',
                      border: '1px solid #86efac',
                      padding: '3px 9px',
                      borderRadius: '999px'
                    }}
                  >
                    सत्यापित पोर्टल
                  </span>
                </div>

                <p style={{ fontSize: '0.83rem', color: '#475569', lineHeight: 1.55 }}>
                  {state.summary}
                </p>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '7px' }}>
                  {state.verifiedPortals.map(portal => (
                    <a
                      key={portal.url}
                      href={portal.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{
                        backgroundColor: '#ffffff',
                        border: '1px solid #cbd5e1',
                        borderRadius: '10px',
                        padding: '9px 11px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '8px'
                      }}
                    >
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontSize: '0.84rem', fontWeight: 800, color: '#0f172a', overflowWrap: 'anywhere' }}>
                          {portal.name}
                        </div>
                        <div style={{ fontSize: '0.73rem', color: '#64748b', overflowWrap: 'anywhere' }}>
                          {portal.category}
                        </div>
                      </div>
                      <ExternalLink size={14} color="#0284c7" style={{ flexShrink: 0 }} />
                    </a>
                  ))}
                </div>

                {state.pendingServices.length > 0 && (
                  <div
                    style={{
                      backgroundColor: '#fffbeb',
                      border: '1px solid #fde68a',
                      borderRadius: '10px',
                      padding: '9px 11px',
                      fontSize: '0.76rem',
                      color: '#92400e',
                      lineHeight: 1.5
                    }}
                  >
                    <strong>सत्यापन लंबित:</strong> {state.pendingServices.join(' • ')}
                  </div>
                )}

                {state.relatedArticleSlugs.length > 0 && (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginTop: 'auto', paddingTop: '6px' }}>
                    {state.relatedArticleSlugs.map(relSlug => (
                      <a
                        key={relSlug}
                        href={getBlogArticlePath(relSlug)}
                        onClick={(e) => {
                          e.preventDefault();
                          onOpenArticle(relSlug);
                        }}
                        style={{
                          fontSize: '0.75rem',
                          fontWeight: 700,
                          color: '#1d4ed8',
                          backgroundColor: '#eff6ff',
                          border: '1px solid #bfdbfe',
                          borderRadius: '999px',
                          padding: '4px 10px'
                        }}
                      >
                        गाइड पढ़ें →
                      </a>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Band 6: Pending Verification Registry & Related Portal Guides */}
      <section aria-label="सत्यापन लंबित विषय और अन्य ब्लॉग" className="blog-section-band" style={{ backgroundColor: '#f8fafc', borderTop: '1px solid #e2e8f0' }}>
        <div className="blog-container">
          <div
            className="sarkari-pending-box"
            style={{
              backgroundColor: '#fffbeb',
              border: '1.5px solid #fcd34d',
              borderRadius: '18px',
              marginBottom: '26px'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '9px', marginBottom: '12px' }}>
              <FileWarning size={20} color="#b45309" style={{ flexShrink: 0 }} />
              <h2 style={{ fontSize: '1.12rem', fontWeight: 800, color: '#78350f' }}>
                आधिकारिक सत्यापन लंबित सेवाएँ (Pending Verification Registry)
              </h2>
            </div>
            <p style={{ fontSize: '0.86rem', color: '#78350f', lineHeight: 1.65, marginBottom: '14px' }}>
              SAINIWALAA Deals की संपादकीय नीति के अनुसार किसी भी अपुष्ट, राज्य-विशेष या निजी CSR सेवा का अधूरा/गलत URL प्रकाशित नहीं किया जाता। नीचे वे विषय सूचीबद्ध हैं जिनके आधिकारिक राज्य/विभागीय पोर्टल का स्वतंत्र सत्यापन अभी लंबित है:
            </p>

            <div className="sarkari-pending-grid">
              {SARKARI_PENDING_ITEMS.map(item => (
                <div
                  key={item.id}
                  style={{
                    backgroundColor: '#ffffff',
                    border: '1px solid #fde68a',
                    borderRadius: '12px',
                    padding: '13px',
                    minWidth: 0
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px', marginBottom: '5px' }}>
                    <span style={{ fontSize: '0.7rem', fontWeight: 800, color: '#b45309', backgroundColor: '#fef3c7', padding: '2px 8px', borderRadius: '999px' }}>
                      Group {item.subGroupId} • सत्यापन लंबित
                    </span>
                  </div>
                  <div style={{ fontSize: '0.9rem', fontWeight: 800, color: '#0f172a', marginBottom: '4px', overflowWrap: 'anywhere' }}>
                    {item.title}
                  </div>
                  <p style={{ fontSize: '0.8rem', color: '#475569', lineHeight: 1.55, overflowWrap: 'anywhere' }}>
                    {item.reason}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Safety Precautions + Related Blog Index Link */}
          <div
            className="sarkari-safety-banner"
            style={{
              background: 'linear-gradient(135deg, #0f172a 0%, #1e293b 100%)',
              color: '#e2e8f0',
              borderRadius: '18px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '16px'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: '13px', maxWidth: '780px', minWidth: 0, flex: '1 1 260px' }}>
              <ShieldCheck size={24} color="#4ade80" style={{ flexShrink: 0, marginTop: '2px' }} />
              <div style={{ fontSize: '0.85rem', lineHeight: 1.7, minWidth: 0, overflowWrap: 'anywhere' }}>
                <strong style={{ color: '#fbbf24', display: 'block', marginBottom: '3px', fontSize: '0.95rem' }}>
                  डिजिटल सुरक्षा और वेबसाइट प्रकटीकरण (Safety & Disclosure)
                </strong>
                SAINIWALAA Deals एक निजी सूचनात्मक वेबसाइट है जिसका किसी केंद्र/राज्य सरकार, UIDAI, EPFO या CSC केंद्र से कोई संबंध नहीं है। कभी भी हमारे या किसी अनजान पोर्टल पर आधार, OTP, पासवर्ड या बैंक पिन दर्ज न करें। हमेशा संबंधित .gov.in / .nic.in पोर्टल की जांच करें।
              </div>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px' }}>
              <a
                href={getResourcesPath()}
                onClick={(e) => {
                  e.preventDefault();
                  onOpenResourcesIndex();
                }}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '7px',
                  backgroundColor: '#f59e0b',
                  color: '#0f172a',
                  padding: '10px 16px',
                  borderRadius: '10px',
                  fontSize: '0.84rem',
                  fontWeight: 800
                }}
              >
                <BookOpen size={15} />
                <span>सभी ज्ञान ब्लॉग लेख देखें</span>
              </a>
              <a
                href={getBlogArticlePath('digilocker-se-document-download')}
                onClick={(e) => {
                  e.preventDefault();
                  onOpenArticle('digilocker-se-document-download');
                }}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '7px',
                  backgroundColor: '#1e293b',
                  color: '#fbbf24',
                  border: '1px solid rgba(251, 191, 36, 0.4)',
                  padding: '10px 16px',
                  borderRadius: '10px',
                  fontSize: '0.84rem',
                  fontWeight: 700
                }}
              >
                <Landmark size={15} />
                <span>DigiLocker गाइड</span>
              </a>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

interface SarkariGuideCardProps {
  article: BlogArticle;
  onOpen: () => void;
  highlight?: boolean;
}

const SarkariGuideCard: React.FC<SarkariGuideCardProps> = ({
  article,
  onOpen,
  highlight = false
}) => {
  const scopeLabel =
    article.schemeScope === 'central'
      ? 'केंद्रीय सेवा'
      : article.schemeScope === 'state'
        ? 'राज्य सेवा'
        : 'केंद्र + राज्य';

  return (
    <article
      className="blog-card-interactive"
      style={{
        backgroundColor: '#ffffff',
        border: highlight ? '1.5px solid #f59e0b' : '1.5px solid #cbd5e1',
        borderRadius: '18px',
        overflow: 'hidden',
        display: 'flex',
        flexDirection: 'column',
        boxShadow: highlight
          ? '0 10px 24px rgba(245, 158, 11, 0.14)'
          : '0 6px 16px rgba(15, 23, 42, 0.05)'
      }}
    >
      <a
        href={getBlogArticlePath(article.slug)}
        onClick={(e) => {
          e.preventDefault();
          onOpen();
        }}
        style={{ display: 'flex', flexDirection: 'column', height: '100%' }}
      >
        <div
          className="blog-card-media"
          style={{
            width: '100%',
            aspectRatio: '16 / 9',
            backgroundColor: '#0f172a',
            position: 'relative',
            borderBottom: '2px solid #e2e8f0'
          }}
        >
          <img
            src={article.image}
            alt={article.imageAlt}
            width={800}
            height={450}
            loading="lazy"
            style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
          />
          {article.subGroupId && (
            <span
              className="blog-card-badge"
              style={{
                position: 'absolute',
                top: '12px',
                left: '12px',
                backgroundColor: 'rgba(15, 23, 42, 0.92)',
                color: '#fbbf24',
                border: '1px solid rgba(251, 191, 36, 0.45)',
                fontSize: '0.7rem',
                fontWeight: 700,
                padding: '4px 10px',
                borderRadius: '999px'
              }}
            >
              Group {article.subGroupId}
            </span>
          )}
          <span
            className="blog-card-badge"
            style={{
              position: 'absolute',
              top: '12px',
              right: '12px',
              backgroundColor: '#dcfce7',
              color: '#166534',
              fontSize: '0.68rem',
              fontWeight: 800,
              padding: '4px 9px',
              borderRadius: '999px'
            }}
          >
            {scopeLabel}
          </span>
        </div>

        <div style={{ padding: '18px', display: 'flex', flexDirection: 'column', flexGrow: 1, minWidth: 0 }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '8px 12px',
              fontSize: '0.74rem',
              color: '#475569',
              marginBottom: '9px',
              fontWeight: 600
            }}
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
              <Calendar size={12} color="#d97706" />
              <span>{article.updatedLabel}</span>
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
              <Clock size={12} color="#2563eb" />
              <span>{article.readingTime}</span>
            </span>
          </div>

          <h3 style={{ fontSize: '1.02rem', fontWeight: 800, color: '#0f172a', lineHeight: 1.42, marginBottom: '8px', overflowWrap: 'anywhere' }}>
            {article.title}
          </h3>

          <p style={{ fontSize: '0.84rem', color: '#334155', lineHeight: 1.62, marginBottom: '14px', flexGrow: 1, overflowWrap: 'anywhere' }}>
            {article.introduction.slice(0, 120)}...
          </p>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '8px',
              paddingTop: '12px',
              borderTop: '1px solid #e2e8f0',
              marginTop: 'auto'
            }}
          >
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                backgroundColor: '#ccfbf1',
                color: '#0f766e',
                padding: '5px 11px',
                borderRadius: '999px',
                fontSize: '0.79rem',
                fontWeight: 800
              }}
            >
              <span>पूरा गाइड पढ़ें</span>
              <ArrowRight size={14} />
            </span>
            <span style={{ fontSize: '0.73rem', color: '#475569', fontWeight: 700 }}>
              {article.officialLinks.length} लिंक
            </span>
          </div>
        </div>
      </a>
    </article>
  );
};
