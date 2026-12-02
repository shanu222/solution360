import { createContext, useContext, useEffect, useState } from "react";
import { applyContent, fetchLiveContent } from "./liveContent";

const ContentVersion = createContext(0);

/** Fetches admin-edited content once on load and bumps a version so the page re-renders with it. */
export function ContentProvider({ children }) {
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let active = true;
    fetchLiveContent().then((content) => {
      if (!active || !content) return;
      applyContent(content);
      setVersion((v) => v + 1);
    });
    const onUpdate = () => setVersion((v) => v + 1);
    window.addEventListener("rtl-content-updated", onUpdate);
    return () => {
      active = false;
      window.removeEventListener("rtl-content-updated", onUpdate);
    };
  }, []);

  return <ContentVersion.Provider value={version}>{children}</ContentVersion.Provider>;
}

export const useContentVersion = () => useContext(ContentVersion);
