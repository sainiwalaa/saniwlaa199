import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  ExternalLink,
  ImageOff,
  Loader2,
  RotateCcw,
  Send,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  X
} from 'lucide-react';
import {
  AssistantContextData,
  AssistantMessage,
  AssistantProductItem
} from '../../types/assistant';
import {
  createWelcomeMessage,
  processAssistantQuery,
  SUGGESTED_QUESTIONS
} from '../../services/assistantEngine';
import { fetchDealsApi } from '../../services/apiService';
import { Product } from '../../types/deals';

interface SainiwalaaAssistantProps {
  context: AssistantContextData;
  onClose: () => void;
  onReturnFocus?: () => void;
}

export default function SainiwalaaAssistant({
  context,
  onClose,
  onReturnFocus
}: SainiwalaaAssistantProps) {
  const [messages, setMessages] = useState<AssistantMessage[]>(() => [createWelcomeMessage()]);
  const [inputValue, setInputValue] = useState('');
  const [isThinking, setIsThinking] = useState(false);
  const [failedImages, setFailedImages] = useState<Set<string>>(() => new Set());
  const [localFallbackProducts, setLocalFallbackProducts] = useState<Product[] | null>(null);

  const panelRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const skipReturnFocusRef = useRef(false);
  const onCloseRef = useRef(onClose);
  const onReturnFocusRef = useRef(onReturnFocus);
  onCloseRef.current = onClose;
  onReturnFocusRef.current = onReturnFocus;

  useEffect(() => {
    const focusTimer = window.setTimeout(() => {
      inputRef.current?.focus();
    }, 0);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onCloseRef.current();
        return;
      }
      if (e.key === 'Tab' && panelRef.current) {
        const focusable = Array.from(
          panelRef.current.querySelectorAll<HTMLElement>(
            'button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
          )
        ).filter(el => el.offsetParent !== null || el === document.activeElement);

        if (focusable.length === 0) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        const active = document.activeElement;

        if (e.shiftKey && (active === first || !panelRef.current.contains(active))) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && (active === last || !panelRef.current.contains(active))) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      window.removeEventListener('keydown', handleKeyDown);
      if (!skipReturnFocusRef.current) {
        onReturnFocusRef.current?.();
      }
    };
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'auto', block: 'end' });
  }, [messages, isThinking]);

  const handleSend = async (rawText?: string) => {
    const text = (rawText ?? inputValue).trim();
    if (!text || isThinking) return;

    const userMsg: AssistantMessage = {
      id: `usr_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      role: 'user',
      text,
      timestamp: Date.now()
    };

    setInputValue('');
    setMessages(prev => [...prev, userMsg]);
    setIsThinking(true);

    try {
      let products =
        context.products.length > 0 ? context.products : localFallbackProducts || [];
      let productIndexMap = context.productIndexMap;

      // Only reuse fetchDealsApi once if user is on a route with zero loaded products in memory/cache
      if (products.length === 0) {
        try {
          const fetched = await fetchDealsApi(1);
          if (Array.isArray(fetched.products) && fetched.products.length > 0) {
            products = fetched.products;
            setLocalFallbackProducts(fetched.products);
            const map = new Map<Product, number>();
            fetched.products.forEach((p, idx) => map.set(p, idx));
            productIndexMap = map;
          }
        } catch {
          // Proceed safely with empty deals so guide/Sarkari queries still succeed
        }
      }

      const reply = await processAssistantQuery({
        rawQuery: text,
        products,
        productIndexMap,
        selectedProduct: context.selectedProduct,
        selectedProductIndex: context.selectedProductIndex
      });
      setMessages(prev => [...prev, reply]);
    } catch {
      setMessages(prev => [
        ...prev,
        {
          id: `err_${Date.now()}`,
          role: 'assistant',
          timestamp: Date.now(),
          text: 'Maaf kijiye, is sawal ko process karne mein samasya aayi. Kripya dobara try karein.',
          isEmptyResult: true
        }
      ]);
    } finally {
      setIsThinking(false);
    }
  };

  const handleClear = () => {
    setMessages([createWelcomeMessage()]);
    setInputValue('');
    inputRef.current?.focus();
  };

  const markImageFailed = (id: string) => {
    setFailedImages(prev => {
      if (prev.has(id)) return prev;
      const next = new Set(prev);
      next.add(id);
      return next;
    });
  };

  const handleOpenProductCard = (item: AssistantProductItem) => {
    skipReturnFocusRef.current = true;
    context.onOpenProduct(item.product, item.index);
    onClose();
  };

  const handleOpenArticle = (slug: string) => {
    skipReturnFocusRef.current = true;
    context.onOpenArticle(slug);
    onClose();
  };

  return (
    <>
      <div
        className="sw-ai-backdrop"
        aria-hidden="true"
        onClick={onClose}
      />
      <div
        ref={panelRef}
        id="sainiwalaa-ai-panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="sw-ai-dialog-title"
        className="sw-ai-panel"
      >
        <div className="sw-ai-header">
          <div className="sw-ai-brand">
            <div className="sw-ai-avatar" aria-hidden="true">
              <Sparkles size={18} />
            </div>
            <div>
              <div id="sw-ai-dialog-title" className="sw-ai-title">
                SAINIWALAA AI
              </div>
              <div className="sw-ai-subtitle">
                Deals, Sarkari Kaam &amp; Guides (Hindi / Hinglish)
              </div>
            </div>
          </div>

          <div className="sw-ai-header-actions">
            <button
              type="button"
              className="sw-ai-icon-btn"
              onClick={handleClear}
              aria-label="Clear conversation"
              title="Clear conversation"
            >
              <RotateCcw size={17} />
            </button>
            <button
              type="button"
              className="sw-ai-icon-btn"
              onClick={onClose}
              aria-label="Close SAINIWALAA AI"
              title="Close"
            >
              <X size={20} />
            </button>
          </div>
        </div>

        <div
          className="sw-ai-messages"
          role="log"
          aria-live="polite"
          aria-relevant="additions"
        >
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`sw-ai-msg-row ${
                msg.role === 'user' ? 'sw-ai-msg-row--user' : 'sw-ai-msg-row--assistant'
              }`}
            >
              <div
                className={`sw-ai-bubble ${
                  msg.role === 'user' ? 'sw-ai-bubble--user' : 'sw-ai-bubble--assistant'
                }`}
              >
                {msg.text}

                {msg.products && msg.products.length > 0 && (
                  <div className="sw-ai-cards">
                    {msg.products.map((item) => (
                      <div key={item.id} className="sw-ai-product-card">
                        {item.image && !failedImages.has(item.id) ? (
                          <img
                            src={item.image}
                            alt={item.name}
                            width={56}
                            height={56}
                            loading="lazy"
                            decoding="async"
                            className="sw-ai-product-thumb"
                            onError={() => markImageFailed(item.id)}
                          />
                        ) : (
                          <div className="sw-ai-product-thumb-fallback" aria-hidden="true">
                            <ImageOff size={18} />
                          </div>
                        )}
                        <div className="sw-ai-product-info">
                          <div className="sw-ai-product-name">{item.name}</div>
                          <div className="sw-ai-product-meta">
                            <span className="sw-ai-price">{item.priceText}</span>
                            {item.mrpText && <span className="sw-ai-mrp">{item.mrpText}</span>}
                            {item.discountPercent > 0 && (
                              <span className="sw-ai-discount">{item.discountPercent}% OFF</span>
                            )}
                            <span className="sw-ai-market">{item.market}</span>
                          </div>
                          <div className="sw-ai-product-actions">
                            <button
                              type="button"
                              className="sw-ai-btn-view"
                              onClick={() => handleOpenProductCard(item)}
                            >
                              View Deal
                            </button>
                            {item.link && (
                              <a
                                href={item.link}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="sw-ai-btn-buy"
                              >
                                Buy <ExternalLink size={11} />
                              </a>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {msg.comparisons && msg.comparisons.length >= 2 && (
                  <div className="sw-ai-compare-wrap">
                    <table className="sw-ai-compare-table">
                      <thead>
                        <tr>
                          <th>Field</th>
                          {msg.comparisons.map((item) => (
                            <th key={item.id}>
                              {item.name.length > 22 ? `${item.name.slice(0, 20)}…` : item.name}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        <tr>
                          <td className="sw-ai-compare-label">Price</td>
                          {msg.comparisons.map((item) => (
                            <td key={item.id}>
                              <strong>{item.priceText}</strong>
                            </td>
                          ))}
                        </tr>
                        <tr>
                          <td className="sw-ai-compare-label">MRP</td>
                          {msg.comparisons.map((item) => (
                            <td key={item.id}>{item.mrpText || 'Not listed'}</td>
                          ))}
                        </tr>
                        <tr>
                          <td className="sw-ai-compare-label">Discount</td>
                          {msg.comparisons.map((item) => (
                            <td key={item.id}>
                              {item.discountPercent > 0 ? `${item.discountPercent}% OFF` : 'Not listed'}
                            </td>
                          ))}
                        </tr>
                        <tr>
                          <td className="sw-ai-compare-label">Store</td>
                          {msg.comparisons.map((item) => (
                            <td key={item.id}>{item.market}</td>
                          ))}
                        </tr>
                        <tr>
                          <td className="sw-ai-compare-label">Rating</td>
                          {msg.comparisons.map((item) => (
                            <td key={item.id}>{item.ratingText ? `${item.ratingText}/5` : 'Not listed'}</td>
                          ))}
                        </tr>
                        <tr>
                          <td className="sw-ai-compare-label">Open</td>
                          {msg.comparisons.map((item) => (
                            <td key={item.id}>
                              <button
                                type="button"
                                className="sw-ai-btn-view"
                                onClick={() => handleOpenProductCard(item)}
                              >
                                Details
                              </button>
                            </td>
                          ))}
                        </tr>
                      </tbody>
                    </table>
                  </div>
                )}

                {msg.articles && msg.articles.length > 0 && (
                  <div className="sw-ai-cards">
                    {msg.articles.map((art) => (
                      <div key={art.slug} className="sw-ai-article-card">
                        <span
                          className={`sw-ai-trust-badge ${
                            art.trustKind === 'official-gov'
                              ? 'sw-ai-trust-badge--gov'
                              : 'sw-ai-trust-badge--guide'
                          }`}
                        >
                          {art.trustKind === 'official-gov' ? (
                            <>
                              <ShieldCheck size={12} /> Verified Official Portal Links
                            </>
                          ) : (
                            <>
                              <BookOpen size={12} /> Published Site Guide
                            </>
                          )}
                        </span>
                        <div className="sw-ai-article-title">{art.title}</div>
                        <div className="sw-ai-article-summary">{art.summary}</div>
                        {art.updatedAt && (
                          <div className="sw-ai-article-date">
                            Updated: {art.updatedAt}
                            {art.isStale ? ' (Please verify latest rules)' : ''}
                          </div>
                        )}
                        <div className="sw-ai-product-actions">
                          <button
                            type="button"
                            className="sw-ai-btn-buy"
                            onClick={() => handleOpenArticle(art.slug)}
                          >
                            Read Guide
                          </button>
                          {art.officialLinks
                            .filter(l => l.isGovernment)
                            .slice(0, 1)
                            .map(link => (
                              <a
                                key={link.url}
                                href={link.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="sw-ai-btn-view"
                              >
                                Official Site <ExternalLink size={11} />
                              </a>
                            ))}
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {msg.pendingItems && msg.pendingItems.length > 0 && (
                  <div className="sw-ai-cards">
                    {msg.pendingItems.map((item) => (
                      <div key={item.id} className="sw-ai-article-card">
                        <span className="sw-ai-trust-badge sw-ai-trust-badge--pending">
                          <AlertTriangle size={12} /> Not Yet Published
                        </span>
                        <div className="sw-ai-article-title">{item.title}</div>
                        <div className="sw-ai-article-summary">{item.reason}</div>
                      </div>
                    ))}
                  </div>
                )}

                {msg.filterAction && context.onApplyDealsFilter && (
                  <button
                    type="button"
                    className="sw-ai-filter-btn"
                    onClick={() => {
                      skipReturnFocusRef.current = true;
                      context.onApplyDealsFilter?.(msg.filterAction!);
                      onClose();
                    }}
                  >
                    <SlidersHorizontal size={13} />
                    {msg.filterAction.label}
                  </button>
                )}

                {msg.quickReplies && msg.quickReplies.length > 0 && (
                  <div className="sw-ai-chips">
                    {msg.quickReplies.map((q) => (
                      <button
                        key={q}
                        type="button"
                        className="sw-ai-chip"
                        onClick={() => void handleSend(q)}
                      >
                        {q}
                      </button>
                    ))}
                  </div>
                )}

                {msg.disclaimer && <div className="sw-ai-disclaimer">{msg.disclaimer}</div>}
              </div>
            </div>
          ))}

          {isThinking && (
            <div className="sw-ai-loading-row" role="status" aria-live="polite">
              <Loader2 size={14} className="sw-ai-spinner" />
              <span>Searching deals &amp; guides…</span>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        <div className="sw-ai-quickbar" role="group" aria-label="Suggested questions">
          {SUGGESTED_QUESTIONS.map((q) => (
            <button
              key={q}
              type="button"
              className="sw-ai-chip"
              onClick={() => void handleSend(q)}
            >
              {q}
            </button>
          ))}
        </div>

        <form
          className="sw-ai-input-form"
          onSubmit={(e) => {
            e.preventDefault();
            void handleSend();
          }}
        >
          <input
            ref={inputRef}
            id="sainiwalaa-ai-input"
            type="text"
            className="sw-ai-input"
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            placeholder="Poochhein deals, comparison, DigiLocker…"
            aria-label="Ask SAINIWALAA AI"
            maxLength={240}
          />
          <button
            type="submit"
            className="sw-ai-send-btn"
            disabled={!inputValue.trim() || isThinking}
            aria-label="Send message"
            title="Send"
          >
            <Send size={18} />
          </button>
        </form>
      </div>
    </>
  );
}
