# SAINIWALAA Deals — Development Instructions & API Contract

Website: `https://sainiwalaa-deals-27762.web.app/`  
Firebase Hosting Project: `sainiwalaa-deals-27762` (Spark Free Plan)

---

## 1. Existing Google Apps Script API Integration

The website fetches live catalog, banner, header category, and footer page data from the single existing Google Apps Script Web App `GET` endpoint:

```text
https://script.google.com/macros/s/AKfycbzA_hAO03gKPWIJ0UwhREB62hEbUusiyqZPO1_yrlmkGfOYsvnh46KZi3CC4rqANrzE/exec
```

### Frontend & Build Consumers
- **Runtime API Client (`src/services/apiService.ts`):** Uses `GET` with `Accept: application/json`, 15-second timeout, up to 2 retries (`1.5s` delay), in-flight request deduplication (`inFlightDealsRequest`), response normalization (`validateAndNormalizeApiResponse`), and a 15-minute `localStorage` cache (`src/services/cacheService.ts`).
- **State Layer (`src/hooks/useDeals.ts`):** Exposes `allProducts`, `heroItems`, `headerCategories`, `footerPages`, and derived `categories` to the React application.
- **Sitemap Generator (`scripts/generate-sitemap.mjs`):** Calls the same `GET` endpoint during `npm run build` to generate dynamic `/product/...` and `/category/...` entries in `public/sitemap.xml`.
- **Read-Only Security Policy:** The frontend and build scripts must **only** perform public `GET` reads. Never call `POST`, `save`, `delete`, `clearcache`, `fresh=1`, or embed any `ADMIN_KEY` or secret in frontend/public code.

---

## 2. Google Sheets Schema (Actual Headers & API Fields)

Do not rename, reorder, or add columns without explicit owner approval. `_ROW` is server-generated metadata (1-based sheet row index) and is actively used on `PRODUCTS` by `getStableId()` and `public/sitemap.xml`.

