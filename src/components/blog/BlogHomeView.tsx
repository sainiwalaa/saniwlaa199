import React, { useMemo, useState } from 'react';
import {
  BLOG_ARTICLES,
  BLOG_CATEGORIES,
  getBlogCategoryById
} from '../../data/blogData';
import { BlogArticle, BlogCategoryId } from '../../types/blog';
import { getBlogArticlePath } from '../../utils/urlUtils';
import {
  Search,
  X,
  Wallet,
  Briefcase,
  Landmark,
  GraduationCap,
  Clock,
  Calendar,
  ArrowRight,
  ShieldCheck,
  Sparkles,
  BookOpenCheck
} from 'lucide-react';

interface BlogHomeViewProps {
  onOpenArticle: (slug: string) => void;
}

const CATEGORY_ICONS = {
  Wallet,
  Briefcase,
  Landmark,
  GraduationCap
};

export const BlogHomeView: React.FC<BlogHomeViewProps> = ({ onOpenArticle }) => {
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

  const featuredArticles = useMemo(() => {
    return BLOG_ARTICLES.filter(a => a.featured);
  }, []);

  const showFeaturedSection = selectedCategoryId === 'all' && query.trim().length === 0;

  return (
    <div style={{ maxWidth: '1160px', margin: '0 auto', padding: '20px 16px 12px' }}>
      {/* Blog Hero Section */}
      <section
        style={{
          background: 'linear-gradient(135deg, #0f172a 0%, #1e293b 65%, #172554 100%)',
          color: '#ffffff',
          borderRadius: '20px',
          padding: '28px 24px',
          marginBottom: '24px',
          border: '1px solid #1e293b',
          boxShadow: '0 12px 30px rgba(15, 23, 42, 0.14)',
          position: 'relative',
          overflow: 'hidden'
        }}
      >
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            right: '-40px',
            top: '-40px',
            width: '210px',
            height: '210px',
            borderRadius: '50%',
            background: 'radial-gradient(circle, rgba(245, 158, 11, 0.22) 0%, transparent 70%)',
            pointerEvents: 'none'
          }}
        />

        <div style={{ position: 'relative', maxWidth: '780px' }}>
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              backgroundColor: 'rgba(245, 158, 11, 0.16)',
              border: '1px solid rgba(251, 191, 36, 0.45)',
              color: '#fbbf24',
              padding: '4px 12px',
              borderRadius: '999px',
              fontSize: '0.76rem',
              fontWeight: 700,
              marginBottom: '12px'
            }}
          >
            <BookOpenCheck size={14} />
            <span>सरल हिंदी ज्ञान केंद्र • SAINIWALAA</span>
          </div>

          <h1
            style={{
              fontSize: 'clamp(1.45rem, 3vw, 2.05rem)',
              fontWeight: 800,
              lineHeight: 1.3,
              marginBottom: '10px',
              color: '#ffffff'
            }}
          >
            उपयोगी वेबसाइट्स, सरकारी सेवाएँ और डिजिटल ज्ञान ब्लॉग
          </h1>

          <p
            style={{
              fontSize: '0.96rem',
              color: '#cbd5e1',
              lineHeight: 1.7,
              marginBottom: '18px'
            }}
          >
            यहाँ आपको ऑनलाइन कमाई के सही तरीके, सरकारी व प्राइवेट नौकरी पोर्टल्स, Rajasthan SSO ID, Jan Aadhaar, DigiLocker और मुफ्त ऑनलाइन शिक्षा से जुड़ी सटीक जानकारी सरल हिंदी में मिलेगी।
          </p>

          {/* Article Search Input (Blog Only) */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              backgroundColor: '#0f172a',
              border: '1px solid #334155',
              borderRadius: '12px',
              height: '46px',
              maxWidth: '560px',
              overflow: 'hidden'
            }}
          >
            <div style={{ paddingLeft: '14px', paddingRight: '8px', display: 'flex', alignItems: 'center' }}>
              <Search size={18} color="#fbbf24" />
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
                fontSize: '0.88rem',
                fontFamily: 'inherit',
                paddingRight: '10px'
              }}
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="खोज साफ करें"
                style={{
                  color: '#94a3b8',
                  padding: '0 12px',
                  height: '100%',
                  display: 'flex',
                  alignItems: 'center'
                }}
              >
                <X size={16} />
              </button>
            )}
          </div>
        </div>
      </section>

      {/* 4 Main Blog Category Cards */}
      <section aria-label="ब्लॉग श्रेणियाँ" style={{ marginBottom: '26px' }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '8px',
            marginBottom: '14px'
          }}
        >
          <h2 style={{ fontSize: '1.15rem', fontWeight: 800, color: '#0f172a' }}>
            प्रमुख विषय (Categories)
          </h2>
          {selectedCategoryId !== 'all' && (
            <button
              type="button"
              onClick={() => setSelectedCategoryId('all')}
              style={{
                fontSize: '0.8rem',
                fontWeight: 700,
                color: '#b45309',
                textDecoration: 'underline'
              }}
            >
              सभी विषय दिखाएँ
            </button>
          )}
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
            gap: '14px'
          }}
        >
          {BLOG_CATEGORIES.map(category => {
            const Icon = CATEGORY_ICONS[category.iconName];
            const isSelected = selectedCategoryId === category.id;
            const count = categoryCounts[category.id] || 0;

            return (
              <button
                type="button"
                key={category.id}
                onClick={() => setSelectedCategoryId(isSelected ? 'all' : category.id)}
                style={{
                  textAlign: 'left',
                  backgroundColor: isSelected ? '#0f172a' : '#ffffff',
                  color: isSelected ? '#ffffff' : '#0f172a',
                  border: isSelected ? '2px solid #f59e0b' : '1px solid var(--color-border)',
                  borderRadius: '14px',
                  padding: '16px',
                  boxShadow: isSelected
                    ? '0 8px 20px rgba(15, 23, 42, 0.14)'
                    : '0 2px 10px rgba(15, 23, 42, 0.03)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '8px',
                  transition: 'all 0.16s ease'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%' }}>
                  <div
                    style={{
                      width: '38px',
                      height: '38px',
                      borderRadius: '10px',
                      backgroundColor: isSelected ? 'rgba(245, 158, 11, 0.18)' : category.bgTint,
                      color: isSelected ? '#fbbf24' : category.accentColor,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center'
                    }}
                  >
                    <Icon size={19} />
                  </div>
                  <span
                    style={{
                      fontSize: '0.72rem',
                      fontWeight: 700,
                      padding: '3px 9px',
                      borderRadius: '999px',
                      backgroundColor: isSelected ? '#f59e0b' : '#f1f5f9',
                      color: isSelected ? '#0f172a' : '#475569'
                    }}
                  >
                    {count} गाइड
                  </span>
                </div>

                <div style={{ fontSize: '0.96rem', fontWeight: 800, lineHeight: 1.35 }}>
                  {category.title}
                </div>

                <p
                  style={{
                    fontSize: '0.8rem',
                    color: isSelected ? '#cbd5e1' : '#64748b',
                    lineHeight: 1.55
                  }}
                >
                  {category.description}
                </p>
              </button>
            );
          })}
        </div>
      </section>

      {/* Simple Category Filter Pills */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          overflowX: 'auto',
          paddingBottom: '6px',
          marginBottom: '22px'
        }}
        className="no-scrollbar"
      >
        <button
          type="button"
          onClick={() => setSelectedCategoryId('all')}
          style={{
            padding: '8px 14px',
            borderRadius: '999px',
            fontSize: '0.8rem',
            fontWeight: 700,
            whiteSpace: 'nowrap',
            backgroundColor: selectedCategoryId === 'all' ? '#0f172a' : '#ffffff',
            color: selectedCategoryId === 'all' ? '#fbbf24' : '#334155',
            border: selectedCategoryId === 'all' ? '1px solid #f59e0b' : '1px solid #cbd5e1'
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
              style={{
                padding: '8px 14px',
                borderRadius: '999px',
                fontSize: '0.8rem',
                fontWeight: active ? 700 : 600,
                whiteSpace: 'nowrap',
                backgroundColor: active ? '#0f172a' : '#ffffff',
                color: active ? '#fbbf24' : '#334155',
                border: active ? '1px solid #f59e0b' : '1px solid #cbd5e1'
              }}
            >
              {cat.shortTitle} ({categoryCounts[cat.id] || 0})
            </button>
          );
        })}
      </div>

      {/* Featured Articles */}
      {showFeaturedSection && featuredArticles.length > 0 && (
        <section aria-label="प्रमुख लेख" style={{ marginBottom: '30px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '14px' }}>
            <Sparkles size={18} color="#f59e0b" />
            <h2 style={{ fontSize: '1.18rem', fontWeight: 800, color: '#0f172a' }}>
              प्रमुख और सर्वाधिक पढ़े जाने वाले गाइड
            </h2>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
              gap: '16px'
            }}
          >
            {featuredArticles.map(article => (
              <BlogArticleCard
                key={article.slug}
                article={article}
                onOpen={() => onOpenArticle(article.slug)}
                featuredHighlight
              />
            ))}
          </div>
        </section>
      )}

      {/* Latest / Filtered Articles */}
      <section aria-label="नवीनतम लेख">
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '8px',
            marginBottom: '14px'
          }}
        >
          <h2 style={{ fontSize: '1.18rem', fontWeight: 800, color: '#0f172a' }}>
            {selectedCategoryId === 'all'
              ? query.trim()
                ? `खोज के परिणाम (${filteredArticles.length})`
                : `नवीनतम हिंदी लेख (${filteredArticles.length})`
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
                fontSize: '0.8rem',
                fontWeight: 700,
                color: '#0f172a',
                backgroundColor: '#fef3c7',
                border: '1px solid #fde68a',
                padding: '6px 12px',
                borderRadius: '8px'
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
              borderRadius: '16px',
              padding: '36px 20px',
              textAlign: 'center'
            }}
          >
            <p style={{ fontSize: '1rem', fontWeight: 700, color: '#0f172a', marginBottom: '6px' }}>
              आपकी खोज से जुड़ा कोई लेख नहीं मिला
            </p>
            <p style={{ fontSize: '0.86rem', color: '#64748b', marginBottom: '16px' }}>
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
                fontSize: '0.86rem',
                padding: '10px 18px',
                borderRadius: '10px'
              }}
            >
              सभी लेख देखें
            </button>
          </div>
        ) : (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
              gap: '16px'
            }}
          >
            {filteredArticles.map(article => (
              <BlogArticleCard
                key={article.slug}
                article={article}
                onOpen={() => onOpenArticle(article.slug)}
              />
            ))}
          </div>
        )}
      </section>

      {/* Transparency & Source Distinction Banner */}
      <section
        aria-label="वेबसाइट और स्रोतों की स्पष्टता"
        style={{
          marginTop: '32px',
          backgroundColor: '#ffffff',
          border: '1px solid var(--color-border)',
          borderRadius: '16px',
          padding: '18px 20px',
          display: 'flex',
          alignItems: 'flex-start',
          gap: '12px'
        }}
      >
        <div
          style={{
            width: '38px',
            height: '38px',
            borderRadius: '10px',
            backgroundColor: '#dcfce7',
            color: '#166534',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0
          }}
        >
          <ShieldCheck size={20} />
        </div>
        <div style={{ fontSize: '0.84rem', color: '#334155', lineHeight: 1.65 }}>
          <strong style={{ color: '#0f172a', display: 'block', marginBottom: '4px' }}>
            विश्वसनीयता और स्रोतों की स्पष्ट पहचान
          </strong>
          प्रत्येक लेख में आधिकारिक सरकारी वेबसाइट्स (.gov.in), Affiliate प्रोग्राम, निजी प्लेटफॉर्म और शैक्षिक वेबसाइट्स को अलग-अलग लेबल के साथ दर्शाया गया है। सरकारी योजनाओं, परीक्षा तिथियों, पात्रता व शुल्कों से जुड़े नियम समय-समय पर बदल सकते हैं—इसलिए आवेदन से पहले हमेशा संबंधित आधिकारिक पोर्टल की जांच करें।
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

  return (
    <article
      className="product-card-hover"
      style={{
        backgroundColor: '#ffffff',
        border: featuredHighlight ? '1px solid #fde68a' : '1px solid var(--color-border)',
        borderRadius: '16px',
        overflow: 'hidden',
        display: 'flex',
        flexDirection: 'column',
        boxShadow: '0 4px 14px rgba(15, 23, 42, 0.04)'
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
          style={{
            width: '100%',
            aspectRatio: '16 / 9',
            backgroundColor: '#0f172a',
            overflow: 'hidden',
            position: 'relative'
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
              style={{
                position: 'absolute',
                top: '10px',
                left: '10px',
                backgroundColor: 'rgba(15, 23, 42, 0.88)',
                color: '#fbbf24',
                border: '1px solid rgba(251, 191, 36, 0.4)',
                fontSize: '0.68rem',
                fontWeight: 700,
                padding: '3px 9px',
                borderRadius: '999px'
              }}
            >
              {category.shortTitle}
            </span>
          )}
        </div>

        <div style={{ padding: '16px', display: 'flex', flexDirection: 'column', flexGrow: 1 }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '12px',
              fontSize: '0.73rem',
              color: '#64748b',
              marginBottom: '8px'
            }}
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
              <Calendar size={12} />
              <span>{article.updatedLabel}</span>
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
              <Clock size={12} />
              <span>{article.readingTime}</span>
            </span>
          </div>

          <h3
            style={{
              fontSize: '1.02rem',
              fontWeight: 800,
              color: '#0f172a',
              lineHeight: 1.4,
              marginBottom: '8px'
            }}
          >
            {article.title}
          </h3>

          <p
            style={{
              fontSize: '0.84rem',
              color: '#475569',
              lineHeight: 1.6,
              marginBottom: '14px',
              flexGrow: 1
            }}
          >
            {article.introduction.slice(0, 130)}...
          </p>

          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              color: '#b45309',
              fontSize: '0.84rem',
              fontWeight: 800,
              marginTop: 'auto'
            }}
          >
            <span>पूरा लेख पढ़ें</span>
            <ArrowRight size={15} />
          </div>
        </div>
      </a>
    </article>
  );
};
