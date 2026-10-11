import { useEffect } from 'react';
import { crmStorage } from '../services/crmStorage';

/**
 * React hook to automatically subscribe a component or page to real-time CRM updates.
 * Whenever any domain event occurs (locally or remotely via SSE), `onUpdate` is triggered.
 */
export function useCrmSync(onUpdate?: () => void) {
  useEffect(() => {
    if (!onUpdate) return;

    const handler = () => {
      onUpdate();
    };

    const unsubscribe = crmStorage.subscribe(handler);
    window.addEventListener('crm:storage_updated', handler);

    return () => {
      unsubscribe();
      window.removeEventListener('crm:storage_updated', handler);
    };
  }, [onUpdate]);
}