### A. `PRODUCTS` (`products` array — 15 Fields)
| Column / Field | Purpose | Notes |
| :--- | :--- | :--- |
| `NAME` | Product title | Required (trimmed non-empty) for visibility |
| `LINK` | Affiliate / store URL | Preserved directly from Sheet |
| `IMAGE` | Product image URL | Rendered in cards & detail modal |
| `MARKET` | Marketplace name | Normalized (Amazon, Flipkart, Meesho, AJIO, Myntra) |
| `PRICE` | Offer price | Numeric or formatted currency string |
| `MRP` | Maximum retail price | Used for strikethrough MRP & discount fallback |
| `DISCOUNT` | Discount value/percentage | Supports decimal (`0..1`) or integer (`1..100`) |
| `CATEGORY` | Product category | Supports delimiters (`\|`, `,`, `>`, `/`, `\`) |
| `RATING` | Star rating | Clamped `1..5` (defaults to `4.3` if blank/invalid) |
| `BADGE` | Optional tag badge | Displayed on cards |
| `KEYWORDS` | Search keywords | Indexed by `rankingService.ts` |
| `DESCRIPTION` | Product summary | Shown in `ProductDetailModal.tsx` |
| `TOP` | Top Picks flag | `YES` includes item in Top Picks shelf/filter |
| `SHOW` | Visibility control | `YES` shows, `NO` hides (see Section 3) |
| `_ROW` | Sheet row number | Required by `getStableId()` and product URLs |

### B. `HERO` (`hero` array — 6 Fields)
| Column / Field | Purpose | Notes |
| :--- | :--- | :--- |
| `IMAGE` | Banner image URL | Shown in `HeroSlider.tsx`; first valid image is SEO fallback |
| `COLOR CORD` | Accent / border color | Exact Sheet header spelling (`COLOR CORD`); valid CSS color |
| `TAXT` | Banner headline text | Exact Sheet header spelling (`TAXT`); first non-empty line shown |
| `LINK` | Banner click-through URL | Valid `http://` or `https://` URL |
| `SHOW` | Visibility control | `YES` shows, `NO` hides |
| `_ROW` | Sheet row number | Server-provided row index |

### C. `HEADER` (`header` array — 6 Fields)
| Column / Field | Purpose | Notes |
| :--- | :--- | :--- |
| `CATEGORY` | Category chip label | Controls category order in `CategoryNav.tsx` |
| `TEXTINFO` | Tooltip / description | Rendered as `title` attribute on category chip |
| `PAGELINK` | Optional external URL | Opens in new tab when valid `http/https` URL is present |
| `ICON` | Optional category icon URL | Rendered in `CategoryNav.tsx` with error fallback |
| `SHOW` | Visibility control | `YES` shows, `NO` hides |
| `_ROW` | Sheet row number | Server-provided row index |

### D. `FOOTER` (`footer` array — 4 Fields)
| Column / Field | Purpose | Notes |
| :--- | :--- | :--- |
| `PAGE NAME` | Footer link & modal title | Exact Sheet header spelling (`PAGE NAME`) |
| `CONTENT` | Page body text | Rendered with `white-space: pre-line` in `FooterModal.tsx` |
| `SHOW` | Visibility control | `YES` shows, `NO` hides |
| `_ROW` | Sheet row number | Server-provided row index |

---

## 3. Visibility Rule (`SHOW=YES` / `SHOW=NO`) & Blank `SHOW` Behavior

- **Standard Rule:** Set `SHOW=YES` to display an item on the website and `SHOW=NO` to hide it.
- **Current Blank/Empty `SHOW` Behavior (No Apps Script Change):**
  - Currently, Apps Script returns rows in JSON and the frontend (`src/utils/productUtils.ts`, `src/hooks/useDeals.ts`) and sitemap script (`scripts/generate-sitemap.mjs`) filter out items only when `SHOW` matches `'NO'` (`!== 'NO'`).
  - As a result, a **blank/empty `SHOW` cell is currently treated as visible** (provided `PRODUCTS.NAME` is non-empty for products, or `IMAGE`/`TAXT` is non-empty for hero banners).
  - Note also that in `useDeals.ts`, `HERO`, `HEADER`, and `FOOTER` compare `String(item.SHOW).toUpperCase() !== 'NO'` without `.trim()`, whereas `PRODUCTS` uses `.toUpperCase().trim() === 'NO'`.
  - **Best Practice:** Always fill `SHOW` explicitly as `YES` or `NO` without extra whitespace. Do not modify Apps Script to change this behavior without explicit owner approval.

---

## 4. 10 Mandatory Website Development Rules

1. **Use Existing Apps Script API Only:** All storefront data fetching must continue using the existing Google Apps Script `GET` endpoint (`src/services/apiService.ts` and `src/hooks/useDeals.ts`). Do not create a new API, backend, or secondary database.
2. **Existing 4 Sheets Are the Control System:** `PRODUCTS`, `HERO`, `HEADER`, and `FOOTER` remain the sole Sheet-backed control tabs. Only public `GET` reads are permitted from frontend code.
3. **Provide Full Row Data for New Items:** Whenever adding a new Banner (`HERO`), Menu/Category (`HEADER`), or Footer Page (`FOOTER`), provide the complete row data with exact column names for entry into the Sheet.
4. **Strict `SHOW` Filtering:** Show items with `SHOW=YES` and hide items with `SHOW=NO` across every API-driven component.
5. **Owner-Managed `PRODUCTS` Sheet:** Only the project owner manages product rows in `PRODUCTS`. AI / frontend code must never auto-modify `PRODUCTS` or substitute fake/hardcoded product data. Display proper loading (`LoadingSkeleton`) and error/retry states if API data is unavailable.
6. **Keep the 5 Hardcoded Info Pages Unchanged for Now:** `/about-us`, `/contact-us`, `/privacy-policy`, `/affiliate-disclosure`, and `/terms-and-conditions` (`src/data/sitePages.ts`, `src/components/InfoPageView.tsx`, and `COVERED_SHEET_NAMES` in `src/components/Footer.tsx`) must remain unchanged unless a separate migration proposal is explicitly approved.
7. **Preserve Blog & Sarkari Kaam Pages:** Existing static routes, data, and UI under `src/data/blogData.ts`, `src/data/blogIndex.json`, `src/data/sarkari/`, and `src/components/blog/` must remain untouched and intact.
8. **Check API/Sheet Mapping Before Hardcoding:** Before adding any new feature, section, or page, first verify whether it can be driven by `PRODUCTS`, `HERO`, `HEADER`, or `FOOTER`. Do not duplicate Sheet-managed data in frontend code.
9. **Protect Production Infrastructure:** Keep existing API URL, Sheet columns, affiliate links, SEO metadata, `sitemap.xml` architecture, routes, `.github/workflows/`, and `firebase.json` Hosting configuration intact.
10. **Mandatory Post-Update Summary:** After every future update, explicitly report:
    - What changed in the website codebase/UI, and
    - Which exact Sheet tab, columns, and row values (if any) need to be entered in Google Sheets.

---

## 5. Sheet Row Templates for Future Updates

### New Banner (`HERO` Sheet)
| `IMAGE` | `COLOR CORD` | `TAXT` | `LINK` | `SHOW` |
| :--- | :--- | :--- | :--- | :--- |
| `https://...` | `#F59E0B` | `Banner headline text` | `https://...` | `YES` |

### New Menu / Category (`HEADER` Sheet)
| `CATEGORY` | `TEXTINFO` | `PAGELINK` | `ICON` | `SHOW` |
| :--- | :--- | :--- | :--- | :--- |
| `Category Name` | `Tooltip description` | `https://...` *(optional)* | `https://...` *(optional)* | `YES` |

### New Extra Footer Page (`FOOTER` Sheet)
*(Use a `PAGE NAME` distinct from the 5 `COVERED_SHEET_NAMES` so `Footer.tsx` renders it in `FooterModal.tsx`)*

| `PAGE NAME` | `CONTENT` | `SHOW` |
| :--- | :--- | :--- |
| `Page Title` | `Page content text...` | `YES` |
