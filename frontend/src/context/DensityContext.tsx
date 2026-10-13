import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';

export type DensityMode = 'auto' | 'compact' | 'normal' | 'spacious';
export type ComputedDensity = 'compact' | 'normal' | 'spacious';

interface DensityContextType {
  mode: DensityMode;
  effectiveDensity: ComputedDensity;
  zoomLevel: number;
  viewportWidth: number;
  viewportHeight: number;
  isCompact: boolean;
  isSpacious: boolean;
  setMode: (mode: DensityMode) => void;
  cycleMode: () => void;
}

const DensityContext = createContext<DensityContextType | undefined>(undefined);

const DENSITY_STORAGE_KEY = 'arsp_density_mode';

export const DensityProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [mode, setModeState] = useState<DensityMode>(() => {
    const saved = localStorage.getItem(DENSITY_STORAGE_KEY);
    if (saved === 'compact' || saved === 'normal' || saved === 'spacious' || saved === 'auto') {
      return saved;
    }
    return 'auto';
  });

  const [metrics, setMetrics] = useState(() => ({
    zoomLevel: typeof window !== 'undefined' ? Math.round(window.devicePixelRatio * 100) : 100,
    viewportWidth: typeof window !== 'undefined' ? window.innerWidth : 1440,
    viewportHeight: typeof window !== 'undefined' ? window.innerHeight : 900,
  }));

  // Calculate computed density based on viewport dimensions and device pixel ratio (zoom level)
  const computeDensity = useCallback((w: number, h: number, dpr: number): ComputedDensity => {
    // When zoomed in (dpr >= 1.20) or screen height/width is constrained, compact mode prevents cutoffs
    if (dpr >= 1.20 || w < 1280 || h < 760) {
      return 'compact';
    }
    // High-resolution / zoomed-out desktop displays
    if (dpr <= 0.95 && w >= 1920 && h >= 950) {
      return 'spacious';
    }
    return 'normal';
  }, []);

  const effectiveDensity: ComputedDensity = mode === 'auto'
    ? computeDensity(metrics.viewportWidth, metrics.viewportHeight, (metrics.zoomLevel / 100))
    : mode;

  // Real-time listener for window resize and browser zoom level changes
  useEffect(() => {
    const handleUpdate = () => {
      const dpr = window.devicePixelRatio || 1;
      setMetrics({
        zoomLevel: Math.round(dpr * 100),
        viewportWidth: window.innerWidth,
        viewportHeight: window.innerHeight,
      });
    };

    window.addEventListener('resize', handleUpdate);
    if (window.visualViewport) {
      window.visualViewport.addEventListener('resize', handleUpdate);
    }

    // Media query listener for devicePixelRatio change (zoom in / out)
    let mqString = `(resolution: ${window.devicePixelRatio}dppx)`;
    let mql = window.matchMedia(mqString);
    const mqHandler = () => {
      handleUpdate();
      // Re-bind to new resolution
      mql.removeEventListener('change', mqHandler);
      mqString = `(resolution: ${window.devicePixelRatio}dppx)`;
      mql = window.matchMedia(mqString);
      mql.addEventListener('change', mqHandler);
    };

    try {
      mql.addEventListener('change', mqHandler);
    } catch (_) {
      // Fallback for older browsers
      mql.addListener?.(mqHandler);
    }

    return () => {
      window.removeEventListener('resize', handleUpdate);
      if (window.visualViewport) {
        window.visualViewport.removeEventListener('resize', handleUpdate);
      }
      try {
        mql.removeEventListener('change', mqHandler);
      } catch (_) {
        mql.removeListener?.(mqHandler);
      }
    };
  }, []);

  // Update HTML data attributes and classes
  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute('data-density', effectiveDensity);
    root.setAttribute('data-zoom', String(metrics.zoomLevel));

    root.classList.remove('density-compact', 'density-normal', 'density-spacious');
    root.classList.add(`density-${effectiveDensity}`);
  }, [effectiveDensity, metrics.zoomLevel]);

  const setMode = useCallback((newMode: DensityMode) => {
    setModeState(newMode);
    localStorage.setItem(DENSITY_STORAGE_KEY, newMode);
  }, []);

  const cycleMode = useCallback(() => {
    setModeState((prev) => {
      const order: DensityMode[] = ['auto', 'compact', 'normal', 'spacious'];
      const nextIdx = (order.indexOf(prev) + 1) % order.length;
      const nextMode = order[nextIdx];
      localStorage.setItem(DENSITY_STORAGE_KEY, nextMode);
      return nextMode;
    });
  }, []);

  return (
    <DensityContext.Provider
      value={{
        mode,
        effectiveDensity,
        zoomLevel: metrics.zoomLevel,
        viewportWidth: metrics.viewportWidth,
        viewportHeight: metrics.viewportHeight,
        isCompact: effectiveDensity === 'compact',
        isSpacious: effectiveDensity === 'spacious',
        setMode,
        cycleMode,
      }}
    >
      {children}
    </DensityContext.Provider>
  );
};

export const useDensity = (): DensityContextType => {
  const context = useContext(DensityContext);
  if (!context) {
    throw new Error('useDensity must be used within a DensityProvider');
  }
  return context;
};
