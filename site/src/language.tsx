import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";

export type Language = "ja" | "en";
const storageKey = "simple-archiver-language";
const LanguageContext = createContext<{
  lang: Language;
  setLang: (language: Language) => void;
} | null>(null);

function initialLanguage(): Language {
  try {
    const saved = localStorage.getItem(storageKey);
    if (saved === "ja" || saved === "en") return saved;
  } catch {
    // Storage is optional in private browsing.
  }
  return navigator.language.split("-")[0].toLowerCase() === "ja" ? "ja" : "en";
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, select] = useState(initialLanguage);
  function setLang(next: Language) {
    select(next);
    try {
      localStorage.setItem(storageKey, next);
    } catch {
      // The selection still applies for the rest of this visit.
    }
  }
  useEffect(() => {
    document.documentElement.lang = lang;
    document.title =
      lang === "ja"
        ? "Simple Archiver | ファイルを連番のZIPに"
        : "Simple Archiver | Batch ZIP archiver";
  }, [lang]);
  return (
    <LanguageContext.Provider value={{ lang, setLang }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const value = useContext(LanguageContext);
  if (!value) throw new Error("LanguageProvider is required");
  return value;
}
