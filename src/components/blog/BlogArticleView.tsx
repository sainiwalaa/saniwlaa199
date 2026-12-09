import React from 'react';
import {
  BLOG_PLATFORM_LABELS,
  getBlogArticleBySlug,
  getBlogCategoryById
} from '../../data/blogData';
import { getBlogArticlePath, getResourcesPath } from '../../utils/urlUtils';
import {
  ArrowLeft,
  Calendar,
  Clock,
  ExternalLink,
  Lightbulb,
  AlertTriangle,
  CheckCircle2,
  BookOpen,
  ArrowRight
} from 'lucide-react';

interface BlogArticleViewProps {
  slug: string;
  onBack: () => void;
  onOpenArticle: (slug: string) => void;
  onOpenResourcesIndex: () => void;
}

export const BlogArticleView: React.FC<BlogArticleViewProps> = ({
  slug,
  onBack,
  onOpenArticle,
  onOpenResourcesIndex
}) => {
  const article = getBlogArticleBySlug(slug);

  if (!article) {
    return (
      <div style={{ maxWidth: '720px', margin: '40px auto', padding: '0 16px' }}>
        <div
          style={{
            backgroundColor: '#ffffff',
            borderRadius: '18px',
            border: '1px solid var(--color-border)',
            padding: '36px 24px',
            textAlign: 'center',
            boxShadow: '0 8px 24px rgba(15, 23, 42, 0.05)'
          }}
        >
          <h1 style={{ fontSize: '1.4rem', fontWeight: 800, color: '#0f172a', marginBottom: '10px' }}>
            यह ब्लॉग लेख उपलब्ध नहीं है
          </h1>
          <p style={{ fontSize: '0.92rem', color: '#64748b', marginBottom: '22px', lineHeight: 1.65 }}>
            संभव है कि यह लिंक बदल गया हो या गलत हो। आप सभी उपयोगी हिंदी लेख हमारे ज्ञान ब्लॉग पेज पर देख सकते हैं।
          </p>
          <div style={{ display: 'flex', justifyContent: 'center', gap: '12px', flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={onBack}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                backgroundColor: '#0f172a',
                color: '#ffffff',
                padding: '10px 18px',
                borderRadius: '10px',
                fontWeight: 700,
                fontSize: '0.88rem'
              }}
            >
              <ArrowLeft size={16} />
              <span>वापस जाएँ</span>
            </button>

            <a
              href={getResourcesPath()}
              onClick={(e) => {
                e.preventDefault();
                onOpenResourcesIndex();
              }}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                backgroundColor: '#f59e0b',
                color: '#0f172a',
                padding: '10px 18px',
                borderRadius: '10px',
                fontWeight: 800,
                fontSize: '0.88rem'
              }}
            >
              <BookOpen size={16} />
              <span>सभी लेख देखें</span>
            </a>
          </div>
        </div>
      </div>
    );
  }

  const category = getBlogCategoryById(article.categoryId);
  const relatedArticles = article.relatedSlugs
    .map(relSlug => getBlogArticleBySlug(relSlug))
    .filter((item): item is NonNullable<typeof item> => Boolean(item));

  return (
    <article style={{ maxWidth: '880px', margin: '24px auto 12px', padding: '0 16px' }}>
      {/* Clean Blog Breadcrumb */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '8px',
          fontSize: '0.8rem',
          color: '#64748b',
          marginBottom: '14px'
        }}
      >
        <a
          href={getResourcesPath()}
          onClick={(e) => {
            e.preventDefault();
            onOpenResourcesIndex();
          }}
          style={{ color: '#b45309', fontWeight: 700, textDecoration: 'underline' }}
        >
          ज्ञान ब्लॉग (/resources)
        </a>
        <span>/</span>
        {category && <span style={{ fontWeight: 600, color: '#334155' }}>{category.shortTitle}</span>}
      </div>

      {/* Main Article Card */}
      <div
        style={{
          backgroundColor: '#ffffff',
          borderRadius: '20px',
          border: '1px solid var(--color-border)',
          overflow: 'hidden',
          boxShadow: '0 8px 28px rgba(15, 23, 42, 0.05)'
        }}
      >
        {/* Featured Illustration */}
        <div
          style={{
            width: '100%',
            aspectRatio: '16 / 9',
            backgroundColor: '#0f172a',
            overflow: 'hidden'
          }}
        >
          <img
            src={article.image}
            alt={article.imageAlt}
            width={800}
            height={450}
            loading="eager"
            style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
          />
        </div>

        <div style={{ padding: 'clamp(18px, 3vw, 34px)' }}>
          {/* Meta Chips */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '10px',
              marginBottom: '14px'
            }}
          >
            {category && (
              <span
                style={{
                  backgroundColor: category.bgTint,
                  color: '#0f172a',
                  fontSize: '0.75rem',
                  fontWeight: 800,
                  padding: '4px 11px',
                  borderRadius: '999px'
                }}
              >
                {category.title}
              </span>
            )}
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
                fontSize: '0.76rem',
                color: '#64748b',
                fontWeight: 600
              }}
            >
              <Clock size={14} />
              <span>{article.readingTime}</span>
            </span>
          </div>

          {/* One Clear H1 Title */}
          <h1
            style={{
              fontSize: 'clamp(1.38rem, 2.8vw, 1.95rem)',
              fontWeight: 800,
              color: '#0f172a',
              lineHeight: 1.35,
              marginBottom: '14px'
            }}
          >
            {article.title}
          </h1>

          {/* Published & Last Updated Dates */}
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              gap: '16px',
              fontSize: '0.8rem',
              color: '#475569',
              paddingBottom: '18px',
              marginBottom: '20px',
              borderBottom: '1px solid var(--color-border)'
            }}
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
              <Calendar size={14} color="#f59e0b" />
              <span>
                प्रकाशित तिथि: <strong>{article.publishedLabel}</strong>
              </span>
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
              <Calendar size={14} color="#16a34a" />
              <span>
                अंतिम अपडेट: <strong>{article.updatedLabel}</strong>
              </span>
            </span>
          </div>

          {/* Short Introduction */}
          <div
            style={{
              backgroundColor: '#f8fafc',
              borderLeft: '4px solid #f59e0b',
              borderRadius: '0 12px 12px 0',
              padding: '16px 18px',
              marginBottom: '26px',
              fontSize: '0.96rem',
              color: '#1e293b',
              lineHeight: 1.8
            }}
          >
            {article.introduction}
          </div>

          {/* Affiliate Disclosure (when article discusses affiliate programs) */}
          {article.hasAffiliateDisclosure && (
            <div
              style={{
                backgroundColor: '#fef3c7',
                border: '1px solid #fde68a',
                borderRadius: '12px',
                padding: '14px 16px',
                marginBottom: '26px',
                display: 'flex',
                alignItems: 'flex-start',
                gap: '10px',
                fontSize: '0.86rem',
                color: '#78350f',
                lineHeight: 1.65
              }}
            >
              <AlertTriangle size={18} style={{ flexShrink: 0, marginTop: '2px', color: '#b45309' }} />
              <div>
                <strong>Affiliate Disclosure (पारदर्शिता सूचना):</strong> इस गाइड में Affiliate प्रोग्राम से जुड़े लिंक और जानकारी शामिल है। यदि कोई व्यक्ति Affiliate लिंक के माध्यम से खरीदारी करता है, तो पब्लिशर को कंपनी के तय नियमों के अनुसार कमीशन मिल सकता है—इससे खरीदार पर कोई अतिरिक्त शुल्क नहीं लगता।
              </div>
            </div>
          )}

          {/* Structured Article Sections (H2 / H3 / Steps / Bullets) */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '26px' }}>
            {article.sections.map((section, idx) => (
              <section key={idx}>
                <h2
                  style={{
                    fontSize: '1.2rem',
                    fontWeight: 800,
                    color: '#0f172a',
                    marginBottom: '10px',
                    lineHeight: 1.4
                  }}
                >
                  {section.heading}
                </h2>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  {section.paragraphs.map((p, pIdx) => (
                    <p
                      key={pIdx}
                      style={{
                        fontSize: '0.95rem',
                        color: '#334155',
                        lineHeight: 1.8
                      }}
                    >
                      {p}
                    </p>
                  ))}
                </div>

                {section.bullets && section.bullets.length > 0 && (
                  <ul
                    style={{
                      marginTop: '12px',
                      paddingLeft: '20px',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '8px',
                      color: '#334155',
                      fontSize: '0.93rem',
                      lineHeight: 1.7
                    }}
                  >
                    {section.bullets.map((bullet, bIdx) => (
                      <li key={bIdx}>{bullet}</li>
                    ))}
                  </ul>
                )}

                {section.subheadings && section.subheadings.length > 0 && (
                  <div style={{ marginTop: '14px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
                    {section.subheadings.map((sub, sIdx) => (
                      <div
                        key={sIdx}
                        style={{
                          backgroundColor: '#f8fafc',
                          border: '1px solid var(--color-border)',
                          borderRadius: '12px',
                          padding: '14px 16px'
                        }}
                      >
                        <h3
                          style={{
                            fontSize: '1rem',
                            fontWeight: 700,
                            color: '#0f172a',
                            marginBottom: '6px'
                          }}
                        >
                          {sub.title}
                        </h3>
                        {sub.paragraphs.map((sp, spIdx) => (
                          <p
                            key={spIdx}
                            style={{ fontSize: '0.9rem', color: '#334155', lineHeight: 1.75 }}
                          >
                            {sp}
                          </p>
                        ))}
                      </div>
                    ))}
                  </div>
                )}

                {section.steps && section.steps.length > 0 && (
                  <ol
                    style={{
                      listStyle: 'none',
                      marginTop: '14px',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '10px'
                    }}
                  >
                    {section.steps.map((step, stIdx) => (
                      <li
                        key={stIdx}
                        style={{
                          display: 'flex',
                          alignItems: 'flex-start',
                          gap: '12px',
                          backgroundColor: '#f8fafc',
                          border: '1px solid #e2e8f0',
                          borderRadius: '12px',
                          padding: '12px 14px'
                        }}
                      >
                        <span
                          style={{
                            width: '26px',
                            height: '26px',
                            borderRadius: '50%',
                            backgroundColor: '#0f172a',
                            color: '#fbbf24',
                            fontSize: '0.8rem',
                            fontWeight: 800,
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            flexShrink: 0,
                            marginTop: '2px'
                          }}
                        >
                          {stIdx + 1}
                        </span>
                        <span style={{ fontSize: '0.92rem', color: '#1e293b', lineHeight: 1.7 }}>
                          {step}
                        </span>
                      </li>
                    ))}
                  </ol>
                )}
              </section>
            ))}
          </div>

          {/* Useful Tips & Important Notes */}
          {article.tips.length > 0 && (
            <section
              style={{
                marginTop: '28px',
                backgroundColor: '#f0fdf4',
                border: '1px solid #bbf7d0',
                borderRadius: '14px',
                padding: '18px'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '10px' }}>
                <Lightbulb size={19} color="#15803d" />
                <h2 style={{ fontSize: '1.05rem', fontWeight: 800, color: '#14532d' }}>
                  उपयोगी टिप्स और जरूरी बातें
                </h2>
              </div>
              <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {article.tips.map((tip, tIdx) => (
                  <li
                    key={tIdx}
                    style={{
                      display: 'flex',
                      alignItems: 'flex-start',
                      gap: '8px',
                      fontSize: '0.9rem',
                      color: '#166534',
                      lineHeight: 1.65
                    }}
                  >
                    <CheckCircle2 size={16} style={{ flexShrink: 0, marginTop: '4px' }} />
                    <span>{tip}</span>
                  </li>
                ))}
              </ul>
              <p style={{ marginTop: '12px', fontSize: '0.8rem', color: '#15803d', lineHeight: 1.55 }}>
                नोट: ऑनलाइन पोर्टल के नियम, प्रक्रिया, शुल्क और पात्रता शर्तें संबंधित विभाग या प्लेटफॉर्म द्वारा समय के साथ बदली जा सकती हैं। कृपया नवीनतम जानकारी के लिए नीचे दिए आधिकारिक लिंक देखें।
              </p>
            </section>
          )}

          {/* Official Website Links (Clearly Labeled by Type) */}
          <section style={{ marginTop: '28px' }}>
            <h2 style={{ fontSize: '1.1rem', fontWeight: 800, color: '#0f172a', marginBottom: '12px' }}>
              आधिकारिक वेबसाइट लिंक्स (Verified Links)
            </h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {article.officialLinks.map((link, lIdx) => {
                const badge = BLOG_PLATFORM_LABELS[link.platformType];
                return (
                  <a
                    key={lIdx}
                    href={link.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      flexWrap: 'wrap',
                      gap: '12px',
                      backgroundColor: '#f8fafc',
                      border: '1px solid var(--color-border)',
                      borderRadius: '12px',
                      padding: '13px 16px'
                    }}
                  >
                    <div style={{ minWidth: 0 }}>
                      <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '8px', marginBottom: '3px' }}>
                        <span style={{ fontSize: '0.94rem', fontWeight: 800, color: '#0f172a' }}>
                          {link.label}
                        </span>
                        <span
                          style={{
                            fontSize: '0.7rem',
                            fontWeight: 700,
                            backgroundColor: badge.badgeBg,
                            color: badge.badgeText,
                            border: `1px solid ${badge.border}`,
                            padding: '2px 8px',
                            borderRadius: '999px'
                          }}
                        >
                          {badge.label}
                        </span>
                      </div>
                      {link.note && (
                        <div style={{ fontSize: '0.8rem', color: '#475569' }}>{link.note}</div>
                      )}
                      <div style={{ fontSize: '0.75rem', color: '#64748b', marginTop: '2px', wordBreak: 'break-all' }}>
                        {link.url}
                      </div>
                    </div>

                    <span
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '5px',
                        backgroundColor: '#0f172a',
                        color: '#fbbf24',
                        padding: '8px 14px',
                        borderRadius: '9px',
                        fontSize: '0.8rem',
                        fontWeight: 700,
                        flexShrink: 0
                      }}
                    >
                      <span>पोर्टल खोलें</span>
                      <ExternalLink size={14} />
                    </span>
                  </a>
                );
              })}
            </div>
          </section>
        </div>
      </div>

      {/* Related Articles */}
      {relatedArticles.length > 0 && (
        <section style={{ marginTop: '28px' }}>
          <h2 style={{ fontSize: '1.15rem', fontWeight: 800, color: '#0f172a', marginBottom: '12px' }}>
            संबंधित लेख (Related Guides)
          </h2>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
              gap: '14px'
            }}
          >
            {relatedArticles.map(rel => (
              <a
                key={rel.slug}
                href={getBlogArticlePath(rel.slug)}
                onClick={(e) => {
                  e.preventDefault();
                  onOpenArticle(rel.slug);
                }}
                className="product-card-hover"
                style={{
                  backgroundColor: '#ffffff',
                  border: '1px solid var(--color-border)',
                  borderRadius: '14px',
                  padding: '14px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '8px'
                }}
              >
                <span style={{ fontSize: '0.72rem', fontWeight: 700, color: '#b45309' }}>
                  {getBlogCategoryById(rel.categoryId)?.shortTitle}
                </span>
                <h3 style={{ fontSize: '0.94rem', fontWeight: 800, color: '#0f172a', lineHeight: 1.4 }}>
                  {rel.title}
                </h3>
                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px',
                    fontSize: '0.8rem',
                    fontWeight: 700,
                    color: '#0f172a',
                    marginTop: 'auto'
                  }}
                >
                  <span>पढ़ें</span>
                  <ArrowRight size={14} color="#f59e0b" />
                </span>
              </a>
            ))}
          </div>
        </section>
      )}

      {/* Bottom Back Control */}
      <div
        style={{
          marginTop: '26px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '12px'
        }}
      >
        <button
          type="button"
          onClick={onBack}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
            backgroundColor: '#0f172a',
            color: '#fbbf24',
            padding: '10px 18px',
            borderRadius: '10px',
            fontSize: '0.88rem',
            fontWeight: 700
          }}
        >
          <span>← वापस जाएँ</span>
        </button>

        <a
          href={getResourcesPath()}
          onClick={(e) => {
            e.preventDefault();
            onOpenResourcesIndex();
          }}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            backgroundColor: '#ffffff',
            border: '1px solid var(--color-border)',
            color: '#0f172a',
            padding: '10px 16px',
            borderRadius: '10px',
            fontSize: '0.86rem',
            fontWeight: 700
          }}
        >
          <BookOpen size={16} color="#d97706" />
          <span>सभी ब्लॉग लेख देखें</span>
        </a>
      </div>
    </article>
  );
};
