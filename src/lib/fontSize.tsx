import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

export type FontSizeScale = 'sm' | 'md' | 'lg';

interface FontSizeContextValue {
  fontSize: FontSizeScale;
  setFontSize: (size: FontSizeScale) => void;
}

const STORAGE_KEY = 'daycare_font_size';

const FontSizeContext = createContext<FontSizeContextValue>({
  fontSize: 'md',
  setFontSize: () => {},
});

export function FontSizeProvider({ children }: { children: ReactNode }) {
  const [fontSize, setFontSizeState] = useState<FontSizeScale>(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved === 'sm' || saved === 'md' || saved === 'lg') return saved;
    } catch {
      // ignore storage errors
    }
    return 'md';
  });

  useEffect(() => {
    document.documentElement.setAttribute('data-font-size', fontSize);
    try {
      window.localStorage.setItem(STORAGE_KEY, fontSize);
    } catch {
      // ignore storage errors
    }
  }, [fontSize]);

  return (
    <FontSizeContext.Provider value={{ fontSize, setFontSize: setFontSizeState }}>
      {children}
    </FontSizeContext.Provider>
  );
}

export function useFontSize() {
  return useContext(FontSizeContext);
}
