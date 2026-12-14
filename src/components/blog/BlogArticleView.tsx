import React from 'react';
import {
  BLOG_ARTICLES,
  BLOG_CATEGORIES,
  BLOG_PLATFORM_LABELS,
  getBlogArticleBySlug,
  getBlogCategoryById
} from '../../data/blogData';
import { getBlogArticlePath, getResourcesPath, getSarkariKaamPath } from '../../utils/urlUtils';
import {
  ArrowLeft,
  Calendar,
  Clock,
  ExternalLink,
  Lightbulb,
  AlertTriangle,
  CheckCircle2,
  BookOpen,
  ArrowRight,
  Link2,
  Compass,
  ListOrdered,
  ShieldCheck,
  FileText,
  HelpCircle,
  Users,
  BadgeIndianRupee,
  ClipboardCheck
} from 'lucide-react';

interface BlogArticleViewProps {
  slug: string;
  onBack: () => void;
  onOpenArticle: (slug: string) => void;
  onOpenResourcesIndex: () => void;
  onOpenSarkariKaam?: () => void;
  onGoHomeDeals?: () => void;
}

export const BlogArticleView: React.FC<BlogArticleViewProps> = ({
  slug,
  onBack,
  onOpenArticle,
  onOpenResourcesIndex,
  onOpenSarkariKaam,
  onGoHomeDeals
}) => {
  const article = getBlogArticleBySlug(slug);

  if (!article) {
    return (
      <div className="blog-container" style={{ paddingTop: '48px', paddingBottom: '48px' }}>
        <div
          style={{
            maxWidth: '760px',
            margin: '0 auto',
            backgroundColor: '#ffffff',
            borderRadius: '20px',
            border: '1px solid var(--color-border)',
            padding: '40px 24px',
            textAlign: 'center',
            boxShadow: '0 10px 28px rgba(15, 23, 42, 0.06)'
          }}
        >
          <h1 style={{ fontSize: '1.45rem', fontWeight: 800, color: '#0f172a', marginBottom: '10px' }}>
            यह ब्लॉग लेख उपलब्ध नहीं है
          </h1>
          <p style={{ fontSize: '0.94rem', color: '#64748b', marginBottom: '24px', lineHeight: 1.65 }}>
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
                padding: '11px 20px',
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
                padding: '11px 20px',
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

  // Extra popular guides for desktop sidebar richness without duplicating related ones
  const extraGuides = BLOG_ARTICLES.filter(
    item => item.slug !== article.slug && !article.relatedSlugs.includes(item.slug)
  ).slice(0, 2);

  const scrollToSection = (sectionId: string) => {
    const el = document.getElementById(sectionId);
    el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div style={{ width: '100%' }}>
      {/* Full-Width Colorful Article Hero Band */}
      <div className="blog-article-hero-band">
        <div className="blog-container">
          {/* Breadcrumb */}
          <nav
            aria-label="ब्लॉग ब्रेडक्रंब"
            style={{
              display: 'flex',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '8px',
              fontSize: '0.82rem',
              color: '#94a3b8',
              marginBottom: '14px'
            }}
          >
            <a
              href={getResourcesPath()}
              onClick={(e) => {
                e.preventDefault();
                onOpenResourcesIndex();
              }}
              style={{ color: '#fbbf24', fontWeight: 700, textDecoration: 'underline' }}
            >
              ज्ञान ब्लॉग (/resources)
            </a>
            <span>/</span>
            {article.categoryId === 'sarkari-kaam' && onOpenSarkariKaam ? (
              <a
                href={getSarkariKaamPath()}
                onClick={(e) => {
                  e.preventDefault();
                  onOpenSarkariKaam();
                }}
                style={{ color: '#6ee7b7', fontWeight: 700, textDecoration: 'underline' }}
              >
                Sarkari Kaam (/sarkari-kaam)
              </a>
            ) : (
              category && <span style={{ fontWeight: 600, color: '#e2e8f0' }}>{category.shortTitle}</span>
            )}
          </nav>

          {/* Meta Pills */}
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
                  fontSize: '0.76rem',
                  fontWeight: 800,
                  padding: '5px 13px',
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
                fontSize: '0.78rem',
                color: '#fde68a',
                backgroundColor: 'rgba(245, 158, 11, 0.16)',
                border: '1px solid rgba(251, 191, 36, 0.35)',
                padding: '4px 11px',
                borderRadius: '999px',
                fontWeight: 700
              }}
            >
              <Clock size={14} />
              <span>{article.readingTime}</span>
            </span>
          </div>

          {/* One Clear H1 Title */}
          <h1
            style={{
              fontSize: 'clamp(1.45rem, 2.8vw, 2.3rem)',
              fontWeight: 800,
              color: '#ffffff',
              lineHeight: 1.32,
              marginBottom: '16px',
              maxWidth: '1040px'
            }}
          >
            {article.title}
          </h1>

          {/* Published & Last Updated Dates */}
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              gap: '18px',
              fontSize: '0.82rem',
              color: '#cbd5e1'
            }}
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
              <Calendar size={14} color="#fbbf24" />
              <span>
                प्रकाशित तिथि: <strong style={{ color: '#ffffff' }}>{article.publishedLabel}</strong>
              </span>
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
              <Calendar size={14} color="#4ade80" />
              <span>
                अंतिम अपडेट: <strong style={{ color: '#ffffff' }}>{article.updatedLabel}</strong>
              </span>
            </span>
          </div>
        </div>
      </div>

      {/* Full-Width Responsive Article Layout (Left TOC Rail on >=1480px + Comfortable Reading Column + Right Sidebar) */}
      <div className="blog-article-surface">
        <div className="blog-container blog-article-layout">
          {/* Left Sticky Table-of-Contents Rail (visible on large desktop screens >=1480px) */}
          <aside className="blog-article-toc" aria-label="लेख अनुक्रमणिका">
            <div
              style={{
                background: 'linear-gradient(165deg, #ffffff 0%, #eff6ff 100%)',
                borderRadius: '18px',
                border: '1.5px solid #bfdbfe',
                padding: '18px',
                boxShadow: '0 8px 22px rgba(37, 99, 235, 0.08)'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
                <ListOrdered size={17} color="#d97706" />
                <h2 style={{ fontSize: '0.94rem', fontWeight: 800, color: '#0f172a' }}>
                  इस लेख में पढ़ें
                </h2>
              </div>
            <nav style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              {article.sections.map((section, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => scrollToSection(`blog-sec-${idx}`)}
                  style={{
                    textAlign: 'left',
                    fontSize: '0.8rem',
                    fontWeight: 600,
                    color: '#334155',
                    backgroundColor: '#f8fafc',
                    border: '1px solid #e2e8f0',
                    borderRadius: '9px',
                    padding: '8px 10px',
                    lineHeight: 1.45
                  }}
                >
                  {idx + 1}. {section.heading}
                </button>
              ))}
              {article.tips.length > 0 && (
                <button
                  type="button"
                  onClick={() => scrollToSection('blog-sec-tips')}
                  style={{
                    textAlign: 'left',
                    fontSize: '0.8rem',
                    fontWeight: 700,
                    color: '#166534',
                    backgroundColor: '#f0fdf4',
                    border: '1px solid #bbf7d0',
                    borderRadius: '9px',
                    padding: '8px 10px',
                    lineHeight: 1.45
                  }}
                >
                  उपयोगी टिप्स और जरूरी बातें
                </button>
              )}
              <button
                type="button"
                onClick={() => scrollToSection('blog-sec-links')}
                style={{
                  textAlign: 'left',
                  fontSize: '0.8rem',
                  fontWeight: 700,
                  color: '#92400e',
                  backgroundColor: '#fffbeb',
                  border: '1px solid #fde68a',
                  borderRadius: '9px',
                  padding: '8px 10px',
                  lineHeight: 1.45
                }}
              >
                आधिकारिक वेबसाइट लिंक्स
              </button>
              {article.faqs && article.faqs.length > 0 && (
                <button
                  type="button"
                  onClick={() => scrollToSection('blog-sec-faqs')}
                  style={{
                    textAlign: 'left',
                    fontSize: '0.8rem',
                    fontWeight: 700,
                    color: '#1e40af',
                    backgroundColor: '#eff6ff',
                    border: '1px solid #bfdbfe',
                    borderRadius: '9px',
                    padding: '8px 10px',
                    lineHeight: 1.45
                  }}
                >
                  अक्सर पूछे जाने वाले सवाल (FAQ)
                </button>
              )}
            </nav>
          </div>
        </aside>

        {/* Main Reading Column */}
        <article
          style={{
            backgroundColor: '#ffffff',
            borderRadius: '20px',
            border: '1px solid #e2e8f0',
            overflow: 'hidden',
            boxShadow: '0 10px 30px rgba(15, 23, 42, 0.05)',
            minWidth: 0
          }}
        >
          {/* Featured Illustration */}
          <div
            style={{
              width: '100%',
              aspectRatio: '16 / 9',
              maxHeight: '460px',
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

          <div className="blog-article-body">
            <div className="blog-article-prose">
              {/* Short Introduction */}
              <div
                style={{
                  backgroundColor: '#fffbeb',
                  borderLeft: '4px solid #f59e0b',
                  borderRadius: '0 14px 14px 0',
                  padding: '18px 20px',
                  marginBottom: '26px',
                  fontSize: '1.02rem',
                  color: '#1e293b',
                  lineHeight: 1.82,
                  fontWeight: 500
                }}
              >
                {article.introduction}
              </div>

              {/* Affiliate Disclosure (when article discusses affiliate programs) */}
              {article.hasAffiliateDisclosure && (
                <div
                  style={{
                    backgroundColor: '#fef3c7',
                    border: '1px solid #fcd34d',
                    borderRadius: '14px',
                    padding: '15px 18px',
                    marginBottom: '28px',
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: '12px',
                    fontSize: '0.88rem',
                    color: '#78350f',
                    lineHeight: 1.7
                  }}
                >
                  <AlertTriangle size={19} style={{ flexShrink: 0, marginTop: '2px', color: '#b45309' }} />
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <strong>Affiliate Disclosure (पारदर्शिता सूचना):</strong> इस गाइड में Affiliate प्रोग्राम से जुड़े लिंक और जानकारी शामिल है। यदि कोई व्यक्ति Affiliate लिंक के माध्यम से खरीदारी करता है, तो पब्लिशर को कंपनी के तय नियमों के अनुसार कमीशन मिल सकता है—इससे खरीदार पर कोई अतिरिक्त शुल्क नहीं लगता।
                  </div>
                </div>
              )}

              {/* Structured 14-Point Sarkari Service Overview Blocks */}
              {article.whatIsIt && (
                <section
                  style={{
                    backgroundColor: '#f0fdfa',
                    border: '1px solid #99f6e4',
                    borderRadius: '14px',
                    padding: '16px 18px',
                    marginBottom: '22px'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '7px' }}>
                    <BookOpen size={18} color="#0f766e" />
                    <h2 style={{ fontSize: '1.08rem', fontWeight: 800, color: '#115e59' }}>
                      यह सेवा/योजना क्या है? (Overview)
                    </h2>
                  </div>
                  <p style={{ fontSize: '0.96rem', color: '#1e293b', lineHeight: 1.78 }}>
                    {article.whatIsIt}
                  </p>
                </section>
              )}

              {(article.whoCanUse?.length || article.eligibility?.length) && (
                <div className="sarkari-meta-grid">
                  {article.whoCanUse && article.whoCanUse.length > 0 && (
                    <section
                      style={{
                        backgroundColor: '#eff6ff',
                        border: '1px solid #bfdbfe',
                        borderRadius: '14px',
                        padding: '16px 18px'
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '10px' }}>
                        <Users size={18} color="#1d4ed8" />
                        <h2 style={{ fontSize: '1.04rem', fontWeight: 800, color: '#1e3a8a' }}>
                          कौन उपयोग कर सकता है?
                        </h2>
                      </div>
                      <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                        {article.whoCanUse.map((item, idx) => (
                          <li key={idx} style={{ fontSize: '0.92rem', color: '#1e293b', lineHeight: 1.65 }}>
                            • {item}
                          </li>
                        ))}
                      </ul>
                    </section>
                  )}

                  {article.eligibility && article.eligibility.length > 0 && (
                    <section
                      style={{
                        backgroundColor: '#faf5ff',
                        border: '1px solid #e9d5ff',
                        borderRadius: '14px',
                        padding: '16px 18px'
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '10px' }}>
                        <ClipboardCheck size={18} color="#7e22ce" />
                        <h2 style={{ fontSize: '1.04rem', fontWeight: 800, color: '#581c87' }}>
                          प्रमुख पात्रता शर्तें (Eligibility)
                        </h2>
                      </div>
                      <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                        {article.eligibility.map((item, idx) => (
                          <li key={idx} style={{ fontSize: '0.92rem', color: '#1e293b', lineHeight: 1.65 }}>
                            • {item}
                          </li>
                        ))}
                      </ul>
                    </section>
                  )}
                </div>
              )}

              {article.requiredDocuments && article.requiredDocuments.length > 0 && (
                <section
                  style={{
                    backgroundColor: '#f8fafc',
                    border: '1px solid #cbd5e1',
                    borderRadius: '14px',
                    padding: '16px 18px',
                    marginBottom: '24px'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '10px' }}>
                    <FileText size={18} color="#d97706" />
                    <h2 style={{ fontSize: '1.08rem', fontWeight: 800, color: '#0f172a' }}>
                      आवश्यक दस्तावेज़ (Required Documents)
                    </h2>
                  </div>
                  <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    {article.requiredDocuments.map((doc, idx) => (
                      <li key={idx} style={{ fontSize: '0.94rem', color: '#1e293b', lineHeight: 1.68 }}>
                        ✓ {doc}
                      </li>
                    ))}
                  </ul>
                </section>
              )}

              {/* Structured Article Sections (H2 / H3 / Steps / Bullets) */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '30px' }}>
                {article.sections.map((section, idx) => (
                  <section key={idx} id={`blog-sec-${idx}`} style={{ scrollMarginTop: '92px' }}>
                    <h2
                      style={{
                        fontSize: 'clamp(1.16rem, 1.8vw, 1.38rem)',
                        fontWeight: 800,
                        color: '#0f172a',
                        marginBottom: '12px',
                        lineHeight: 1.4,
                        paddingLeft: '12px',
                        borderLeft: '4px solid #f59e0b'
                      }}
                    >
                      {section.heading}
                    </h2>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                      {section.paragraphs.map((p, pIdx) => (
                        <p
                          key={pIdx}
                          style={{
                            fontSize: '1rem',
                            color: '#334155',
                            lineHeight: 1.85
                          }}
                        >
                          {p}
                        </p>
                      ))}
                    </div>

                    {section.bullets && section.bullets.length > 0 && (
                      <ul
                        style={{
                          marginTop: '14px',
                          listStyle: 'none',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '10px'
                        }}
                      >
                        {section.bullets.map((bullet, bIdx) => (
                          <li
                            key={bIdx}
                            style={{
                              backgroundColor: '#f8fafc',
                              border: '1px solid #e2e8f0',
                              borderRadius: '12px',
                              padding: '12px 15px',
                              display: 'flex',
                              alignItems: 'flex-start',
                              gap: '10px',
                              color: '#1e293b',
                              fontSize: '0.96rem',
                              lineHeight: 1.75
                            }}
                          >
                            <span
                              style={{
                                width: '8px',
                                height: '8px',
                                borderRadius: '50%',
                                backgroundColor: '#f59e0b',
                                flexShrink: 0,
                                marginTop: '9px'
                              }}
                            />
                            <span style={{ minWidth: 0, overflowWrap: 'anywhere' }}>{bullet}</span>
                          </li>
                        ))}
                      </ul>
                    )}

                    {section.subheadings && section.subheadings.length > 0 && (
                      <div style={{ marginTop: '16px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
                        {section.subheadings.map((sub, sIdx) => (
                          <div
                            key={sIdx}
                            style={{
                              backgroundColor: '#f8fafc',
                              border: '1px solid #e2e8f0',
                              borderLeft: '4px solid #2563eb',
                              borderRadius: '12px',
                              padding: '16px 18px'
                            }}
                          >
                            <h3
                              style={{
                                fontSize: '1.05rem',
                                fontWeight: 800,
                                color: '#0f172a',
                                marginBottom: '7px'
                              }}
                            >
                              {sub.title}
                            </h3>
                            {sub.paragraphs.map((sp, spIdx) => (
                              <p
                                key={spIdx}
                                style={{ fontSize: '0.94rem', color: '#334155', lineHeight: 1.78 }}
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
                          marginTop: '16px',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '11px'
                        }}
                      >
                        {section.steps.map((step, stIdx) => (
                          <li
                            key={stIdx}
                            style={{
                              display: 'flex',
                              alignItems: 'flex-start',
                              gap: '13px',
                              backgroundColor: '#f8fafc',
                              border: '1px solid #e2e8f0',
                              borderRadius: '13px',
                              padding: '14px 16px'
                            }}
                          >
                            <span
                              style={{
                                width: '28px',
                                height: '28px',
                                borderRadius: '50%',
                                backgroundColor: '#0f172a',
                                color: '#fbbf24',
                                fontSize: '0.82rem',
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
                            <span style={{ fontSize: '0.96rem', color: '#1e293b', lineHeight: 1.75, minWidth: 0, overflowWrap: 'anywhere' }}>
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
                  id="blog-sec-tips"
                  style={{
                    scrollMarginTop: '92px',
                    marginTop: '32px',
                    backgroundColor: '#f0fdf4',
                    border: '1px solid #86efac',
                    borderRadius: '16px',
                    padding: '20px'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
                    <Lightbulb size={20} color="#15803d" />
                    <h2 style={{ fontSize: '1.1rem', fontWeight: 800, color: '#14532d' }}>
                      उपयोगी टिप्स और जरूरी बातें
                    </h2>
                  </div>
                  <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '9px' }}>
                    {article.tips.map((tip, tIdx) => (
                      <li
                        key={tIdx}
                        style={{
                          display: 'flex',
                          alignItems: 'flex-start',
                          gap: '9px',
                          fontSize: '0.94rem',
                          color: '#166534',
                          lineHeight: 1.7
                        }}
                      >
                        <CheckCircle2 size={17} style={{ flexShrink: 0, marginTop: '4px' }} />
                        <span style={{ minWidth: 0, overflowWrap: 'anywhere' }}>{tip}</span>
                      </li>
                    ))}
                  </ul>
                  <p style={{ marginTop: '14px', fontSize: '0.82rem', color: '#15803d', lineHeight: 1.6 }}>
                    नोट: ऑनलाइन पोर्टल के नियम, प्रक्रिया, शुल्क और पात्रता शर्तें संबंधित विभाग या प्लेटफॉर्म द्वारा समय के साथ बदली जा सकती हैं। कृपया नवीनतम जानकारी के लिए आधिकारिक लिंक देखें।
                  </p>
                </section>
              )}

              {/* Status Checking Steps & Fees/Deadlines */}
              {article.statusCheckSteps && article.statusCheckSteps.length > 0 && (
                <section
                  style={{
                    marginTop: '30px',
                    backgroundColor: '#eff6ff',
                    border: '1px solid #93c5fd',
                    borderRadius: '16px',
                    padding: '20px'
                  }}
                >
                  <h2 style={{ fontSize: '1.1rem', fontWeight: 800, color: '#1e3a8a', marginBottom: '12px' }}>
                    आवेदन / भुगतान स्टेटस कैसे जांचें? (Status Check Process)
                  </h2>
                  <ol style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                    {article.statusCheckSteps.map((st, idx) => (
                      <li key={idx} style={{ fontSize: '0.94rem', color: '#1e293b', lineHeight: 1.7 }}>
                        <strong>{idx + 1}.</strong> {st}
                      </li>
                    ))}
                  </ol>
                </section>
              )}

              {article.feesAndDeadlines && (
                <section
                  style={{
                    marginTop: '22px',
                    backgroundColor: '#fffbeb',
                    border: '1px solid #fcd34d',
                    borderRadius: '16px',
                    padding: '18px 20px'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                    <BadgeIndianRupee size={19} color="#b45309" />
                    <h2 style={{ fontSize: '1.08rem', fontWeight: 800, color: '#78350f' }}>
                      शुल्क और महत्वपूर्ण समय-सीमा (Fees &amp; Deadlines)
                    </h2>
                  </div>
                  <p style={{ fontSize: '0.94rem', color: '#78350f', lineHeight: 1.75 }}>
                    {article.feesAndDeadlines}
                  </p>
                </section>
              )}

              {/* Verified Official Website Links */}
              <section id="blog-sec-links" style={{ marginTop: '32px', scrollMarginTop: '92px' }}>
                <h2 style={{ fontSize: '1.16rem', fontWeight: 800, color: '#0f172a', marginBottom: '14px' }}>
                  आधिकारिक वेबसाइट लिंक्स (Verified Links)
                </h2>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  {article.officialLinks.map((link, lIdx) => {
                    const badge = BLOG_PLATFORM_LABELS[link.platformType];
                    return (
                      <a
                        key={lIdx}
                        href={link.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="blog-card-interactive"
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          flexWrap: 'wrap',
                          gap: '12px',
                          backgroundColor: '#f8fafc',
                          border: '1px solid #cbd5e1',
                          borderRadius: '14px',
                          padding: '15px 18px'
                        }}
                      >
                        <div style={{ minWidth: 0, flex: '1 1 200px', maxWidth: '100%' }}>
                          <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '8px', marginBottom: '4px' }}>
                            <span style={{ fontSize: '0.98rem', fontWeight: 800, color: '#0f172a', overflowWrap: 'anywhere' }}>
                              {link.label}
                            </span>
                            <span
                              style={{
                                fontSize: '0.72rem',
                                fontWeight: 700,
                                backgroundColor: badge.badgeBg,
                                color: badge.badgeText,
                                border: `1px solid ${badge.border}`,
                                padding: '2px 9px',
                                borderRadius: '999px'
                              }}
                            >
                              {badge.label}
                            </span>
                          </div>
                          {link.note && (
                            <div style={{ fontSize: '0.83rem', color: '#475569' }}>{link.note}</div>
                          )}
                          <div style={{ fontSize: '0.76rem', color: '#64748b', marginTop: '3px', overflowWrap: 'anywhere' }}>
                            {link.url}
                          </div>
                        </div>

                        <span
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '6px',
                            backgroundColor: '#0f172a',
                            color: '#fbbf24',
                            padding: '9px 16px',
                            borderRadius: '10px',
                            fontSize: '0.82rem',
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

              {/* FAQs */}
              {article.faqs && article.faqs.length > 0 && (
                <section id="blog-sec-faqs" style={{ marginTop: '30px', scrollMarginTop: '92px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
                    <HelpCircle size={20} color="#1d4ed8" />
                    <h2 style={{ fontSize: '1.14rem', fontWeight: 800, color: '#0f172a' }}>
                      अक्सर पूछे जाने वाले सवाल (FAQs)
                    </h2>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                    {article.faqs.map((faq, fIdx) => (
                      <div
                        key={fIdx}
                        style={{
                          backgroundColor: '#f8fafc',
                          border: '1px solid #cbd5e1',
                          borderRadius: '14px',
                          padding: '15px 17px'
                        }}
                      >
                        <h3 style={{ fontSize: '0.98rem', fontWeight: 800, color: '#0f172a', marginBottom: '6px' }}>
                          Q{fIdx + 1}. {faq.question}
                        </h3>
                        <p style={{ fontSize: '0.92rem', color: '#334155', lineHeight: 1.7 }}>
                          {faq.answer}
                        </p>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* Important Safety Precautions & Private Website Disclosure */}
              {article.safetyPrecautions && article.safetyPrecautions.length > 0 && (
                <section
                  style={{
                    marginTop: '28px',
                    backgroundColor: '#0f172a',
                    color: '#e2e8f0',
                    borderRadius: '16px',
                    padding: '20px'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '10px' }}>
                    <ShieldCheck size={20} color="#4ade80" />
                    <h2 style={{ fontSize: '1.08rem', fontWeight: 800, color: '#fbbf24' }}>
                      महत्वपूर्ण सुरक्षा सावधानियाँ और प्रकटीकरण
                    </h2>
                  </div>
                  <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    {article.safetyPrecautions.map((item, sIdx) => (
                      <li key={sIdx} style={{ fontSize: '0.89rem', color: '#cbd5e1', lineHeight: 1.68 }}>
                        • {item}
                      </li>
                    ))}
                  </ul>
                </section>
              )}

              {/* Bottom Back Control */}
              <div
                style={{
                  marginTop: '34px',
                  paddingTop: '22px',
                  borderTop: '1px solid #e2e8f0',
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
                    padding: '11px 20px',
                    borderRadius: '11px',
                    fontSize: '0.9rem',
                    fontWeight: 700,
                    minHeight: '44px'
                  }}
                >
                  <span>← वापस जाएँ</span>
                </button>

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px' }}>
                  {article.categoryId === 'sarkari-kaam' && onOpenSarkariKaam && (
                    <a
                      href={getSarkariKaamPath()}
                      onClick={(e) => {
                        e.preventDefault();
                        onOpenSarkariKaam();
                      }}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '7px',
                        backgroundColor: '#0f766e',
                        color: '#ffffff',
                        padding: '11px 18px',
                        borderRadius: '11px',
                        fontSize: '0.88rem',
                        fontWeight: 800,
                        minHeight: '44px'
                      }}
                    >
                      <span>Sarkari Kaam हब</span>
                    </a>
                  )}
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
                      backgroundColor: '#fffbeb',
                      border: '1px solid #fcd34d',
                      color: '#92400e',
                      padding: '11px 18px',
                      borderRadius: '11px',
                      fontSize: '0.88rem',
                      fontWeight: 800,
                      minHeight: '44px'
                    }}
                  >
                    <BookOpen size={16} color="#d97706" />
                    <span>सभी ब्लॉग लेख देखें</span>
                  </a>
                  <a
                    href="/"
                    onClick={(e) => {
                      if (onGoHomeDeals) {
                        e.preventDefault();
                        onGoHomeDeals();
                      }
                    }}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '7px',
                      backgroundColor: '#f8fafc',
                      border: '1px solid #cbd5e1',
                      color: '#0f172a',
                      padding: '11px 18px',
                      borderRadius: '11px',
                      fontSize: '0.88rem',
                      fontWeight: 800,
                      minHeight: '44px'
                    }}
                  >
                    <span>SAINIWALAA Deals देखें</span>
                    <ArrowRight size={15} />
                  </a>
                </div>
              </div>
            </div>
          </div>
        </article>

        {/* Right Desktop Sticky Sidebar (Stacks Cleanly on Mobile/Tablet) */}
        <aside className="blog-article-sidebar" aria-label="संबंधित लेख और उपयोगी लिंक">
          {/* Sidebar Card 1: Quick Official Portals */}
          <div
            style={{
              backgroundColor: '#0f172a',
              color: '#ffffff',
              borderRadius: '18px',
              padding: '18px',
              border: '1px solid #1e293b',
              boxShadow: '0 10px 26px rgba(15, 23, 42, 0.14)'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
              <Link2 size={17} color="#fbbf24" />
              <h2 style={{ fontSize: '0.98rem', fontWeight: 800, color: '#fbbf24' }}>
                त्वरित आधिकारिक पोर्टल
              </h2>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '9px' }}>
              {article.officialLinks.map((link, idx) => {
                const badge = BLOG_PLATFORM_LABELS[link.platformType];
                return (
                  <a
                    key={idx}
                    href={link.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{
                      backgroundColor: '#1e293b',
                      border: '1px solid #334155',
                      borderRadius: '12px',
                      padding: '11px 12px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '10px'
                    }}
                  >
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontSize: '0.84rem', fontWeight: 700, color: '#f8fafc', lineHeight: 1.35, overflowWrap: 'anywhere' }}>
                        {link.label}
                      </div>
                      <span
                        style={{
                          display: 'inline-block',
                          marginTop: '4px',
                          fontSize: '0.67rem',
                          fontWeight: 700,
                          backgroundColor: badge.badgeBg,
                          color: badge.badgeText,
                          padding: '2px 7px',
                          borderRadius: '999px'
                        }}
                      >
                        {badge.label}
                      </span>
                    </div>
                    <ExternalLink size={15} color="#fbbf24" style={{ flexShrink: 0 }} />
                  </a>
                );
              })}
            </div>
          </div>

          {/* Sidebar Card 2: Related Articles */}
          {relatedArticles.length > 0 && (
            <div
              style={{
                background: 'linear-gradient(165deg, #ffffff 0%, #f1f5f9 100%)',
                borderRadius: '18px',
                border: '1.5px solid #cbd5e1',
                padding: '18px',
                boxShadow: '0 8px 22px rgba(15, 23, 42, 0.06)'
              }}
            >
              <h2 style={{ fontSize: '1.02rem', fontWeight: 800, color: '#0f172a', marginBottom: '12px' }}>
                संबंधित लेख (Related Guides)
              </h2>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {relatedArticles.map(rel => (
                  <a
                    key={rel.slug}
                    href={getBlogArticlePath(rel.slug)}
                    onClick={(e) => {
                      e.preventDefault();
                      onOpenArticle(rel.slug);
                    }}
                    className="blog-card-interactive"
                    style={{
                      background: 'linear-gradient(180deg, #ffffff 0%, #f8fbff 100%)',
                      border: '1.5px solid #bfdbfe',
                      borderRadius: '14px',
                      overflow: 'hidden',
                      display: 'flex',
                      flexDirection: 'column',
                      boxShadow: '0 4px 12px rgba(37, 99, 235, 0.07)'
                    }}
                  >
                    <div
                      className="blog-card-media"
                      style={{ width: '100%', aspectRatio: '16 / 9', backgroundColor: '#0f172a' }}
                    >
                      <img
                        src={rel.image}
                        alt={rel.imageAlt}
                        width={800}
                        height={450}
                        loading="lazy"
                        style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                      />
                    </div>
                    <div style={{ padding: '12px' }}>
                      <span style={{ fontSize: '0.7rem', fontWeight: 800, color: '#b45309' }}>
                        {getBlogCategoryById(rel.categoryId)?.shortTitle} • {rel.readingTime}
                      </span>
                      <h3 style={{ fontSize: '0.92rem', fontWeight: 800, color: '#0f172a', lineHeight: 1.4, marginTop: '4px' }}>
                        {rel.title}
                      </h3>
                      <span
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '4px',
                          fontSize: '0.78rem',
                          fontWeight: 800,
                          color: '#1d4ed8',
                          marginTop: '8px'
                        }}
                      >
                        <span>पूरा लेख पढ़ें</span>
                        <ArrowRight size={13} />
                      </span>
                    </div>
                  </a>
                ))}
              </div>
            </div>
          )}

          {/* Sidebar Card 3: Explore More Categories & Guides */}
          <div
            style={{
              background: 'linear-gradient(135deg, #fffbeb 0%, #fef3c7 100%)',
              borderRadius: '18px',
              border: '1px solid #fde68a',
              padding: '18px'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '7px', marginBottom: '10px' }}>
              <Compass size={17} color="#b45309" />
              <h2 style={{ fontSize: '0.96rem', fontWeight: 800, color: '#78350f' }}>
                अन्य उपयोगी हिंदी गाइड
              </h2>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '14px' }}>
              {extraGuides.map(guide => (
                <a
                  key={guide.slug}
                  href={getBlogArticlePath(guide.slug)}
                  onClick={(e) => {
                    e.preventDefault();
                    onOpenArticle(guide.slug);
                  }}
                  style={{
                    backgroundColor: '#ffffff',
                    border: '1px solid #fde68a',
                    borderRadius: '10px',
                    padding: '10px 12px',
                    fontSize: '0.84rem',
                    fontWeight: 700,
                    color: '#0f172a',
                    lineHeight: 1.4,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '8px'
                  }}
                >
                  <span style={{ minWidth: 0, overflowWrap: 'anywhere' }}>{guide.title}</span>
                  <ArrowRight size={14} color="#d97706" style={{ flexShrink: 0 }} />
                </a>
              ))}
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginBottom: '14px' }}>
              {BLOG_CATEGORIES.map(cat => (
                <span
                  key={cat.id}
                  style={{
                    fontSize: '0.7rem',
                    fontWeight: 700,
                    backgroundColor: '#ffffff',
                    color: '#334155',
                    border: '1px solid #fde68a',
                    padding: '3px 9px',
                    borderRadius: '999px'
                  }}
                >
                  {cat.shortTitle}
                </span>
              ))}
            </div>

            <a
              href={getResourcesPath()}
              onClick={(e) => {
                e.preventDefault();
                onOpenResourcesIndex();
              }}
              style={{
                width: '100%',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '7px',
                backgroundColor: '#0f172a',
                color: '#fbbf24',
                padding: '10px 14px',
                borderRadius: '10px',
                fontSize: '0.84rem',
                fontWeight: 800,
                marginBottom: '8px'
              }}
            >
              <BookOpen size={15} />
              <span>पूरा ज्ञान ब्लॉग देखें</span>
            </a>

            <a
              href="/"
              onClick={(e) => {
                if (onGoHomeDeals) {
                  e.preventDefault();
                  onGoHomeDeals();
                }
              }}
              style={{
                width: '100%',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '7px',
                backgroundColor: '#ffffff',
                border: '1px solid #f59e0b',
                color: '#0f172a',
                padding: '9px 14px',
                borderRadius: '10px',
                fontSize: '0.82rem',
                fontWeight: 800
              }}
            >
              <span>SAINIWALAA Deals होमपेज</span>
              <ArrowRight size={14} />
            </a>
          </div>
        </aside>
        </div>
      </div>
    </div>
  );
};
