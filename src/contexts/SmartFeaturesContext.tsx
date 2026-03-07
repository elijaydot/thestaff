import { createContext, useContext, useState, useEffect, useCallback, ReactNode } from "react";

interface SmartFeaturesContextType {
  /** Whether the user has accepted the AI/Smart Features disclaimer */
  isEnabled: boolean;
  /** Whether the user has been prompted (accepted OR declined) */
  hasDecided: boolean;
  /** Accept Smart Features and store consent */
  accept: () => void;
  /** Decline Smart Features */
  decline: () => void;
  /** Toggle from settings — if enabling and never accepted, triggers consent flow */
  toggle: () => void;
  /** Whether the consent modal should be shown */
  showConsent: boolean;
  /** Open consent modal (e.g. from Settings toggle-on) */
  openConsent: () => void;
  /** Close consent modal without deciding */
  closeConsent: () => void;
}

const SmartFeaturesContext = createContext<SmartFeaturesContextType | undefined>(undefined);

const STORAGE_KEY = "thestaff_smart_features";

interface StoredConsent {
  enabled: boolean;
  decided: boolean;
  acceptedAt?: string;
}

export function SmartFeaturesProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<StoredConsent>(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) return JSON.parse(stored);
    } catch { /* ignore */ }
    return { enabled: false, decided: false };
  });

  const [showConsent, setShowConsent] = useState(false);

  // Show consent on first launch (after a short delay for app to load)
  useEffect(() => {
    if (!state.decided) {
      const timer = setTimeout(() => setShowConsent(true), 800);
      return () => clearTimeout(timer);
    }
  }, [state.decided]);

  // Persist to localStorage
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }, [state]);

  const accept = useCallback(() => {
    setState({ enabled: true, decided: true, acceptedAt: new Date().toISOString() });
    setShowConsent(false);
  }, []);

  const decline = useCallback(() => {
    setState({ enabled: false, decided: true });
    setShowConsent(false);
  }, []);

  const toggle = useCallback(() => {
    if (state.enabled) {
      // Turning off — just disable
      setState(prev => ({ ...prev, enabled: false }));
    } else {
      // Turning on — show consent if never accepted
      if (!state.acceptedAt) {
        setShowConsent(true);
      } else {
        // Previously accepted, just re-enable
        setState(prev => ({ ...prev, enabled: true }));
      }
    }
  }, [state.enabled, state.acceptedAt]);

  const openConsent = useCallback(() => setShowConsent(true), []);
  const closeConsent = useCallback(() => setShowConsent(false), []);

  return (
    <SmartFeaturesContext.Provider
      value={{
        isEnabled: state.enabled,
        hasDecided: state.decided,
        accept,
        decline,
        toggle,
        showConsent,
        openConsent,
        closeConsent,
      }}
    >
      {children}
    </SmartFeaturesContext.Provider>
  );
}

export function useSmartFeatures() {
  const ctx = useContext(SmartFeaturesContext);
  if (!ctx) throw new Error("useSmartFeatures must be used within SmartFeaturesProvider");
  return ctx;
}
