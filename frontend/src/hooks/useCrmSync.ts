import { useEffect, useState, useCallback, useRef } from 'react';
import { crmStorage } from '../services/crmStorage';

export interface CrmSyncState {
  lastUpdated: Date;
  isLiveUpdated: boolean;
  timeAgoText: string;
  lastEvent: any;
  triggerManualRefresh: () => void;
}

/**
 * React hook to automatically subscribe a component or page to real-time CRM updates.
 * Whenever any domain event occurs (locally or remotely via SSE), `onUpdate` is triggered.
 * Provides subtle live-update indicators ("Updated just now") to improve user situational awareness.
 */
export function useCrmSync(onUpdate?: (event?: any) => void): CrmSyncState {
  const [lastUpdated, setLastUpdated] = useState<Date>(() => new Date());
  const [isLiveUpdated, setIsLiveUpdated] = useState<boolean>(false);
  const [timeAgoText, setTimeAgoText] = useState<string>('Just now');
  const [lastEvent, setLastEvent] = useState<any>(null);
  const pulseTimerRef = useRef<any>(null);

  const calculateTimeAgo = useCallback((date: Date) => {
    const elapsedSec = Math.floor((Date.now() - date.getTime()) / 1000);
    if (elapsedSec < 15) return 'Just now';
    if (elapsedSec < 60) return `${elapsedSec}s ago`;
    const elapsedMin = Math.floor(elapsedSec / 60);
    if (elapsedMin < 60) return `${elapsedMin}m ago`;
    const elapsedHours = Math.floor(elapsedMin / 60);
    return `${elapsedHours}h ago`;
  }, []);

  // Periodic interval to update "Xm ago" string
  useEffect(() => {
    const interval = setInterval(() => {
      setTimeAgoText(calculateTimeAgo(lastUpdated));
    }, 10000);
    return () => clearInterval(interval);
  }, [lastUpdated, calculateTimeAgo]);

  const handleUpdate = useCallback((event?: any) => {
    const now = new Date();
    setLastUpdated(now);
    setTimeAgoText('Just now');
    setIsLiveUpdated(true);
    setLastEvent(event || null);

    if (pulseTimerRef.current) {
      clearTimeout(pulseTimerRef.current);
    }
    pulseTimerRef.current = setTimeout(() => {
      setIsLiveUpdated(false);
    }, 3500);

    if (onUpdate) {
      onUpdate(event);
    }
  }, [onUpdate]);

  useEffect(() => {
    const unsubscribe = crmStorage.subscribe((event) => {
      handleUpdate(event);
    });

    const windowListener = (customEvt: Event) => {
      handleUpdate((customEvt as CustomEvent).detail);
    };

    window.addEventListener('crm:storage_updated', windowListener);
    window.addEventListener('crm:realtime:event', windowListener);

    return () => {
      unsubscribe();
      window.removeEventListener('crm:storage_updated', windowListener);
      window.removeEventListener('crm:realtime:event', windowListener);
      if (pulseTimerRef.current) {
        clearTimeout(pulseTimerRef.current);
      }
    };
  }, [handleUpdate]);

  const triggerManualRefresh = useCallback(() => {
    handleUpdate({ type: 'MANUAL_REFRESH' });
  }, [handleUpdate]);

  return {
    lastUpdated,
    isLiveUpdated,
    timeAgoText,
    lastEvent,
    triggerManualRefresh,
  };
}
