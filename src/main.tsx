import React from 'react';
import ReactDOM from 'react-dom/client';
import { App, preloadBlogRoute } from './App';
import { ApiResponse } from './types/deals';
import './styles/index.css';

function readInitialApiData(): ApiResponse | null {
  try {
    const el = document.getElementById('__SAINIWALAA_INITIAL_DATA__');
    if (!el || !el.textContent) return null;
    const parsed = JSON.parse(el.textContent);
    if (parsed && typeof parsed === 'object' && Array.isArray(parsed.products)) {
      return parsed as ApiResponse;
    }
    return null;
  } catch {
    return null;
  }
}

function normalizeRoutePath(pathname: string): string {
  const clean = pathname.replace(/\/+$/, '') || '/';
  return clean.toLowerCase() === '/index.html' ? '/' : clean.toLowerCase();
}

async function bootstrap() {
  const rootEl = document.getElementById('root') as HTMLElement;
  const initialPathname = window.location.pathname;
  const initialApiData = readInitialApiData();

  const ssrPath = rootEl.getAttribute('data-ssr-path');
  const canHydrate =
    rootEl.hasChildNodes() &&
    ssrPath !== null &&
    normalizeRoutePath(ssrPath) === normalizeRoutePath(initialPathname);

  if (canHydrate) {
    await preloadBlogRoute(initialPathname);
  } else if (rootEl.hasChildNodes()) {
    rootEl.innerHTML = '';
    rootEl.removeAttribute('data-ssr-path');
  }

  const appTree = (
    <React.StrictMode>
      <App initialPathname={initialPathname} initialApiData={initialApiData} />
    </React.StrictMode>
  );

  if (canHydrate) {
    ReactDOM.hydrateRoot(rootEl, appTree);
  } else {
    ReactDOM.createRoot(rootEl).render(appTree);
  }
}

bootstrap();
