import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';

const existing = document.getElementById('root');
if (!existing) {
  throw new Error('Root element missing');
}

function renderApp(target: Element) {
  createRoot(target).render(
    <StrictMode>
      <App />
    </StrictMode>
  );
}

const prerendered = existing.childElementCount > 0;

if (!prerendered) {
  renderApp(existing);
} else {
  // Keep the prerendered markup on screen until the live app has the same
  // page, header and cookie state. Links in that markup still navigate.
  const live = document.createElement('div');
  live.id = 'root-live';
  live.setAttribute('aria-hidden', 'true');
  live.inert = true;
  live.style.cssText = 'position:fixed;inset:0;overflow:auto;visibility:hidden;pointer-events:none;z-index:-1;';
  document.body.appendChild(live);
  renderApp(live);

  const started = performance.now();
  const tick = () => {
    if (!live.isConnected) return;
    const ready = live.querySelector('[data-page-ready="true"]')
      && live.querySelector('header[data-header-ready="true"]')
      && live.querySelector('[data-consent-ready="true"]');
    if (ready || performance.now() - started > 45000) {
      const y = window.scrollY;
      live.id = 'root';
      live.removeAttribute('style');
      live.removeAttribute('aria-hidden');
      live.inert = false;
      existing.replaceWith(live);
      window.scrollTo(0, y);
      return;
    }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}
