import React, { useMemo, useState } from 'react';
import {
  BLOG_ARTICLES,
  BLOG_CATEGORIES,
  getBlogCategoryById
} from '../../data/blogData';
import { BlogArticle, BlogCategoryId } from '../../types/blog';
import { getBlogArticlePath, getSarkariKaamPath } from '../../utils/urlUtils';
import {
  Search,
  X,
  Wallet,
  Briefcase,
  Landmark,
  GraduationCap,
  Building2,
  Clock,
  Calendar,
  ArrowRight,
  ShieldCheck,
  Sparkles,
  BookOpenCheck,
  Compass
} from 'lucide-react';

interface BlogHomeViewProps {
  onOpenArticle: (slug: string) => void;
  onOpenSarkariKaam: () => void;
  onGoHomeDeals?: () => void;
}

const CATEGORY_ICONS = {
  Wallet,
  Briefcase,
  Landmark,
  GraduationCap,
  Building2
};

const QUICK_SEARCH_TOPICS = ['SSO ID', 'DigiLocker', 'Amazon Affiliate', 'सरकारी नौकरी', 'SWAYAM'];

const CATEGORY_CARD_PALETTES: Record<
  BlogCategoryId,
  {
    cardBg: string;
    articleBg: string;
    borderColor: string;
    pillBg: string;
    pillText: string;
    shadowColor: string;
  }
> = {
  'online-earning-affiliate': {
    cardBg: 'linear-gradient(155deg, #fffdf4 0%, #fef3c7 100%)',
    articleBg: 'linear-gradient(180deg, #ffffff 0%, #fffbeb 100%)',
    borderColor: '#fcd34d',
    pillBg: '#fef3c7',
    pillText: '#92400e',
    shadowColor: 'rgba(245, 158, 11, 0.14)'
  },
  'jobs-and-career': {
    cardBg: 'linear-gradient(155deg, #f8fbff 0%, #dbeafe 100%)',
    articleBg: 'linear-gradient(180deg, #ffffff 0%, #eff6ff 100%)',
    borderColor: '#93c5fd',
    pillBg: '#dbeafe',
    pillText: '#1e40af',
    shadowColor: 'rgba(37, 99, 235, 0.12)'
  },
  'government-portals-services': {
    cardBg: 'linear-gradient(155deg, #f5fdf8 0%, #dcfce7 100%)',
    articleBg: 'linear-gradient(180deg, #ffffff 0%, #f0fdf4 100%)',
    borderColor: '#86efac',
    pillBg: '#dcfce7',
    pillText: '#166534',
    shadowColor: 'rgba(22, 163, 74, 0.12)'
  },
  'online-education-digital-skills': {
    cardBg: 'linear-gradient(155deg, #fcf8ff 0%, #f3e8ff 100%)',
    articleBg: 'linear-gradient(180deg, #ffffff 0%, #faf5ff 100%)',
    borderColor: '#d8b4fe',
    pillBg: '#f3e8ff',
    pillText: '#6b21a8',
    shadowColor: 'rgba(147, 51, 234, 0.12)'
  },
  'sarkari-kaam': {
    cardBg: 'linear-gradient(155deg, #f2fbf9 0%, #ccfbf1 100%)',
    articleBg: 'linear-gradient(180deg, #ffffff 0%, #f0fdfa 100%)',
    borderColor: '#5eead4',
    pillBg: '#ccfbf1',
    pillText: '#0f766e',
    shadowColor: 'rgba(15, 118, 110, 0.14)'
  }
};

