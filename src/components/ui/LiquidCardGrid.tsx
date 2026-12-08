import React, { createContext, useContext, useState } from 'react';

interface LiquidContextValue {
  activeCardId: string | null;
  setActiveCardId: (id: string | null) => void;
}

const LiquidCardContext = createContext<LiquidContextValue>({
  activeCardId: null,
  setActiveCardId: () => {},
});

export function useLiquidCard() {
  return useContext(LiquidCardContext);
}

/**
 * Provides grid layout and shared hover state context for dashboard KPI cards
 * without adding colored background overlays or radial spotlights.
 */
export function LiquidCardGrid({
  children,
  className = '',
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const [activeCardId, setActiveCardId] = useState<string | null>(null);

  return (
    <LiquidCardContext.Provider value={{ activeCardId, setActiveCardId }}>
      <div
        onPointerLeave={() => setActiveCardId(null)}
        className={`relative ${className}`}
      >
        <div className="relative z-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5 lg:gap-6">
          {children}
        </div>
      </div>
    </LiquidCardContext.Provider>
  );
}
