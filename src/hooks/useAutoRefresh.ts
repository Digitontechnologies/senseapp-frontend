import { useEffect } from 'react';

/**
 * Automatically invokes `callback` when the browser tab regains focus
 * and on a regular interval (default: every 10 seconds) so newly submitted
 * leads, registrations, and payments appear without a manual page reload.
 */
export function useAutoRefresh(callback: () => void, intervalMs = 10000) {
  useEffect(() => {
    const onFocus = () => callback();
    window.addEventListener('focus', onFocus);

    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        callback();
      }
    }, intervalMs);

    return () => {
      window.removeEventListener('focus', onFocus);
      window.clearInterval(timer);
    };
  }, [callback, intervalMs]);
}