export const BlogHomeView: React.FC<BlogHomeViewProps> = ({
  onOpenArticle,
  onOpenSarkariKaam,
  onGoHomeDeals
}) => {
  const [selectedCategoryId, setSelectedCategoryId] = useState<'all' | BlogCategoryId>('all');
  const [query, setQuery] = useState('');

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    BLOG_ARTICLES.forEach(a => {
      counts[a.categoryId] = (counts[a.categoryId] || 0) + 1;
    });
    return counts;
  }, []);

  const filteredArticles = useMemo(() => {
    const trimmed = query.trim().toLowerCase();
    return BLOG_ARTICLES.filter(article => {
      if (selectedCategoryId !== 'all' && article.categoryId !== selectedCategoryId) {
        return false;
      }
      if (!trimmed) return true;
      const cat = getBlogCategoryById(article.categoryId);
      const haystack = [
        article.title,
        article.introduction,
        article.seoDescription,
        cat?.title || '',
        ...article.keywords
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(trimmed);
    });
  }, [selectedCategoryId, query]);

  // Display top 3 featured articles cleanly in the spacious 3-column desktop showcase
  const featuredArticles = useMemo(() => {
    return BLOG_ARTICLES.filter(a => a.featured).slice(0, 3);
  }, []);

  const showFeaturedSection = selectedCategoryId === 'all' && query.trim().length === 0;

  return (
    <div style={{ width: '100%' }}>
      {/* Band 1: Full-Width Vibrant Navy + Amber Hero Banner */}
      <section className="blog-hero-band">
        <div className="blog-container blog-hero-grid">
          <div style={{ minWidth: 0 }}>
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '7px',
                backgroundColor: 'rgba(245, 158, 11, 0.16)',
                border: '1px solid rgba(251, 191, 36, 0.45)',
                color: '#fbbf24',
                padding: '5px 14px',
                borderRadius: '999px',
                fontSize: '0.78rem',
                fontWeight: 700,
                marginBottom: '14px'
              }}
            >
              <BookOpenCheck size={15} />
              <span>सरल हिंदी ज्ञान केंद्र • SAINIWALAA</span>
            </div>

            <h1
              style={{
                fontSize: 'clamp(1.6rem, 3.1vw, 2.55rem)',
                fontWeight: 800,
                lineHeight: 1.26,
                marginBottom: '12px',
                color: '#ffffff'
              }}
            >
              उपयोगी वेबसाइट्स, सरकारी सेवाएँ और डिजिटल ज्ञान ब्लॉग
            </h1>

            <p
              style={{
                fontSize: 'clamp(0.92rem, 1.3vw, 1.04rem)',
                color: '#cbd5e1',
                lineHeight: 1.72,
                marginBottom: '20px',
                maxWidth: '720px'
              }}
            >
              यहाँ आपको ऑनलाइन कमाई के सही तरीके, राजस्थान व भारत सरकारी नौकरी पोर्टल, Rajasthan SSO ID, Jan Aadhaar, DigiLocker और मुफ्त ऑनलाइन शिक्षा से जुड़ी सटीक जानकारी सरल हिंदी में मिलेगी।
            </p>

            {/* Blog-Only Article Search */}
            <div className="blog-hero-search">
              <div style={{ paddingLeft: '16px', paddingRight: '10px', display: 'flex', alignItems: 'center' }}>
                <Search size={19} color="#fbbf24" />
              </div>
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="लेख या विषय खोजें (जैसे SSO ID, DigiLocker, Amazon, नौकरी)..."
                aria-label="ब्लॉग लेख खोजें"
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

            {/* Quick Topic Tags */}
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
                लोकप्रिय विषय:
              </span>
              {QUICK_SEARCH_TOPICS.map(topic => (
                <button
                  key={topic}
                  type="button"
                  onClick={() => setQuery(topic)}
                  style={{
                    fontSize: '0.74rem',
                    fontWeight: 600,
                    color: '#fde68a',
                    backgroundColor: 'rgba(30, 41, 59, 0.85)',
                    border: '1px solid rgba(251, 191, 36, 0.25)',
                    padding: '4px 10px',
                    borderRadius: '999px'
                  }}
                >
                  {topic}
                </button>
              ))}
            </div>
          </div>

          {/* Right Column: Interactive Quick Category Navigator Card */}
          <div
            style={{
              backgroundColor: 'rgba(15, 23, 42, 0.68)',
              border: '1px solid rgba(255, 255, 255, 0.12)',
              borderRadius: '18px',
              padding: '16px',
              backdropFilter: 'blur(8px)'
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
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '7px',
                  fontSize: '0.82rem',
                  fontWeight: 800,
                  color: '#fbbf24'
                }}
              >
                <Compass size={16} />
                <span>{BLOG_CATEGORIES.length} प्रमुख ज्ञान श्रेणियाँ</span>
              </span>
              <span style={{ fontSize: '0.74rem', color: '#94a3b8', fontWeight: 600 }}>
                {BLOG_ARTICLES.length} संपूर्ण गाइड
              </span>
            </div>

            <div className="blog-hero-highlights">
              {BLOG_CATEGORIES.map(category => {
                const Icon = CATEGORY_ICONS[category.iconName];
                const active = selectedCategoryId === category.id;
                return (
                  <button
                    key={category.id}
                    type="button"
                    onClick={() => setSelectedCategoryId(active ? 'all' : category.id)}
                    style={{
                      textAlign: 'left',
                      backgroundColor: active ? '#1e293b' : 'rgba(30, 41, 59, 0.72)',
                      border: active
                        ? '1.5px solid #fbbf24'
                        : '1px solid rgba(148, 163, 184, 0.18)',
                      borderRadius: '12px',
                      padding: '11px 12px',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '6px',
                      transition: 'border-color 0.15s ease, transform 0.15s ease'
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <div
                        style={{
                          width: '30px',
                          height: '30px',
                          borderRadius: '8px',
                          backgroundColor: category.bgTint,
                          color: category.accentColor,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center'
                        }}
                      >
                        <Icon size={16} />
                      </div>
                      <span style={{ fontSize: '0.7rem', fontWeight: 700, color: '#cbd5e1' }}>
                        {categoryCounts[category.id] || 0} लेख
                      </span>
                    </div>
                    <div style={{ fontSize: '0.82rem', fontWeight: 700, color: '#ffffff', lineHeight: 1.3 }}>
                      {category.shortTitle}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Band 2: Four Colorful Category Cards (Pale Blue Section Background, 4 in 1 Row on Desktop) */}
      <section aria-label="ब्लॉग श्रेणियाँ" className="blog-categories-band">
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
                प्रमुख विषय चुनें (Categories)
              </h2>
              <p style={{ fontSize: '0.86rem', color: '#475569', marginTop: '2px' }}>
                अपनी जरूरत के अनुसार श्रेणी पर क्लिक करके संबंधित हिंदी गाइड देखें
              </p>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
              <a
                href={getSarkariKaamPath()}
                onClick={(e) => {
                  e.preventDefault();
                  onOpenSarkariKaam();
                }}
                className="blog-pill-btn"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: '7px',
                  fontSize: '0.84rem',
                  fontWeight: 800,
                  color: '#ffffff',
                  backgroundColor: '#0f766e',
                  border: '1px solid #0d9488',
                  padding: '9px 15px',
                  borderRadius: '10px',
                  maxWidth: '100%'
                }}
              >
                <Building2 size={16} />
                <span>Sarkari Kaam हब खोलें (/sarkari-kaam)</span>
                <ArrowRight size={14} />
              </a>

              <a
                href="/"
                onClick={(e) => {
                  if (onGoHomeDeals) {
                    e.preventDefault();
                    onGoHomeDeals();
                  }
                }}
                className="blog-pill-btn"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  fontSize: '0.84rem',
                  fontWeight: 800,
                  color: '#0f172a',
                  backgroundColor: '#fef3c7',
                  border: '1px solid #f59e0b',
                  padding: '9px 14px',
                  borderRadius: '10px'
                }}
              >
                <span>SAINIWALAA Deals होमपेज</span>
                <ArrowRight size={14} />
              </a>

              {selectedCategoryId !== 'all' && (
                <button
                  type="button"
                  onClick={() => setSelectedCategoryId('all')}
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
                  सभी विषय दिखाएँ
                </button>
              )}
            </div>
          </div>

          <div className="blog-categories-grid-5">
            {BLOG_CATEGORIES.map(category => {
              const Icon = CATEGORY_ICONS[category.iconName];
              const isSelected = selectedCategoryId === category.id;
              const count = categoryCounts[category.id] || 0;
              const palette = CATEGORY_CARD_PALETTES[category.id];

              return (
                <button
                  type="button"
                  key={category.id}
                  onClick={() => setSelectedCategoryId(isSelected ? 'all' : category.id)}
                  className="blog-card-interactive"
                  style={{
                    textAlign: 'left',
                    background: isSelected
                      ? 'linear-gradient(155deg, #0f172a 0%, #1e293b 100%)'
                      : palette.cardBg,
                    color: isSelected ? '#ffffff' : '#0f172a',
                    border: isSelected ? '2px solid #f59e0b' : `1.5px solid ${palette.borderColor}`,
                    borderTop: `4px solid ${isSelected ? '#fbbf24' : category.accentColor}`,
                    borderRadius: '18px',
                    padding: '19px',
                    boxShadow: isSelected
                      ? '0 16px 30px rgba(15, 23, 42, 0.2)'
                      : `0 8px 22px ${palette.shadowColor}`,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '10px',
                    height: '100%'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%' }}>
                    <div
                      style={{
                        width: '44px',
                        height: '44px',
                        borderRadius: '12px',
                        backgroundColor: isSelected ? 'rgba(251, 191, 36, 0.18)' : '#ffffff',
                        border: isSelected ? '1px solid rgba(251, 191, 36, 0.35)' : `1px solid ${palette.borderColor}`,
                        color: isSelected ? '#fbbf24' : category.accentColor,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        boxShadow: '0 3px 8px rgba(15, 23, 42, 0.06)'
                      }}
                    >
                      <Icon size={22} />
                    </div>
                    <span
                      style={{
                        fontSize: '0.74rem',
                        fontWeight: 800,
                        padding: '4px 11px',
                        borderRadius: '999px',
                        backgroundColor: isSelected ? '#f59e0b' : '#ffffff',
                        color: isSelected ? '#0f172a' : '#1e293b',
                        border: isSelected ? 'none' : `1px solid ${palette.borderColor}`
                      }}
                    >
                      {count} गाइड
                    </span>
                  </div>

                  <div style={{ fontSize: '1.04rem', fontWeight: 800, lineHeight: 1.38 }}>
                    {category.title}
                  </div>

                  <p
                    style={{
                      fontSize: '0.83rem',
                      color: isSelected ? '#e2e8f0' : '#334155',
                      lineHeight: 1.6,
                      flexGrow: 1
                    }}
                  >
                    {category.description}
                  </p>

                  <div
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px',
                      fontSize: '0.82rem',
                      fontWeight: 800,
                      color: isSelected ? '#fbbf24' : '#0f172a',
                      marginTop: '4px',
                      paddingTop: '10px',
                      borderTop: isSelected ? '1px solid rgba(148, 163, 184, 0.25)' : '1px solid rgba(15, 23, 42, 0.08)'
                    }}
                  >
                    <span>{isSelected ? 'चयनित श्रेणी' : 'गाइड देखें'}</span>
                    <ArrowRight size={14} color={isSelected ? '#fbbf24' : category.accentColor} />
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Band 3: Featured Articles (Spacious 3-Column Desktop Grid) */}
      {showFeaturedSection && featuredArticles.length > 0 && (
        <section aria-label="प्रमुख लेख" className="blog-featured-band">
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
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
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
                    प्रमुख और सर्वाधिक पढ़े जाने वाले गाइड
                  </h2>
                  <p style={{ fontSize: '0.84rem', color: '#78350f' }}>
                    शुरुआत करने के लिए हमारे सबसे उपयोगी और लोकप्रिय हिंदी लेख
                  </p>
                </div>
              </div>
            </div>

            <div className="blog-featured-grid">
              {featuredArticles.map(article => (
                <BlogArticleCard
                  key={article.slug}
                  article={article}
                  onOpen={() => onOpenArticle(article.slug)}
                  featuredHighlight
                />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Band 4: Latest / Filtered Articles (Very Light Grey-Blue Section Background) */}
      <section aria-label="नवीनतम लेख" className="blog-latest-band">
        <div className="blog-container">
          {/* Quick Category Filter Pills */}
          <div className="blog-filter-pills no-scrollbar">
            <button
              type="button"
              onClick={() => setSelectedCategoryId('all')}
              className="blog-pill-btn"
              style={{
                padding: '9px 16px',
                borderRadius: '999px',
                fontSize: '0.82rem',
                fontWeight: 700,
                whiteSpace: 'nowrap',
                backgroundColor: selectedCategoryId === 'all' ? '#0f172a' : '#ffffff',
                color: selectedCategoryId === 'all' ? '#fbbf24' : '#1e293b',
                border: selectedCategoryId === 'all' ? '1.5px solid #f59e0b' : '1px solid #cbd5e1',
                boxShadow: '0 2px 8px rgba(15, 23, 42, 0.05)'
              }}
            >
              सभी लेख ({BLOG_ARTICLES.length})
            </button>

            {BLOG_CATEGORIES.map(cat => {
              const active = selectedCategoryId === cat.id;
              return (
                <button
                  type="button"
                  key={cat.id}
                  onClick={() => setSelectedCategoryId(cat.id)}
                  className="blog-pill-btn"
                  style={{
                    padding: '9px 16px',
                    borderRadius: '999px',
                    fontSize: '0.82rem',
                    fontWeight: active ? 700 : 600,
                    whiteSpace: 'nowrap',
                    backgroundColor: active ? '#0f172a' : '#ffffff',
                    color: active ? '#fbbf24' : '#1e293b',
                    border: active ? '1.5px solid #f59e0b' : '1px solid #cbd5e1',
                    boxShadow: '0 2px 8px rgba(15, 23, 42, 0.05)'
                  }}
                >
                  {cat.shortTitle} ({categoryCounts[cat.id] || 0})
                </button>
              );
            })}
          </div>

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
            <h2 style={{ fontSize: 'clamp(1.18rem, 2vw, 1.45rem)', fontWeight: 800, color: '#0f172a' }}>
              {selectedCategoryId === 'all'
                ? query.trim()
                  ? `खोज के परिणाम (${filteredArticles.length})`
                  : `नवीनतम हिंदी लेख और गाइड (${filteredArticles.length})`
                : `${getBlogCategoryById(selectedCategoryId)?.title || ''} (${filteredArticles.length})`}
            </h2>

            {(selectedCategoryId !== 'all' || query.trim()) && (
              <button
                type="button"
                onClick={() => {
                  setSelectedCategoryId('all');
                  setQuery('');
                }}
                style={{
                  fontSize: '0.82rem',
                  fontWeight: 700,
                  color: '#0f172a',
                  backgroundColor: '#fef3c7',
                  border: '1px solid #fde68a',
                  padding: '7px 14px',
                  borderRadius: '9px'
                }}
              >
                फ़िल्टर हटाएँ
              </button>
            )}
          </div>

          {filteredArticles.length === 0 ? (
            <div
              style={{
                backgroundColor: '#ffffff',
                border: '1px solid var(--color-border)',
                borderRadius: '18px',
                padding: '44px 20px',
                textAlign: 'center',
                boxShadow: '0 6px 20px rgba(15, 23, 42, 0.04)'
              }}
            >
              <p style={{ fontSize: '1.08rem', fontWeight: 800, color: '#0f172a', marginBottom: '6px' }}>
                आपकी खोज से जुड़ा कोई लेख नहीं मिला
              </p>
              <p style={{ fontSize: '0.88rem', color: '#64748b', marginBottom: '18px' }}>
                कृपया दूसरा शब्द आज़माएँ या सभी लेख देखें।
              </p>
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  setSelectedCategoryId('all');
                }}
                style={{
                  backgroundColor: '#f59e0b',
                  color: '#0f172a',
                  fontWeight: 800,
                  fontSize: '0.88rem',
                  padding: '11px 20px',
                  borderRadius: '10px'
                }}
              >
                सभी लेख देखें
              </button>
            </div>
          ) : (
            <div className="blog-latest-grid">
              {filteredArticles.map(article => (
                <BlogArticleCard
                  key={article.slug}
                  article={article}
                  onOpen={() => onOpenArticle(article.slug)}
                />
              ))}
            </div>
          )}

          {/* Band 5: Transparency & Source Distinction Banner */}
          <section
            aria-label="वेबसाइट और स्रोतों की स्पष्टता"
            className="blog-transparency-banner"
            style={{
              marginTop: '34px',
              background: 'linear-gradient(135deg, #0f172a 0%, #1e293b 100%)',
              color: '#e2e8f0',
              border: '1px solid #334155',
              borderRadius: '18px',
              display: 'flex',
              alignItems: 'flex-start',
              flexWrap: 'wrap',
              gap: '14px',
              boxShadow: '0 10px 26px rgba(15, 23, 42, 0.1)'
            }}
          >
            <div
              style={{
                width: '42px',
                height: '42px',
                borderRadius: '12px',
                backgroundColor: 'rgba(22, 163, 74, 0.2)',
                border: '1px solid rgba(74, 222, 128, 0.4)',
                color: '#4ade80',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0
              }}
            >
              <ShieldCheck size={22} />
            </div>
            <div style={{ fontSize: '0.86rem', lineHeight: 1.7, minWidth: 0, flex: '1 1 220px', overflowWrap: 'anywhere' }}>
              <strong style={{ color: '#fbbf24', display: 'block', marginBottom: '4px', fontSize: '0.95rem' }}>
                विश्वसनीयता और स्रोतों की स्पष्ट पहचान
              </strong>
              प्रत्येक लेख में आधिकारिक सरकारी वेबसाइट्स (.gov.in), Affiliate प्रोग्राम, निजी प्लेटफॉर्म और शैक्षिक वेबसाइट्स को अलग-अलग लेबल के साथ दर्शाया गया है। सरकारी योजनाओं, परीक्षा तिथियों, पात्रता व शुल्कों से जुड़े नियम समय-समय पर बदल सकते हैं—इसलिए आवेदन से पहले हमेशा संबंधित आधिकारिक पोर्टल की जांच करें।
            </div>
          </section>
        </div>
      </section>
    </div>
  );
};

interface BlogArticleCardProps {
  article: BlogArticle;
  onOpen: () => void;
  featuredHighlight?: boolean;
}

const BlogArticleCard: React.FC<BlogArticleCardProps> = ({
  article,
  onOpen,
  featuredHighlight = false
}) => {
  const category = getBlogCategoryById(article.categoryId);
  const palette = CATEGORY_CARD_PALETTES[article.categoryId];

  return (
    <article
      className="blog-card-interactive"
      style={{
        background: featuredHighlight
          ? 'linear-gradient(180deg, #ffffff 0%, #fffbeb 100%)'
          : palette.articleBg,
        border: featuredHighlight
          ? '1.5px solid #f59e0b'
          : `1.5px solid ${palette.borderColor}`,
        borderRadius: '18px',
        overflow: 'hidden',
        display: 'flex',
        flexDirection: 'column',
        boxShadow: featuredHighlight
          ? '0 10px 26px rgba(245, 158, 11, 0.14)'
          : `0 6px 18px ${palette.shadowColor}`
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
            borderBottom: featuredHighlight ? '2px solid #fde68a' : `2px solid ${palette.borderColor}`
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
          {category && (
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
              {category.shortTitle}
            </span>
          )}
          {featuredHighlight && (
            <span
              className="blog-card-badge"
              style={{
                position: 'absolute',
                top: '12px',
                right: '12px',
                backgroundColor: '#f59e0b',
                color: '#0f172a',
                fontSize: '0.68rem',
                fontWeight: 800,
                padding: '4px 10px',
                borderRadius: '999px',
                boxShadow: '0 2px 8px rgba(15, 23, 42, 0.2)'
              }}
            >
              प्रमुख गाइड
            </span>
          )}
        </div>

        <div
          style={{
            padding: '18px',
            display: 'flex',
            flexDirection: 'column',
            flexGrow: 1,
            minWidth: 0
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '8px 12px',
              fontSize: '0.74rem',
              color: '#475569',
              marginBottom: '10px',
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

          <h3
            style={{
              fontSize: '1.05rem',
              fontWeight: 800,
              color: '#0f172a',
              lineHeight: 1.42,
              marginBottom: '9px',
              overflowWrap: 'anywhere'
            }}
          >
            {article.title}
          </h3>

          <p
            style={{
              fontSize: '0.85rem',
              color: '#334155',
              lineHeight: 1.64,
              marginBottom: '16px',
              flexGrow: 1,
              overflowWrap: 'anywhere'
            }}
          >
            {article.introduction.slice(0, 125)}...
          </p>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '8px',
              paddingTop: '12px',
              borderTop: featuredHighlight ? '1px solid #fde68a' : '1px solid rgba(15, 23, 42, 0.08)',
              marginTop: 'auto'
            }}
          >
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                backgroundColor: featuredHighlight ? '#fef3c7' : palette.pillBg,
                color: featuredHighlight ? '#92400e' : palette.pillText,
                padding: '5px 11px',
                borderRadius: '999px',
                fontSize: '0.8rem',
                fontWeight: 800
              }}
            >
              <span>पूरा लेख पढ़ें</span>
              <ArrowRight size={14} />
            </span>
            <span style={{ fontSize: '0.73rem', color: '#475569', fontWeight: 700 }}>
              {article.officialLinks.length} आधिकारिक लिंक
            </span>
          </div>
        </div>
      </a>
    </article>
  );
};
