import React from 'react';
import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import { App } from './app';
import './style.css';

registerSW({
  immediate: true,
  onRegisteredSW(_serviceWorkerUrl, registration) {
    if (!registration) return;

    const checkForUpdate = () => {
      if (document.visibilityState === 'visible') {
        void registration.update().catch(() => {
          // Offline launches are fine; the next foreground check will retry.
        });
      }
    };

    checkForUpdate();
    window.addEventListener('focus', checkForUpdate);
    document.addEventListener('visibilitychange', checkForUpdate);
    window.setInterval(checkForUpdate, 30 * 60 * 1000);
  },
});

createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
